# Museum Hero · Kraków

A small web app that goes with the printed Kraków museum stamp booklet.

- Map of all 49 museums from the booklet (numbers match the booklet).
- Hollow marker = not visited, filled marker = stamp collected; ★ = must-see.
- Tap a marker: name, status, date collected, **Navigate** (opens Google Maps), **Collect / Remove stamp**, **Add to route**.
- **Route**: pick museums, choose walk / transit / bike / car, get the shortest order (from your current location if allowed) and open it in Google Maps. Long routes are split into parts because Google Maps links only allow a few stops on phones.
- **List**: search and filter museums.

## Data & privacy

Progress is stored only in the browser (`localStorage`) on the device you use — no accounts, no server.
Different browsers/devices keep separate progress. Use **⋯ → Save backup file / Restore from backup** to move it.

> Safari can clear site data for sites you haven't opened in a while. Adding the site to the Home Screen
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

## Deployment

Every push to `main` builds and deploys to GitHub Pages via `.github/workflows/deploy.yml`.
The site base path is set in `vite.config.js` (`base: '/museum-hero/'`) and must match the repository name.

Map data © OpenStreetMap contributors.
