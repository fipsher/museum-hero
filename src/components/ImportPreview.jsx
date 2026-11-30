const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

export default function ImportPreview({ summary, changed, showInstalledHint, onConfirm, onCancel }) {
  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="import-title">
      <div className="modal">
        <h2 id="import-title">{changed ? 'Import from sync link?' : 'Already up to date'}</h2>
        {changed ? (
          <ul className="summary">
            {summary.added > 0 && <li>+ {plural(summary.added, 'stamp', 'stamps')}</li>}
            {summary.removed > 0 && <li>− {plural(summary.removed, 'stamp removed', 'stamps removed')}</li>}
            {summary.notes > 0 && <li>✎ {plural(summary.notes, 'note updated', 'notes updated')}</li>}
          </ul>
        ) : (
          <p className="muted">This device already has everything in that link.</p>
        )}
        {changed && <p className="muted small">Newer changes on this device are kept.</p>}
        {showInstalledHint && (
          <p className="callout small">
            Have Museum Hero installed on your Home Screen? This opened in your browser, not the app, and they keep separate data. To import into the app,
            copy the link and paste it in the app under ⋯ → Sync devices.
          </p>
        )}
        <div className="row end">
          {changed ? (
            <>
              <button className="btn" onClick={onCancel}>Cancel</button>
              <button className="btn primary" onClick={onConfirm}>Merge</button>
            </>
          ) : (
            <button className="btn primary" onClick={onCancel}>OK</button>
          )}
        </div>
      </div>
    </div>
  );
}
