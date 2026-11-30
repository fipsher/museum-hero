import { GROUPS } from '../lib/groups.js';

export default function Legend({ museums, achievements }) {
  return (
    <ul className="legend">
      {GROUPS.map((g) => {
        const items = museums.filter((m) => m.group === g.name);
        const done = items.filter((m) => achievements[m.id]).length;
        return (
          <li key={g.name} style={{ '--c': g.color }}>
            <i className="dot" />
            <span className="grow">{g.name}</span>
            <span className="muted">{done}/{items.length}</span>
            <span className="mini-bar"><span style={{ width: `${(done / items.length) * 100}%` }} /></span>
          </li>
        );
      })}
    </ul>
  );
}
