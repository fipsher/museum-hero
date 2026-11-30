export default function InstallSheet({ ios, onClose, onOpenSync }) {
  return (
    <section className="sheet" aria-label="Install the app">
      <button className="sheet-close" onClick={onClose} aria-label="Close">×</button>
      <h2>Install Museum Hero</h2>
      <p className="muted small">Opens like an app, works offline, and keeps your stamps safer.</p>
      {ios ? (
        <ol className="steps">
          <li>Tap the <strong>Share</strong> button <span aria-hidden>(□↑)</span> in Safari’s toolbar.</li>
          <li>Choose <strong>Add to Home Screen</strong>, then <strong>Add</strong>.</li>
          <li>
            Already have stamps here? The installed app starts empty on iPhone. Copy your sync link first, then paste it in the
            app under ⋯ → Sync devices.
          </li>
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
