import { navigateUrl, googlePhotosUrl } from '../lib/route.js';
import { groupColor } from '../lib/groups.js';
import Stamp from './Stamp.jsx';
import PhotoStrip from './PhotoStrip.jsx';
import NotesEditor from './NotesEditor.jsx';

const formatDate = (iso) =>
  new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });

export default function MuseumSheet({ museum, photos, photoCategory, photoExclude, achievedAt, note, onSaveNote, friendInfo, inRoute, justStamped, onAchieve, onRemove, onToggleRoute, onClose }) {
  const color = groupColor(museum.group);
  return (
    <section className={`sheet museum ${justStamped ? 'thud' : ''}`} aria-label={museum.name} style={{ '--c': color }}>
      <button className="sheet-close" onClick={onClose} aria-label="Close">×</button>
      <PhotoStrip key={`photos-${museum.id}`} photos={photos} category={photoCategory} exclude={photoExclude} name={museum.name} />

      <div className="sheet-top">
        {achievedAt && <Stamp museum={museum} date={achievedAt} color={color} size={96} className={`sheet-stamp ${justStamped ? 'late' : ''}`} />}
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
      </div>

      {friendInfo && (
        <p className="callout small">
          <strong>{friendInfo.name}:</strong>{' '}
          {friendInfo.at
            ? `stamped ${new Date(friendInfo.at).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })}`
            : 'not visited yet'}
          {friendInfo.rating ? ` · ${'★'.repeat(friendInfo.rating)}` : ''}
        </p>
      )}
      {museum.closed && <p className="callout warn">⚠︎ {museum.closed}</p>}
      {museum.free && (
        <p className="callout free">
          <strong>Free entry:</strong> {museum.free}
          <small className="muted"> · Rules change; check the website before you go.</small>
        </p>
      )}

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

      <NotesEditor key={`notes-${museum.id}`} note={note} onSave={onSaveNote} />

      <div className="links">
        {museum.tickets && (
          <a href={museum.tickets} target="_blank" rel="noopener noreferrer">🎟 Buy tickets</a>
        )}
        {museum.website && (
          <a href={museum.website} target="_blank" rel="noopener noreferrer">
            ↗ {museum.tickets ? 'Museum website' : 'Website & tickets'}
          </a>
        )}
        <a href={googlePhotosUrl(museum)} target="_blank" rel="noopener noreferrer">📷 More photos on Google Maps</a>
      </div>
    </section>
  );
}
