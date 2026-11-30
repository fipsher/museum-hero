import { routeLegs } from '../lib/route.js';

const MODES = [
  ['walking', 'Walk'],
  ['transit', 'Transit'],
  ['bicycling', 'Bike'],
  ['driving', 'Car'],
];

export default function RoutePanel({
  museums, routeIds, plan, mode, busy, useMyLocation,
  onModeChange, onUseMyLocationChange, onRemove, onClear, onAddUnvisited, onBuild, onClose, onFocus,
}) {
  const byId = new Map(museums.map((m) => [m.id, m]));
  const selected = routeIds.map((id) => byId.get(id));
  const legs = plan ? routeLegs(plan.order, plan.origin, mode) : [];

  return (
    <section className="sheet route" aria-label="Route planner">
      <button className="sheet-close" onClick={onClose} aria-label="Close">×</button>
      <h2>Plan a route</h2>

      {!plan && (
        <>
          <p className="muted">Tap museums on the map to add or remove them ({selected.length} selected).</p>
          {selected.length > 0 && (
            <ul className="chips">
              {selected.map((m) => (
                <li key={m.id}>
                  <button className="chip" onClick={() => onRemove(m.id)} title="Remove">
                    {m.id}. {m.name} <span aria-hidden>×</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          <div className="row">
            <button className="btn small" onClick={onAddUnvisited}>Add all not-visited</button>
            {selected.length > 0 && <button className="btn small" onClick={onClear}>Clear</button>}
          </div>
        </>
      )}

      <div className="segmented" role="radiogroup" aria-label="Travel mode">
        {MODES.map(([value, label]) => (
          <button key={value} role="radio" aria-checked={mode === value} className={mode === value ? 'on' : ''} onClick={() => onModeChange(value)}>
            {label}
          </button>
        ))}
      </div>

      {!plan && (
        <>
          <label className="check">
            <input type="checkbox" checked={useMyLocation} onChange={(e) => onUseMyLocationChange(e.target.checked)} />
            Start from my current location
          </label>
          <button className="btn primary wide" disabled={selected.length < 1 || busy} onClick={onBuild}>
            {busy ? 'Finding your location…' : 'Build optimal route'}
          </button>
        </>
      )}

      {plan && (
        <>
          <p className="muted">
            {plan.origin ? 'From your location' : 'Starting at the first museum'} · ~{plan.totalKm.toFixed(1)} km in a straight line
          </p>
          <ol className="stops">
            {plan.order.map((m) => (
              <li key={m.id}>
                <button className="link" onClick={() => onFocus(m)}>{m.name}</button>
              </li>
            ))}
          </ol>
          {legs.length > 1 && (
            <p className="muted small">Google Maps allows only a few stops per link on phones, so the route is split into parts.</p>
          )}
          <div className="legs">
            {legs.map((leg, i) => (
              <a key={leg.url} className="btn primary" href={leg.url} target="_blank" rel="noopener noreferrer">
                Open in Google Maps{legs.length > 1 ? ` · part ${i + 1} (${leg.firstStop === leg.lastStop ? `stop ${leg.firstStop}` : `stops ${leg.firstStop}–${leg.lastStop}`})` : ''}
              </a>
            ))}
          </div>
          <button className="btn wide" onClick={onClear}>New route</button>
        </>
      )}
    </section>
  );
}
