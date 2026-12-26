<p align="center">
  <img src="docs/banner-en.svg" width="100%" alt="Brewmate. Know when to pour, and how much. The pour profile of a recipe climbs to 45, 120, 190 and 240 grams over 3 minutes 15 seconds." />
</p>

<p align="center"><a href="README.id.md">Bahasa Indonesia</a></p>

Brewmate is a pour-over companion that runs in your browser, for any dripper and any
grinder. It works out your water, times every pour and remembers how the cup tasted.
Everything stays in that browser: there is no account and no server, and after the
first visit it works offline.

**Open it at [brewmate-app.pages.dev](https://brewmate-app.pages.dev).**

This is the web version of the [Brewmate Android app](https://github.com/agungkrishna-code/brewmate).
Backups move between the two.

<p align="center">
  <img src="docs/home.png" width="100%" alt="Home on a wide screen, with the last used recipe on a coloured card, recent coffees and pinned recipes" />
</p>

<p align="center">
  <img src="docs/timer.png" width="49%" alt="Brewing timer in the second stage: Pour to 150 g in very large type, with the clocks and controls on the right" />
  <img src="docs/recipes.png" width="49%" alt="Recipe library in two columns, each recipe on its own coloured card with its pour profile" />
</p>

<p align="center">
  <img src="docs/phone-home.png" width="24%" alt="Home on a phone" />
  <img src="docs/phone-brew.png" width="24%" alt="Calculator on a phone" />
  <img src="docs/phone-recipe.png" width="24%" alt="Recipe page on a phone" />
</p>

## What it does

### Plan the brew

Set the dose, ratio, temperature, bloom and up to six pours. Change one pour and
another takes up the difference, so the stages always add up to the total water,
to 0.1 g. Pick a dripper, a grind size and, for iced coffee, the ice. Save the
result as a recipe of your own.

### Start from a recipe that works

32 recipes are built in: 21 from champions, roasters and brewers for the V60,
Origami, Orea, Kalita Wave, Chemex, Hario Switch and Solo Dripper, 3 iced ones,
5 for a kind of coffee (dark, light, natural and honey, anaerobic, decaf) and 3
simple starters. Tetsu Kasuya, James Hoffmann, Scott Rao, Matt Winton, Lance
Hedrick, Carlos Medina, Martin Wölfl and George Peng are among the names. Each
credited recipe shows its author and source, and its notes say which values
Brewmate had to fill in. The [full list with links](docs/recipe-sources.md) is in
the docs.

### Follow the pour

The timer fills the screen with the recipe's colour. The largest number is the
weight to pour to on your scale, with the pour profile, the time left and what
comes next around it. For a Switch it says when to open and close the valve, and it
names a new water temperature when a recipe changes it. A short tone marks each
stage, Android phones vibrate as well, and the screen stays awake.

### Keep what worked

Log each brew with its coffee, grinder, grind setting and notes, then rate
acidity, sweetness, bitterness, body, clarity and aftertaste from 1 to 5. Two
brews can be compared side by side, and any brew can be repeated from the
journal.

### Learn while you wait

Eleven guide articles are built in. They cover pour-over basics, dialling in the
grind, water, fresh beans, pouring, fixing a sour or bitter cup, calibrating a
grinder, the 4:6 method, choosing a dripper, using the Switch valve and iced
pour-over. Each one lists its sources.

The app is in English and Indonesian, with light and dark themes.

## Grinders

Recipes name a grind size, such as medium-fine, instead of a number. Pick your
grinder once and every recipe shows where to start on it, in the numbers that
grinder uses.

| You read | For example | Pour-over range |
|---|---|---|
| clicks from zero | Comandante C40 | 18 to 35 clicks |
| the number on the dial | TIMEMORE S5 Pro | 5 to 8 on the dial |
| full rotations | TIMEMORE C3 ESP Pro | 1.4 to 2.0 rotations |

The catalogue holds 47 models from TIMEMORE, 1Zpresso, KINGrinder, Comandante,
Kinu, Hario, Baratza, Fellow, Turin, Niche, Wilfa, Eureka and others. Each range is
marked as the maker's or as tested by a reviewer. Where no trustworthy range was
found, the app says so instead of guessing. You can add any other grinder by hand.

One click on one grinder is not one click on another, so Brewmate never converts a
setting between models. Once you save your own range, recipes use that. The app
also keeps the setting that worked for each coffee, next to its latest score.

## Your data

Recipes, coffees and brews are kept by the browser, on that device. They do not sync
to other browsers or devices.

> [!WARNING]
> Clearing the site's data deletes your recipes and journal, and Safari may do so by
> itself when a site has not been opened for a while. Export a backup from
> **Settings** now and then. You can restore it in any browser, or in the Android app.

Brewmate loads its own files and makes no other network calls. There are no
analytics.

## Limits

- It needs a current browser: Chrome or Edge 111, Firefox 121, Safari 16.4, or newer.
  Private windows may not allow it to store anything.
- It works in one tab at a time. A second tab offers to take over.
- The page must be served over HTTPS, or from `localhost`.
- The timer does not read your scale. It shows the target, and you pour to it.
- Keep the timer on screen. Reloading the page restarts the brew.
- iPhones cannot vibrate from a web page, so they only play the tone.

## For developers

Built with Vite, React, TypeScript and SQLite compiled to WebAssembly. You need
Node.js 22.13+ or 24.3+.

```bash
npm ci
npm run dev
```

- [Development](docs/development.md): run it, check it, put it on Cloudflare
- [Architecture](docs/architecture.md): project structure, storage, water arithmetic,
  design notes

## License

[MIT](LICENSE). The Archivo typeface is under the
[SIL Open Font License](public/fonts/OFL.txt).

The built-in recipes and grinder ranges are places to begin, not rules. Adjust the
grind, change the temperature and trust the cup.

People, roasters and brands are named to credit their work. None of them is
affiliated with Brewmate or endorses it.
