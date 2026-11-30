// One colour per booklet group. Used for markers, badges, legend and stamp ink.
export const GROUPS = [
  { name: 'Wawel Hill', color: '#c0392b' },
  { name: 'National Museum (MNK)', color: '#1f5fbf' },
  { name: 'Museum of Kraków', color: '#1e8a5a' },
  { name: 'Other museums', color: '#7b3fb5' },
  { name: 'Just for fun', color: '#d9730d' },
  { name: 'Outside Kraków', color: '#4b5563' },
];

const byName = new Map(GROUPS.map((g) => [g.name, g.color]));
export const groupColor = (name) => byName.get(name) ?? '#4b5563';
