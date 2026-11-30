import { useEffect, useState } from 'react';
import qrcode from 'qrcode-generator';
import { makeSyncLink } from '../lib/sync.js';

function qrSvg(text) {
  try {
    const qr = qrcode(0, 'L');
    qr.addData(text, 'Byte');
    qr.make();
    return qr.createSvgTag({ cellSize: 4, margin: 2, scalable: true });
  } catch {
    return null; // too much data for one QR code
  }
}

export default function SyncPanel({ data, onPaste, onSaveBackup, onRestoreBackup, onClose }) {
  const [link, setLink] = useState(null);
  const [copied, setCopied] = useState(false);
  const [pasted, setPasted] = useState('');
  const [error, setError] = useState(null);

  useEffect(() => {
    let alive = true;
    makeSyncLink(data).then((l) => alive && setLink(l)).catch(() => alive && setError('This browser can’t create sync links.'));
    return () => { alive = false; };
  }, [data]);

  const svg = link ? qrSvg(link) : null;
  const canShare = typeof navigator.share === 'function';

  const share = async () => {
    try { await navigator.share({ title: 'Museum Hero sync', url: link }); } catch { /* cancelled */ }
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt('Copy this link:', link);
    }
  };

  return (
    <section className="sheet sync" aria-label="Sync devices">
      <button className="sheet-close" onClick={onClose} aria-label="Close">×</button>
      <h2>Sync devices</h2>
      <p className="muted small">
        Your stamps and notes live only on this device. To bring them to another phone or laptop, send them a sync link.
        Nothing is uploaded anywhere. If both devices have changes, the newest change for each museum is kept.
      </p>

      <h3>Send from this device</h3>
      {error && <p className="callout warn">{error}</p>}
      {link && (
        <>
          {svg ? (
            <div className="qr" dangerouslySetInnerHTML={{ __html: svg }} aria-label="Sync QR code" role="img" />
          ) : (
            <p className="callout">Too much data for a QR code. Share or copy the link instead.</p>
          )}
          <p className="muted small">
            {svg ? 'Scan with the other device’s camera, or ' : ''}send the link by AirDrop, WhatsApp or email and open it there.
          </p>
          <div className="row">
            {canShare && <button className="btn primary" onClick={share}>Share link</button>}
            <button className="btn" onClick={copy}>{copied ? 'Copied ✓' : 'Copy link'}</button>
          </div>
        </>
      )}

      <h3>Receive on this device</h3>
      <p className="muted small">
        Using the installed app on iPhone? Links and QR scans open in your default browser, not the app, so paste the link here instead.
      </p>
      <textarea
        className="search"
        rows={2}
        placeholder="Paste a sync link"
        value={pasted}
        onChange={(e) => setPasted(e.target.value)}
      />
      <button className="btn wide" disabled={!pasted.trim()} onClick={() => onPaste(pasted)}>Import from link</button>

      <h3>Backup file</h3>
      <div className="row">
        <button className="btn small" onClick={onSaveBackup}>Save backup file</button>
        <button className="btn small" onClick={onRestoreBackup}>Restore from backup</button>
      </div>
    </section>
  );
}
