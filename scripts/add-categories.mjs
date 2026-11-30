// Adds each museum's Commons category (Wikidata P373) and "more"/"exclude" flags to src/data/photos.json,
// used by the app to load extra photos live. Run: node scripts/add-categories.mjs
import fs from 'node:fs';

const OUT = 'src/data/photos.json';
const photos = JSON.parse(fs.readFileSync(OUT, 'utf8'));
const overrides = JSON.parse(fs.readFileSync('scripts/photo-overrides.json', 'utf8'));
const ids = Object.values(photos).map((p) => p.wikidata);
const url = `https://www.wikidata.org/w/api.php?${new URLSearchParams({
  format: 'json', action: 'wbgetentities', props: 'claims', ids: ids.join('|'),
})}`;
const { entities } = await (await fetch(url, { headers: { 'User-Agent': 'museum-stamp-map/1.0' } })).json();

for (const [id, p] of Object.entries(photos)) {
  const o = overrides[id] ?? {};
  const cat = entities[p.wikidata]?.claims?.P373?.[0]?.mainsnak?.datavalue?.value;
  delete p.category; delete p.exclude;
  if (cat && o.more !== false) p.category = cat;
  if (o.exclude?.length) p.exclude = o.exclude;
}
fs.writeFileSync(OUT, JSON.stringify(photos, null, 2) + '\n');
console.log(Object.entries(photos).map(([id, p]) => `${id}:${p.category ?? '-'}`).join('\n'));
