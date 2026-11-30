// Sync links: all user data packed into the URL fragment (#sync=…), which browsers never send
// to the server. Data is compacted, deflate-compressed and base64url-encoded.
import { normalize } from './store.js';

const PREFIX = 'sync=';
const sec = (ms) => Math.round(ms / 1000);

function compact(data) {
  return {
    v: 2,
    s: Object.entries(data.stamps).map(([id, s]) => [+id, s.at ? sec(Date.parse(s.at)) : 0, sec(s.t)]),
    n: Object.entries(data.notes).map(([id, n]) => [+id, n.text, n.rating, sec(n.t)]),
  };
}

function expand(c) {
  if (c?.v !== 2) throw new Error('Unknown sync format');
  const data = { v: 2, stamps: {}, notes: {} };
  for (const [id, at, t] of c.s ?? []) data.stamps[id] = { at: at ? new Date(at * 1000).toISOString() : null, t: t * 1000 };
  for (const [id, text, rating, t] of c.n ?? []) data.notes[id] = { text, rating, t: t * 1000 };
  return normalize(data);
}

const toB64url = (bytes) => {
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};
const fromB64url = (s) => {
  const bin = atob(s.replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
};

async function pipe(bytes, stream) {
  return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer());
}

// Shared helpers for any "#key=<packed JSON>" link (sync links, friend progress links).
export async function packJson(obj) {
  const json = new TextEncoder().encode(JSON.stringify(obj));
  return toB64url(await pipe(json, new CompressionStream('deflate-raw')));
}
export async function unpackJson(payload) {
  const json = await pipe(fromB64url(payload), new DecompressionStream('deflate-raw'));
  return JSON.parse(new TextDecoder().decode(json));
}
export const appBaseUrl = () => `${location.origin}${import.meta.env.BASE_URL}`;

/** Finds `key=` in a full link / fragment / raw text and returns the payload after it. */
export function payloadAfter(text, key) {
  const s = String(text).trim();
  const i = s.indexOf(`${key}=`);
  return (i >= 0 ? s.slice(i + key.length + 1) : s).split(/[&\s]/)[0];
}

export async function makeSyncLink(data) {
  return `${appBaseUrl()}#${PREFIX}${await packJson(compact(data))}`;
}

/** Extracts and decodes sync data from a full link, a fragment, or the raw payload. Throws if invalid. */
export async function readSyncLink(text) {
  if (String(text).includes('friend=')) throw new Error('This is a friend progress link, not a sync link');
  const payload = payloadAfter(text, 'sync');
  if (!payload) throw new Error('No sync data found');
  return expand(await unpackJson(payload));
}

export const hasSyncInUrl = () => location.hash.includes(PREFIX);
export const clearSyncFromUrl = () => history.replaceState(null, '', location.pathname + location.search);
