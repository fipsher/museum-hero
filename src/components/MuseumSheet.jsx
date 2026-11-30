import { navigateUrl } from '../lib/route.js';
import { groupColor } from '../lib/groups.js';
import Stamp from './Stamp.jsx';

const formatDate = (iso) =>
  new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });

export default function MuseumSheet({ museum, achievedAt, inRoute, justStamped, onAchieve, onRemove, onToggleRoute, onClose }) {
  const color = groupColor(museum.group);
  return (
    <section className={`sheet museum ${justStamped ? 'thud' : ''}`} aria-label={museum.name} style={{ '--c': color }}>
      {achievedAt && <Stamp museum={museum} date={achievedAt} color={color} size={96} className={`sheet-stamp ${justStamped ? 'late' : ''}`} />}
      <button className="sheet-close" onClick={onClose} aria-label="Close">×</button>
      <div className="sheet-head">
        <span className={`badge ${achievedAt ? 'achieved' : ''}`}>{museum.id}</span>
        <div>
          <h2>
            {museum.name} {museum.mustSee && <span className="star" title="Must-see">★</span>}
          </h2>
          <p className="muted">{museum.polishName}</p>
        </div>
      </div>

      <div className={`status ${achievedAt ? 'done' : ''}`}>
        {achievedAt ? <>✓ Stamp collected · {formatDate(achievedAt)}</> : 'Not visited yet'}
      </div>

      <p className="meta">
        <span className="group-tag"><i className="dot" />{museum.group}</span> · <span>{museum.address}</span>
      </p>
      {museum.notes && <p className="notes">{museum.notes}</p>}

      <div className="actions">
        <a className="btn primary" href={navigateUrl(museum)} target="_blank" rel="noopener noreferrer">
          Navigate
        </a>
        {achievedAt ? (
          <button className="btn danger" onClick={onRemove}>Remove stamp</button>
        ) : (
          <button className="btn success" onClick={onAchieve}>Collect stamp</button>
        )}
        <button className="btn" onClick={onToggleRoute}>{inRoute ? 'Remove from route' : 'Add to route'}</button>
      </div>
    </section>
  );
}
