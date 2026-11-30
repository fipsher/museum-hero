// Friend progress links (#friend=…): a read-only snapshot of someone's stamps and star ratings.
// Opening one shows a comparison in memory only — nothing about the friend is stored.
import { packJson, unpackJson, appBaseUrl, payloadAfter } from './sync.js';

const NAME_KEY = 'museumHero.displayName';
const sec = (ms) => Math.round(ms / 1000);

export const loadDisplayName = () => { try { return localStorage.getItem(NAME_KEY) || ''; } catch { return ''; } };
export const saveDisplayName = (n) => { try { localStorage.setItem(NAME_KEY, n); } catch { /* ignore */ } };

export async function makeProgressLink(data, name) {
  const s = Object.entries(data.stamps).filter(([, x]) => x.at).map(([id, x]) => [+id, sec(Date.parse(x.at))]);
  const r = Object.entries(data.notes).filter(([, n]) => n.rating).map(([id, n]) => [+id, n.rating]);
  return `${appBaseUrl()}#friend=${await packJson({ v: 1, n: name.trim().slice(0, 40), d: sec(Date.now()), s, r })}`;
}

/** Returns { name, created: Date, stamps: { [id]: iso }, ratings: { [id]: 1..5 } }. Throws if invalid. */
export async function readProgressLink(text) {
  if (!String(text).includes('friend=') && String(text).includes('sync=')) {
    throw new Error('This is a sync link, not a friend progress link');
  }
  const c = await unpackJson(payloadAfter(text, 'friend'));
  if (c?.v !== 1 || !Array.isArray(c.s)) throw new Error('Unknown progress link format');
  const stamps = {};
  for (const [id, at] of c.s) if (Number.isInteger(id) && Number.isFinite(at)) stamps[id] = new Date(at * 1000).toISOString();
  const ratings = {};
  for (const [id, r] of c.r ?? []) if (Number.isInteger(id) && Number.isInteger(r) && r >= 1 && r <= 5) ratings[id] = r;
  return {
    name: (typeof c.n === 'string' && c.n.trim()) || 'Your friend',
    created: new Date((c.d || 0) * 1000),
    stamps,
    ratings,
  };
}

export const hasFriendInUrl = () => location.hash.includes('friend=');

/** Splits museums into both / onlyMe / onlyFriend and per-group counts. */
export function compareProgress(museums, mine, friend) {
  const both = [], onlyMe = [], onlyFriend = [];
  const groups = new Map();
  for (const m of museums) {
    const a = !!mine[m.id], b = !!friend.stamps[m.id];
    if (a && b) both.push(m); else if (a) onlyMe.push(m); else if (b) onlyFriend.push(m);
    const g = groups.get(m.group) ?? { name: m.group, total: 0, me: 0, friend: 0 };
    g.total++; g.me += a; g.friend += b;
    groups.set(m.group, g);
  }
  return { both, onlyMe, onlyFriend, groups: [...groups.values()] };
}

/** id -> 'both' | 'me' | 'friend' | 'none' for the map markers. */
export function compareStates(museums, mine, friend) {
  return Object.fromEntries(museums.map((m) => {
    const a = !!mine[m.id], b = !!friend.stamps[m.id];
    return [m.id, a && b ? 'both' : a ? 'me' : b ? 'friend' : 'none'];
  }));
}
