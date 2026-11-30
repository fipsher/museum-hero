import { useState } from 'react';
import { groupColor } from '../lib/groups.js';

export default function ListPanel({ museums, achievements, onPick, onClose }) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const q = query.trim().toLowerCase();
  const items = museums.filter((m) => {
    if (filter === 'done' && !achievements[m.id]) return false;
    if (filter === 'todo' && achievements[m.id]) return false;
    return !q || `${m.name} ${m.polishName} ${m.address} ${m.group}`.toLowerCase().includes(q);
  });

  return (
    <section className="sheet list" aria-label="Museum list">
      <button className="sheet-close" onClick={onClose} aria-label="Close">×</button>
      <h2>Museums</h2>
      <input className="search" type="search" placeholder="Search…" value={query} onChange={(e) => setQuery(e.target.value)} />
      <div className="segmented">
        {[['all', 'All'], ['todo', 'Not visited'], ['done', 'Collected']].map(([v, l]) => (
          <button key={v} className={filter === v ? 'on' : ''} onClick={() => setFilter(v)}>{l}</button>
        ))}
      </div>
      <ul className="museum-list">
        {items.map((m) => (
          <li key={m.id}>
            <button onClick={() => onPick(m)}>
              <span className={`badge ${achievements[m.id] ? 'achieved' : ''}`} style={{ '--c': groupColor(m.group) }}>{m.id}</span>
              <span className="grow">
                {m.name} {m.mustSee && <span className="star">★</span>}
                <small className="muted">{m.group}</small>
              </span>
            </button>
          </li>
        ))}
        {!items.length && <li className="muted">Nothing found.</li>}
      </ul>
    </section>
  );
}
