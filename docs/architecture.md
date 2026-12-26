# Architecture

How Brewmate is put together, for people reading or changing the code. To run
it, see [development.md](development.md). Back to the [README](../README.md).

- [Stack](#stack)
- [Project structure](#project-structure)
- [Storage](#storage)
- [Data model](#data-model)
- [Water arithmetic](#water-arithmetic)
- [Recipe library](#recipe-library)
- [Grinder settings](#grinder-settings)
- [Backups](#backups)
- [Design notes](#design-notes)
- [Offline](#offline)
- [Known gaps](#known-gaps)

## Stack

- Vite 8, React 19.3, TypeScript 6 (strict)
- React Router 8 in the browser only, with no server rendering
- SQLite as WebAssembly (`@sqlite.org/sqlite-wasm`) with `PRAGMA user_version`
  migrations
- React Context and hooks for state, with no external state library
- CSS Modules and CSS variables, with no UI framework
- `lucide-react` for icons, wrapped once in `Icon`
- `vite-plugin-pwa` for the offline copy and installing
- Cloudflare Workers static assets for hosting, with no Worker code

The logic comes from the [Android app](https://github.com/agungkrishna-code/brewmate):
`services/`, `utils/`, `types/`, `i18n/`, most of `constants/`, and the schema and
migrations. Pages, components and styles were written for the web. The two projects
share nothing at build time, so a fix in one has to be copied to the other by hand.

## Project structure

```
src/
  main.tsx, app.tsx          entry point, providers and all routes
  pages/                     one file per screen
  components/
    common/                  text, icon, button, field, modal, sheet, dialog, chip,
                             section, stat, empty state, rating, label card
    layout/                  shell and navigation, page, split, action bar, loading and
                             not-found states, update notice, connection screen
    brewing/                 plan inputs, stage editor, stage list, pour profile
    recipes/  grinder/  journal/  beans/
  constants/                 theme tokens, label colours, defaults, drippers and
                             grind sizes, starter recipes, grinder catalogue,
                             guide content (English and Indonesian)
  contexts/                  database, settings, dialogs, brew draft, calculator
  database/                  worker, connection, schema, migrations, seeds
  hooks/                     brew plan, brewing timer, database, back, haptics,
                             label colour, language, theme, wake lock
  i18n/                      typed English and Indonesian dictionaries
  services/                  calculator, timeline, grinders, beans, recipes,
                             journal, preferences, backup
  styles/                    global CSS, theme variables
  types/  utils/
public/                      fonts, icons, response headers
cloudflare.config.ts         hosting
tests/logic.test.ts          water maths, timeline, validation, contrast, guide
                             integrity, i18n parity
tests/library.test.ts        starter recipes, plan edits, stage cues, grinder
                             catalogue and starting ranges, recipe filters
tests/database.test.ts       real migrations, services and backups on `node:sqlite`
```

Pages compose components and call `services/`. All SQL lives in the services,
apart from three library counts in Settings.

| Address | Page |
|---|---|
| `/` | Home |
| `/brew` | calculator |
| `/brewing/timer` | full-screen timer |
| `/recipes`, `/recipes/:id`, `/recipes/new`, `/recipes/edit?id=` | recipes |
| `/grinder`, `/grinders/:id`, `/grinders/new`, `/grinders/custom?id=` | grinders |
| `/journal`, `/journal/:id`, `/journal/compare?a=&b=` | journal |
| `/beans`, `/beans/:id`, `/beans/new` | coffees |
| `/guide`, `/guide/:slug` | guide |
| `/settings` | settings |

Below 768 px the navigation is a bar at the bottom, from 768 px a rail of icons, and
from 1100 px a sidebar with labels. Pages with a summary then put it beside the
content (`Split`).

## Storage

The database runs in a module worker (`database/worker.ts`) on files in the browser's
private file system (OPFS). It uses the `opfs-sahpool` VFS, which needs no
cross-origin isolation headers, so any static host will do.

- `SQLiteDatabase` in `database/client.ts` has the method names of `expo-sqlite`, so
  the SQL and the migrations are the Android app's.
- The files can be open in one tab only. That tab holds a Web Lock. A second tab
  offers "Use it here", which asks the first one to close its connection
  (`database/connection.ts`).
- Transactions are queued, because all pages share one connection.
- The app asks the browser for persistent storage. The browser may refuse, and may
  then clear the data when space runs short.
- A browser without OPFS gets a message. There is no temporary mode, because it would
  lose data silently.

## Data model

```
grinder_profiles ──┬── brew_recipes ── brew_pour_steps
                   │         │
                   │         └── brew_sessions ── brew_session_steps
                   │                    │
                   │                    └── brew_session_ratings
                   ├── grind_settings ── coffee_beans
                   └── (brew_sessions)
coffee_beans ──────┘
user_preferences (key/value)
```

- Ids are UUID-style text, generated on the device (`utils/id.ts`).
- Foreign keys are enabled per connection. Deletes cascade to steps and ratings.
  Where history must survive they `SET NULL`, and a session keeps name snapshots
  of its bean, recipe and grinder.
- There are indexes on session date, bean, grinder, pour steps and grind settings.
- Migrations run in a transaction and bump `PRAGMA user_version`.
- Starter recipes are seeded once, by a migration. One the user deletes never
  comes back. Grinders are not seeded: a new install starts without any.
- Version 3 added the dripper, grind size, credits and ice of a recipe, the valve
  and temperature of a step, and dial grinders. It also turned the two TIMEMORE
  profiles that older versions seeded into ordinary ones, dropping those never
  used. Restoring an older backup repeats that step (`legacy-grinders.ts`).
- `clicks_per_rotation` and `microns_per_click` are `NOT NULL`, so `0` means
  unknown. The UI hides them then.

## Water arithmetic

Pour stages always add up exactly to the total water, on a 0.1 g grid:

1. `totalWater = round1(dose × ratio)`
2. `bloomWater = round1(dose × bloomMultiplier)`
3. `remaining = totalWater − bloomWater`
4. The remaining water is split across the pours, and the last one absorbs the
   rounding.
5. Editing one stage moves the difference into a neighbouring stage, which keeps
   the total exact and every stage at 0.1 g or more.

Stored steps use **cumulative** scale targets, so the timer can show a single
number to pour to. `npm test` checks the totals, the round trip
between per-stage amounts and cumulative targets, and that the targets never
decrease.

Ice is stored apart (`iceG`) and never counts towards the total. It scales with
the dose. `services/calculator/plan.ts` holds the editing rules as pure functions,
and `useBrewPlan` wraps them in React state.

The timer derives elapsed time from wall-clock timestamps, so a tab in the
background, where browsers slow timers down, does not make it drift.

## Recipe library

`constants/starter-recipes.ts` holds the built-in recipes with their English and
Indonesian texts side by side. Doses, waters and times are written as the source
gives them; the file turns them into steps, exact ratios and bloom multipliers.
Where a source leaves a value out, Brewmate fills it in and says so in the recipe's
notes. [recipe-sources.md](recipe-sources.md) lists every link.

A step may carry a valve position (`open`, `closed`) and its own water
temperature. `stageCue` compares a step with the one before it, so the timer and
the schedule mention only what has to change.

## Grinder settings

A setting is stored as the user reads it. `settingUnit` says how:

| Unit | Example | Clicks |
|---|---|---|
| `clicks` | `20` on a C40 | the value itself |
| `dial` | `6.5` on an S5 Pro | 65, at 10 clicks per number; unknown for most electric grinders |
| `rotations` | `1.5` on a C3 ESP Pro | 45, at 30 clicks per rotation |

Conversion happens within one model only, between that model's units and its burr
travel (`utils/grinder.ts`).

Recipes store a grind size, not a setting. `startingRange` places that size on one
grinder, using the first of these that exists:

1. the user's own range ("your calibration")
2. the maker's range for that size (KINGrinder publishes these)
3. the pour-over range, sliced: medium-fine takes the finest 40%, medium the middle
   (30 to 70%), medium-coarse the coarsest 40%, and coarse starts at the end

The slices are Brewmate's rule of thumb. Ranges are marked `maker` or `tested`, and
a model without a trustworthy source has none. Click size in microns is never used
to compare models.

## Backups

Backups are plain JSON, saved as a download. The format and the schema version are the
Android app's, so a file from one restores in the other. Restoring merges by id: a
row with the same id is replaced, everything else stays.

## Design notes

- Label colours: every recipe and coffee wears one of eight colours, like the
  label on a bag of beans. New ones get the least used colour, and it can be
  changed in the form. A name or pour profile always accompanies the colour.
- Pour profile: a staircase of cumulative scale targets over time, drawn from
  the recipe's own stages, so each recipe has a shape of its own.
- Colour is for content. Buttons, tabs and selection stay ink on a neutral
  ground (`#F1F3F1` light, `#121415` dark), and red is reserved for deleting.
- Text on every label and theme surface keeps at least 4.5:1 contrast, checked
  by `npm test`.
- Type: Archivo (SIL OFL, `public/fonts/`), served with the app and not by a
  third party, with tabular numerals for every dose, ratio, time and temperature.
- Motion is short (120 to 220 ms), only marks a change of state, and follows
  `prefers-reduced-motion`.
- Icons come from `lucide-react` only, at a uniform 1.65 stroke.
- Stage changes: a short tone (`utils/stage-sound.ts`) and, on Android browsers, a
  vibration (`utils/haptics.ts`). Laptops and iPhones cannot vibrate from a page, so
  the tone is on by default there. Both have a switch in Settings.
- Sheets and dialogs are native `<dialog>` elements, from the bottom on a phone and
  centred on wider screens. The browser handles Escape and keeps the focus inside. A
  dialog that deletes something puts the focus on the safe button.
- Touch targets are at least 44 px. Everything works with a keyboard.

## Offline

The service worker stores the whole app, fonts and SQLite included (about 2 MB), on
the first visit. A new version downloads in the background and waits until the user
accepts it, so it never replaces the app in the middle of a brew.

## Known gaps

- Reloading during a brew keeps the plan but restarts the timer.
- Stage changes are signalled by sound, vibration and the screen, not by
  notifications.
- Data does not sync between browsers. Backups are the only way to move it.
- Guide articles are static. Corrections ship with an update, and sources are
  listed as text rather than links.
