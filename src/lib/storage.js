// Achievements live only in this browser (localStorage). No accounts, no sync.
const KEY = 'museumHero.achievements.v1';

export function loadAchievements() {
  try {
    const value = JSON.parse(localStorage.getItem(KEY) || '{}');
    return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  } catch {
    return {};
  }
}

export function saveAchievements(achievements) {
  try {
    localStorage.setItem(KEY, JSON.stringify(achievements));
  } catch {
    // Private mode / storage disabled: keep working in memory only.
  }
}

// Ask the browser not to evict our data (helps on Safari/Chrome when installed to home screen).
export function requestPersistentStorage() {
  try {
    navigator.storage?.persist?.().catch(() => {});
  } catch {
    /* ignore */
  }
}

export function exportAchievements(achievements) {
  const blob = new Blob([JSON.stringify({ version: 1, achievements }, null, 2)], {
    type: 'application/json',
  });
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
  const data = JSON.parse(await file.text());
  const achievements = data?.achievements ?? data;
  if (!achievements || typeof achievements !== 'object') throw new Error('Not a Museum Hero backup');
  const clean = {};
  for (const [id, date] of Object.entries(achievements)) {
    if (/^\d+$/.test(id) && typeof date === 'string' && !Number.isNaN(Date.parse(date))) clean[id] = date;
  }
  return clean;
}
