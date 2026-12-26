# CLAUDE.md

Guidance for Claude Code when working in this repository.

Brewmate Web is the browser version of the Brewmate Android app: an offline-first
pour-over companion for any dripper and any grinder. It has no server, and makes no
network calls beyond loading its own files, by design. The Android app is a separate
project. Its logic was copied from there, so a fix in `services/`, `utils/`,
`constants/` or the migrations may be needed in both; say so when you make one.

## Commands

```bash
npm ci
npm run dev                          # http://localhost:5173
npm run typecheck
npm run lint
npm test                             # all logic tests (node:test through tsx)
npx tsx --test --test-name-pattern="timeline" tests/logic.test.ts   # a single test
python scripts/verify-schema.py      # schema, queries and cascades against real SQLite
npm run build                        # into .cloudflare/output/v1/workers/default/assets
npm run preview                      # the build, with the service worker
npx cf deploy --dry-run              # checks the Cloudflare config, uploads nothing
```

Never run `npm run deploy` unless the user asks for it.

## Architecture

**Layers.** Pages in `src/pages` compose components and call `src/services/*`. Each
service function takes the `SQLiteDatabase` as its first argument, owns its SQL, and
maps snake_case rows to the camelCase types in `src/types`. Keep SQL out of pages (the
three library counts in Settings are the only exception).

**Startup.** `src/app.tsx` holds the providers and every route. `ConnectionGate` shows
the page only once the database is open and preferences are loaded.

**Database.** SQLite runs in a worker on OPFS (`database/worker.ts`), one tab at a time
(`database/connection.ts`: Web Lock plus BroadcastChannel). `database/client.ts` keeps
expo-sqlite's method names, so SQL and migrations stay the same as Android's. Do not
turn on WAL: the `opfs-sahpool` VFS does not support it.

**Reading data.** `useQuery(loader, { key, remember })` in `hooks/use-database.ts`. Put
route params in `key`, or key the component by id. `remember` keeps the last result for
a page, so going back does not flash a loading state. After a write on the same page,
call `reload()`. There is no global store.

**Brew flow.** Home, the calculator, recipe pages and "brew again" build a `BrewDraft`,
call `beginBrew(draft)`, then go to `/brewing/timer`. The draft is also in
`sessionStorage`, so a reload keeps the plan, not the running time. Elapsed time comes
from wall-clock timestamps; never accumulate ticks. Leaving a started brew asks first
(`useBlocker`, `beforeunload`).

### Water invariant

- Pour stages must always add up exactly to the total water, on a 0.1 g grid with each
  stage at least 0.1 g. Use the helpers in `utils/calculations.ts` (`round1`,
  `distributeWater`, `adjustStageAmount`) instead of ad hoc arithmetic.
- `useBrewPlan` is the only place a plan is edited; the calculator and the recipe form
  share it. Its rules are pure functions in `services/calculator/plan.ts`.
- Stage fields use `NumberField lazy`, which reports a typed value on blur or Enter.
  Otherwise every digit would redistribute the water.
- Ice (`iceG`) is separate from the water total. A step may carry a `valve` position and
  its own `waterTempC` (null follows the recipe).
- Stored steps hold **cumulative** targets (`targetWaterG`), while the editor works in
  per-stage amounts. The last step's target is the source of truth for total water.

### Database changes

- The schema version and backup format must stay the same as the Android app's, or
  backups stop moving between them. Raise it with the user before changing either.
- Do not edit `SCHEMA_V1`. Add a numbered entry to `MIGRATIONS`, written so it can
  safely run again, and bump `SCHEMA_VERSION` in `database/schema.ts` by hand.
- Add new tables to `BACKUP_TABLES` in foreign-key-safe order. If rows belong to a
  parent, also add them to `OWNED_CHILD_TABLES` in `services/backup.ts`: restore runs
  with foreign keys off, so stale children would survive.
- `scripts/verify-schema.py` holds hand-copied service queries and migrations. Mirror
  changes there.
- `assignMissingLabelColors`, `normalizeLegacyGrinders` and `completeLegacyStarters` run
  after migrations and after every restore, so they must stay safe to repeat.
- Sessions store name snapshots of their bean, recipe and grinder so that history
  survives deletes.

### Language (English and Indonesian)

- UI strings go through `useTranslation()`. A new key goes in `i18n/types.ts`, `en.ts`
  and `id.ts`; typecheck enforces it.
- Text outside the dictionaries has its own Indonesian counterpart: guide articles
  (`constants/guide.ts` and `guide-id.ts`, same slugs in the same order), and the texts
  in `constants/defaults.ts`, `starter-recipes.ts` and `brewers.ts`.
- Seeded rows are stored in English. Translate them at render time with the `localize*`
  helpers. If you reword a starter recipe, keep the old English text in
  `STARTER_TEXT_TO_ID`. New default pour labels also need entries in those maps and in
  `DEFAULT_POUR_LABEL_RE` in `services/calculator/plan.ts`.

### Grinders

- Never convert a setting between grinder models. `utils/grinder.ts` converts within one
  profile only.
- `clicksPerRotation` and `micronsPerClick` are 0 when unknown. Hide them then.
- Nothing is seeded, so every page must work without a grinder. A catalogue `slug` is
  stored in `grinder_profiles.model`: never rename one that has shipped.
- Give a catalogue entry a range only when a source states it, mark it `maker` or
  `tested`, and list the source in `docs/recipe-sources.md`.

### UI conventions

- Colour means content, ink means action. Recipes and coffees carry a label colour;
  buttons, navigation and selection use `--accent`; red is only for deleting.
- `labelColor` is an index into `LABEL_COLORS`: append colours, never reorder them. Never
  let colour be the only cue. `labelVars(label)` sets `--label-*` on an element, and
  everything inside reads those.
- The pour profile fills with elapsed time, not water. The app does not read a scale, so
  do not present it as measured weight.
- Styles are CSS Modules using the variables from `styles/base.css` and
  `styles/theme-vars.ts` (values in `constants/theme.ts`). No inline colours or sizes.
- Breakpoints: 768 px (side rail), 1100 px (sidebar, two-column pages). Check a layout
  change at 375, 768 and 1280 px, in both themes and languages.
- Build pages from `components/layout/page.tsx` (`Page`, `PageHeader`, `LabelHeader`,
  `Split`, `ActionBar`). `Page` sets the document title.
- Links are links (`RowLink`, `ButtonLink`, `IconLink`) and actions are buttons.
- Mount a `Sheet` to open it. Ask and report through `useDialog()`, never `alert` or
  `confirm`.
- Vibration: set `haptic` on the component, or `data-haptic` on an element. Use `none`
  when the handler gives its own success or error pulse.
- Register new lucide icons in `ICON_MAP` in `components/common/icon.tsx`.

## Tests

Tests run in plain Node, so what they import must not touch the DOM when it loads.
`tests/database.test.ts` runs the real migrations, services and backups on `node:sqlite`.
The worker, the tab lock and the service worker have no automated tests: try them in a
browser after changing them.

## Releases

A version bump touches `package.json`, its lockfile and `APP_VERSION` in
`constants/defaults.ts`. `README.md` and `README.id.md` mirror each other section by
section.
