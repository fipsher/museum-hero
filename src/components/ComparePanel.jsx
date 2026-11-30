import { useMemo, useState } from 'react';
import { compareProgress } from '../lib/compare.js';
import { groupColor } from '../lib/groups.js';

const Stars = ({ n, label }) => (n ? <span className="mini-stars" aria-label={`${label}: ${n} stars`}>{'★'.repeat(n)}</span> : null);

function Section({ title, items, open, onToggle, onPick, mine, friend, friendName }) {
  return (
    <div className="cmp-section">
      <button className="cmp-head" onClick={onToggle} aria-expanded={open}>
        <span>{title} · {items.length}</span>
        <span aria-hidden>{open ? '▾' : '▸'}</span>
      </button>
      {open && (
        <ul className="cmp-list">
          {items.map((m) => (
            <li key={m.id}>
              <button onClick={() => onPick(m)}>
                <span className="badge small" style={{ '--c': groupColor(m.group) }}>{m.id}</span>
                <span className="grow">{m.name}</span>
                <Stars n={mine[m.id]} label="Your rating" />
                {friend[m.id] ? <span className="mini-stars friend" aria-label={`${friendName}'s rating: ${friend[m.id]} stars`}>{'★'.repeat(friend[m.id])}</span> : null}
              </button>
            </li>
          ))}
          {!items.length && <li className="muted small">None</li>}
        </ul>
      )}
    </div>
  );
}

export default function ComparePanel({ museums, achievements, myRatings, friend, view, onView, onPick, onCatchUp, onClose }) {
  const c = useMemo(() => compareProgress(museums, achievements, friend), [museums, achievements, friend]);
  const [open, setOpen] = useState('friend');
  const me = c.both.length + c.onlyMe.length;
  const them = c.both.length + c.onlyFriend.length;
  const created = friend.created.toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
  const toggle = (k) => setOpen((o) => (o === k ? null : k));
  const sectionProps = { onPick, mine: myRatings, friend: friend.ratings, friendName: friend.name };

  return (
    <section className={`sheet compare ${view === 'map' ? 'compact' : ''}`} aria-label={`You vs ${friend.name}`}>
      <button className="sheet-close" onClick={onClose} aria-label="Close comparison">×</button>
      <div>
        <h2>You vs {friend.name}</h2>
        <p className="muted small">{friend.name}’s link from {created} · not saved</p>
      </div>
      <div className="segmented" role="radiogroup" aria-label="View">
        {[['lists', 'Lists'], ['map', 'Map']].map(([v, l]) => (
          <button key={v} role="radio" aria-checked={view === v} className={view === v ? 'on' : ''} onClick={() => onView(v)}>{l}</button>
        ))}
      </div>

      {view === 'map' ? (
        <div className="cmp-legend">
          <span><i className="half both" /> Both</span>
          <span><i className="half me" /> Only you</span>
          <span><i className="half friend" /> Only {friend.name}</span>
          <span><i className="half none" /> Neither</span>
        </div>
      ) : (
        <>
          <div className="metrics">
            <div><small>You</small><strong>{me}</strong></div>
            <div><small>Both</small><strong>{c.both.length}</strong></div>
            <div><small>{friend.name}</small><strong>{them}</strong></div>
          </div>

          <div className="cmp-groups">
            {c.groups.map((g) => (
              <div key={g.name} style={{ '--c': groupColor(g.name) }}>
                <div className="cmp-group-head"><span>{g.name}</span><span className="muted">{g.me} · {g.friend} / {g.total}</span></div>
                <div className="cmp-bar"><i style={{ width: `${(g.me / g.total) * 100}%` }} /></div>
                <div className="cmp-bar them"><i style={{ width: `${(g.friend / g.total) * 100}%` }} /></div>
              </div>
            ))}
            <p className="muted small">Top bar you · lower bar {friend.name}</p>
          </div>

          <Section title={`Only ${friend.name}`} items={c.onlyFriend} open={open === 'friend'} onToggle={() => toggle('friend')} {...sectionProps} />
          {c.onlyFriend.length > 0 && (
            <button className="btn wide" onClick={() => onCatchUp(c.onlyFriend.map((m) => m.id))}>Plan a route to catch up</button>
          )}
          <Section title="Only you" items={c.onlyMe} open={open === 'me'} onToggle={() => toggle('me')} {...sectionProps} />
          <Section title="Both" items={c.both} open={open === 'both'} onToggle={() => toggle('both')} {...sectionProps} />
          <p className="muted small">Gold stars: your rating · blue stars: {friend.name}’s.</p>
        </>
      )}
    </section>
  );
}
