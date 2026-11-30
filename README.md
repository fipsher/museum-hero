# Museum Hero · Kraków

A small web app that goes with the printed Kraków museum stamp booklet.

- Map of all 49 museums from the booklet (numbers match the booklet).
- Hollow marker = not visited, filled marker = stamp collected; ★ = must-see.
- Tap a marker: name, status, date collected, **Navigate** (opens Google Maps), **Collect / Remove stamp**, **Add to route**.
- **Route**: pick museums, choose walk / transit / bike / car, get the shortest order (from your current location if allowed) and open it in Google Maps. Long routes are split into parts because Google Maps links only allow a few stops on phones.
- **List**: search and filter museums.

- **My notes**: free text + 1–5 stars on any museum, saved automatically.
- **Installable app** (PWA): works offline (app, data, viewed map areas and photos are cached), install banner,
  "new version" prompt. iPhone: Share → Add to Home Screen.

## Data, privacy & sync

Stamps and notes are stored only in the browser (`localStorage`, key `museumHero.data.v2`) — no accounts, no server.
Every change has a timestamp, so data from two devices merges per museum (newest change wins; removals included).

**⋯ → Sync devices** creates a sync link (data compressed into the part after `#`, which is never sent to any server)
and shows it as a QR code. Open it on the other device and confirm the merge, or paste it in the Sync panel.
On iPhone, links and QR scans open in the default browser (Safari, Chrome, …), not the installed app, and the installed
app has its own storage — paste the link inside the app instead. Each browser also keeps its own separate data.
Backup files (⋯ → Save backup file / Restore) still work and are merged the same way.

**⋯ → Compare with a friend** creates a read-only progress link (`#friend=…`: display name, stamped museums with
dates, star ratings — never notes). Opening a friend's link shows "You vs …" (scores, per-group bars, only-you /
only-them / both lists, a half-filled-marker map, "plan a route to catch up"). The friend's data is kept in memory
only and is gone when the comparison is closed.

> iPhone browsers can clear site data for sites you haven't opened in a while. Adding the site to the Home Screen
> (Share → Add to Home Screen) makes the data much more durable; a backup file is the safe option.

## Development

```bash
npm install
npm run dev      # http://localhost:5173/museum-hero/
npm run build
```

Museum list: `data/museums.csv` (source) → `src/data/museums.json` (used by the app: coordinates,
`website`, `tickets`, `free` entry rules and `closed` notices — checked November 2026; free-entry rules change, so re-check yearly).
To add or fix a museum, edit `src/data/museums.json`.

Photos come from Wikimedia Commons and load live from Wikimedia's servers; only their links and
credits are stored in `src/data/photos.json`. Regenerate with `node scripts/fetch-photos.mjs`
(only fills missing museums; `--all` refetches everything), then `node scripts/add-categories.mjs`.
After the hand-picked photos, the app loads more live from the museum's Commons category as you swipe
(disabled with `"more": false` in the overrides; specific files blocked with `"exclude"`). Pin a Wikidata item, specific files, or
`mainOnly` for a museum in `scripts/photo-overrides.json`.

App icons are generated from `public/icon.svg` with `npx pwa-assets-generator` (config: `pwa-assets.config.js`).

## Deployment

Every push to `main` builds and deploys to GitHub Pages via `.github/workflows/deploy.yml`.
The site base path is set in `vite.config.js` (`base: '/museum-hero/'`) and must match the repository name.

Map data © OpenStreetMap contributors.
