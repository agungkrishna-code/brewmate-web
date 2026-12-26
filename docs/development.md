# Development

[Bahasa Indonesia](development.id.md) · [Architecture](architecture.md) · [README](../README.md)

- [Requirements](#requirements)
- [First run](#first-run)
- [Checks](#checks)
- [Production build](#production-build)
- [Deploying to Cloudflare](#deploying-to-cloudflare)
- [Troubleshooting](#troubleshooting)

## Requirements

| What | Version | Check with |
|---|---|---|
| Node.js | 22.13+, 24.3+ or 26+ | `node -v` |
| Python 3 | only for `verify-schema.py` | `python --version` |

## First run

```bash
npm ci
npm run dev
```

Open <http://localhost:5173>. Saving a file updates the page.

The browser only offers its private file system over HTTPS or on `localhost`. Opening
the dev server from a phone at `http://192.168.x.x` shows "This browser cannot store your brews"; test on a
phone with a deployed version.

## Checks

```bash
npm run typecheck                   # tsc --noEmit
npm run lint                        # eslint
npm test                            # calculator, timer, recipes, grinders, migrations, backups
python scripts/verify-schema.py     # schema and service queries against real SQLite
npm run build                       # proves the production bundle compiles
```

## Production build

```bash
npm run build
npm run preview
```

The build goes to `dist/`. The service worker exists only there, not on the dev server.
To test offline use, open the preview once, stop it, and reload the page.

Another static host works too. Upload that folder, send unknown addresses to
`index.html` with status 200, and serve it over HTTPS. `_headers` is Cloudflare's
format; elsewhere, set those headers in the host's own way.

## Deploying to Cloudflare

The site runs on Cloudflare Pages at <https://brewmate-app.pages.dev>. It is static files
only. Pages answers unknown addresses with `index.html` as long as the build has no
`404.html`, so do not add one. The project name, `brewmate-app`, is in the `deploy`
script in `package.json` and is part of the address.

```bash
npx wrangler login
npm run deploy   # builds, then uploads dist/ as the live version
```

Pushing to GitHub does not update the site.

A visitor who has the site open is offered the new version once it has downloaded.

Data belongs to the address. If the site moves to another domain, users have to export
a backup on the old one and restore it on the new one.

## Troubleshooting

| Symptom | Cause | Fix |
|---|---|---|
| "Brewmate is open in another tab" | another tab or window has the database | press "Use it here" |
| "This browser cannot store your brews" | plain HTTP on an address other than `localhost`, a private window or an old browser | use HTTPS or `localhost` |
| An old version keeps showing on `localhost:4173` | the service worker still serves it | accept the update, or unregister it under Application in the browser's developer tools |
| You want an empty database | | clear the site data in the developer tools; this deletes everything |
