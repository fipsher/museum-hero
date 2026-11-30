// User data (stamps + personal notes). Lives only in this browser's localStorage.
//
// Every entry carries `t` (ms timestamp of the last change) so two devices can be merged:
// for each museum the most recent change wins. Removing a stamp / clearing a note keeps a
// "tombstone" ({ at: null } / empty note) so the removal also wins over an older copy.
//
// Shape: { v: 2, stamps: { [id]: { at: iso|null, t } }, notes: { [id]: { text, rating, t } } }

const KEY = 'museumHero.data.v2';
const LEGACY_KEY = 'museumHero.achievements.v1';

export const emptyData = () => ({ v: 2, stamps: {}, notes: {} });

const isObj = (x) => x && typeof x === 'object' && !Array.isArray(x);
const validId = (id) => /^\d{1,3}$/.test(id);

// Accepts any version we have ever written (v2 data, v1 achievements map, v1 backup file).
export function normalize(raw) {
  const out = emptyData();
  if (!isObj(raw)) return out;
  if (raw.v === 2) {
    for (const [id, s] of Object.entries(isObj(raw.stamps) ? raw.stamps : {})) {
      if (!validId(id) || !isObj(s) || !Number.isFinite(s.t)) continue;
      const at = typeof s.at === 'string' && !Number.isNaN(Date.parse(s.at)) ? s.at : null;
      out.stamps[id] = { at, t: s.t };
    }
    for (const [id, n] of Object.entries(isObj(raw.notes) ? raw.notes : {})) {
      if (!validId(id) || !isObj(n) || !Number.isFinite(n.t)) continue;
      const rating = Number.isInteger(n.rating) && n.rating >= 1 && n.rating <= 5 ? n.rating : 0;
      out.notes[id] = { text: typeof n.text === 'string' ? n.text.slice(0, 5000) : '', rating, t: n.t };
    }
    return out;
  }
  const legacy = isObj(raw.achievements) ? raw.achievements : raw; // v1 backup file or v1 map
  for (const [id, at] of Object.entries(legacy)) {
    if (validId(id) && typeof at === 'string' && !Number.isNaN(Date.parse(at))) {
      out.stamps[id] = { at, t: Date.parse(at) };
    }
  }
  return out;
}

export function loadData() {
  try {
    const v2 = localStorage.getItem(KEY);
    if (v2) return normalize(JSON.parse(v2));
    const v1 = localStorage.getItem(LEGACY_KEY);
    if (v1) return normalize(JSON.parse(v1));
  } catch {
    /* storage unavailable or corrupt: start empty */
  }
  return emptyData();
}

export function saveData(data) {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    /* private mode / storage disabled: keep working in memory */
  }
}

export function hasAnyData(data) {
  return Object.values(data.stamps).some((s) => s.at) || Object.values(data.notes).some((n) => n.text || n.rating);
}

// Derived helpers
export const stampDates = (data) =>
  Object.fromEntries(Object.entries(data.stamps).filter(([, s]) => s.at).map(([id, s]) => [id, s.at]));

export const setStamp = (data, id, at) => ({
  ...data,
  stamps: { ...data.stamps, [id]: { at, t: Date.now() } },
});

export const setNote = (data, id, { text, rating }) => ({
  ...data,
  notes: { ...data.notes, [id]: { text, rating, t: Date.now() } },
});

/** Newest change per museum wins. Returns the merged data plus a summary of what `incoming` changed. */
export function merge(local, incoming) {
  const result = { ...local, stamps: { ...local.stamps }, notes: { ...local.notes } };
  const summary = { added: 0, removed: 0, notes: 0 };
  for (const [id, s] of Object.entries(incoming.stamps)) {
    const cur = local.stamps[id];
    if (cur && cur.t >= s.t) continue;
    if (!!cur?.at !== !!s.at) s.at ? summary.added++ : summary.removed++;
    result.stamps[id] = s;
  }
  for (const [id, n] of Object.entries(incoming.notes)) {
    const cur = local.notes[id];
    if (cur && cur.t >= n.t) continue;
    if ((cur?.text ?? '') !== n.text || (cur?.rating ?? 0) !== n.rating) summary.notes++;
    result.notes[id] = n;
  }
  return { result, summary, changed: summary.added + summary.removed + summary.notes > 0 };
}

export function requestPersistentStorage() {
  try {
    navigator.storage?.persist?.().catch(() => {});
  } catch {
    /* ignore */
  }
}

export function exportBackup(data) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `museum-hero-backup-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function readBackupFile(file) {
  return normalize(JSON.parse(await file.text()));
}
