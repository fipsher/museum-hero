import { useEffect, useState } from 'react';
import { makeProgressLink, loadDisplayName, saveDisplayName } from '../lib/compare.js';
import { qrSvg } from '../lib/qr.js';

// "Compare with a friend": share your own progress, or paste a friend's link.
export default function FriendsPanel({ data, stampCount, onPaste, onClose }) {
  const [name, setName] = useState(loadDisplayName);
  const [link, setLink] = useState(null);
  const [copied, setCopied] = useState(false);
  const [pasted, setPasted] = useState('');

  useEffect(() => {
    if (!name.trim()) { setLink(null); return; }
    let alive = true;
    const t = setTimeout(() => {
      saveDisplayName(name.trim());
      makeProgressLink(data, name).then((l) => alive && setLink(l)).catch(() => alive && setLink(null));
    }, 300);
    return () => { alive = false; clearTimeout(t); };
  }, [data, name]);

  const svg = link ? qrSvg(link) : null;
  const share = async () => {
    try { await navigator.share({ title: `${name}'s Museum Hero progress`, url: link }); } catch { /* cancelled */ }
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
    <section className="sheet friends" aria-label="Compare with a friend">
      <button className="sheet-close" onClick={onClose} aria-label="Close">×</button>
      <h2>Compare with a friend</h2>

      <h3>Share my progress</h3>
      <label className="field">
        <span className="muted small">Your name (shown to your friend)</span>
        <input className="search" value={name} maxLength={40} placeholder="Your name" onChange={(e) => setName(e.target.value)} />
      </label>
      {link ? (
        <>
          {svg && <div className="qr" dangerouslySetInnerHTML={{ __html: svg }} aria-label="Progress QR code" role="img" />}
          <p className="muted small center">{stampCount} of 49 stamps · made {new Date().toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })}</p>
          <div className="row">
            {typeof navigator.share === 'function' && <button className="btn primary" onClick={share}>Share link</button>}
            <button className="btn" onClick={copy}>{copied ? 'Copied ✓' : 'Copy link'}</button>
          </div>
        </>
      ) : (
        <p className="muted small">Enter your name to create your link.</p>
      )}
      <p className="callout small">Shares which museums you’ve stamped, when, and your star ratings. Notes stay private.</p>

      <h3>Open a friend’s progress</h3>
      <p className="muted small">Opening their link shows the comparison. Nothing of theirs is saved here.</p>
      <textarea className="search" rows={2} placeholder="Paste your friend’s link" value={pasted} onChange={(e) => setPasted(e.target.value)} />
      <button className="btn wide" disabled={!pasted.trim()} onClick={() => onPaste(pasted)}>Compare</button>
    </section>
  );
}
