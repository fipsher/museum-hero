// Finds freely licensed photos for each museum on Wikimedia Commons (via Wikidata)
// and writes src/data/photos.json. Run: node scripts/fetch-photos.mjs
// Matches are accepted only if the Wikidata item lies within ~1.5 km of the museum pin.
import fs from 'node:fs';

const museums = JSON.parse(fs.readFileSync('src/data/museums.json', 'utf8'));
const OUT = 'src/data/photos.json';
const overrides = fs.existsSync('scripts/photo-overrides.json')
  ? JSON.parse(fs.readFileSync('scripts/photo-overrides.json', 'utf8'))
  : {};
const UA = { 'User-Agent': 'museum-stamp-map/1.0 (photo credits fetch)' };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const MAX = 3;

async function api(base, params) {
  const url = `${base}?${new URLSearchParams({ format: 'json', origin: '*', ...params })}`;
  for (let i = 0; i < 6; i++) {
    const res = await fetch(url, { headers: UA });
    if (res.ok) { await sleep(700); return res.json(); }
    const wait = Number(res.headers.get('retry-after')) || 5 * (i + 1);
    await sleep(wait * 1000);
  }
  throw new Error(`HTTP error for ${url}`);
}
const wd = (p) => api('https://www.wikidata.org/w/api.php', p);
const commons = (p) => api('https://commons.wikimedia.org/w/api.php', p);

const km = (a, b) => {
  const r = (d) => (d * Math.PI) / 180;
  const h = Math.sin(r(b.lat - a.lat) / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(r(b.lng - a.lng) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
};
const claim = (e, p) => e.claims?.[p]?.[0]?.mainsnak?.datavalue?.value;

async function findItem(m) {
  if (overrides[m.id]?.qid) return overrides[m.id].qid;
  const queries = [m.polishName, m.polishName.replace(/^MNK /, 'Muzeum Narodowe w Krakowie '), m.name];
  for (const q of queries) {
    for (const language of ['pl', 'en']) {
      const s = await wd({ action: 'wbsearchentities', search: q, language, limit: '7' });
      const ids = (s.search || []).map((x) => x.id);
      if (!ids.length) continue;
      const { entities } = await wd({ action: 'wbgetentities', ids: ids.join('|'), props: 'claims' });
      for (const id of ids) {
        const c = claim(entities[id], 'P625');
        if (c && km(m, { lat: c.latitude, lng: c.longitude }) < 1.5 && (claim(entities[id], 'P18') || claim(entities[id], 'P373'))) return id;
      }
    }
  }
  return null;
}

// Extra photos come from the item's Commons category; set "mainOnly" in
// scripts/photo-overrides.json for museums whose category holds unsuitable images.
async function filesFor(qid, mainOnly) {
  const { entities } = await wd({ action: 'wbgetentities', ids: qid, props: 'claims' });
  const e = entities[qid];
  const files = [];
  const main = claim(e, 'P18');
  if (main) files.push(`File:${main}`);
  const cat = claim(e, 'P373');
  if (cat && !mainOnly) {
    const r = await commons({ action: 'query', list: 'categorymembers', cmtitle: `Category:${cat}`, cmtype: 'file', cmlimit: '40' });
    for (const f of r.query?.categorymembers ?? []) {
      if (/\.(jpe?g)$/i.test(f.title) && !files.includes(f.title)) files.push(f.title);
    }
  }
  return files;
}

const strip = (html = '') => html.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();

async function describe(titles) {
  if (!titles.length) return [];
  const r = await commons({
    action: 'query', titles: titles.join('|'), prop: 'imageinfo',
    iiprop: 'url|extmetadata|size', iiurlwidth: '900',
  });
  const pages = Object.values(r.query?.pages ?? {});
  const byTitle = new Map(pages.map((p) => [p.title, p]));
  return titles.map((t) => byTitle.get(t)).filter((p) => p?.imageinfo?.[0]).map((p) => {
    const ii = p.imageinfo[0];
    const md = ii.extmetadata ?? {};
    return {
      src: ii.thumburl,
      width: ii.thumbwidth,
      height: ii.thumbheight,
      page: ii.descriptionurl,
      author: strip(md.Artist?.value) || 'Unknown author',
      license: strip(md.LicenseShortName?.value) || 'see source',
      landscape: ii.width >= ii.height,
    };
  });
}

// Incremental: keep museums already fetched unless --all is passed.
const out = !process.argv.includes('--all') && fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : {};
for (const m of museums) {
  if (out[m.id]?.photos?.length && !overrides[m.id]) continue;
  try {
    const qid = await findItem(m);
    if (!qid) { console.log(`${m.id}\t—\tno match`); continue; }
    const titles = overrides[m.id]?.files ?? (await filesFor(qid, overrides[m.id]?.mainOnly));
    // Prefer the main image, then landscape shots; keep MAX.
    let photos = await describe(titles.slice(0, 12));
    photos = [photos[0], ...photos.slice(1).sort((a, b) => b.landscape - a.landscape)].filter(Boolean).slice(0, MAX);
    out[m.id] = { wikidata: qid, photos: photos.map(({ landscape, ...p }) => p) };
    console.log(`${m.id}\t${qid}\t${photos.length} photos\t${m.name}`);
  } catch (err) {
    console.log(`${m.id}\terror\t${err.message}`);
  }
}
fs.writeFileSync(OUT, JSON.stringify(out, null, 2) + '\n');
console.log(`Wrote ${Object.keys(out).length} museums to ${OUT}`);
