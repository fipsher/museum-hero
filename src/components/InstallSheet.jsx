import { iosBrowser } from '../lib/install.js';

// Add-to-Home-Screen steps differ per iPhone browser (Safari, Chrome, Firefox, Edge… since iOS 16.4).
const IOS_STEPS = {
  safari: [<>Tap the <strong>Share</strong> button <span aria-hidden>(□↑)</span> in the toolbar.</>],
  chrome: [<>Tap the <strong>Share</strong> button <span aria-hidden>(□↑)</span> in the address bar.</>],
  firefox: [<>Open the menu <span aria-hidden>(☰)</span>, then tap <strong>Share</strong>.</>],
  edge: [<>Open the menu <span aria-hidden>(⋯)</span>, then tap <strong>Share</strong>.</>],
  opera: [<>Open the menu, then tap <strong>Share</strong>.</>],
  other: [<>Open your browser’s <strong>Share</strong> menu.</>],
};

export default function InstallSheet({ ios, onClose, onOpenSync }) {
  const browser = ios ? iosBrowser() : null;
  return (
    <section className="sheet" aria-label="Install the app">
      <button className="sheet-close" onClick={onClose} aria-label="Close">×</button>
      <h2>Install Museum Hero</h2>
      <p className="muted small">Opens like an app, works offline, and keeps your stamps safer.</p>
      {ios ? (
        <ol className="steps">
          {IOS_STEPS[browser].map((s, i) => <li key={i}>{s}</li>)}
          <li>Choose <strong>Add to Home Screen</strong> (you may need to scroll the list), then <strong>Add</strong>.</li>
          <li>
            Already have stamps here? On iPhone the installed app starts empty, with its own storage separate from this
            browser. Copy your sync link first, then paste it in the app under ⋯ → Sync devices.
          </li>
          {browser !== 'safari' && (
            <li className="muted small">Not seeing Add to Home Screen? It needs iOS 16.4 or newer in browsers other than Safari.</li>
          )}
        </ol>
      ) : (
        <ol className="steps">
          <li>Open your browser’s menu (⋮ or ⋯).</li>
          <li>Choose <strong>Install app</strong> or <strong>Add to Home screen</strong>.</li>
        </ol>
      )}
      {ios && <button className="btn wide" onClick={onOpenSync}>Copy my sync link first</button>}
    </section>
  );
}
