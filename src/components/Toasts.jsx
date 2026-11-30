import { useRegisterSW } from 'virtual:pwa-register/react';

// "New version" prompt and a one-time "ready to work offline" note from the service worker.
export function UpdateToast() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    offlineReady: [offlineReady, setOfflineReady],
    updateServiceWorker,
  } = useRegisterSW();

  if (needRefresh) {
    return (
      <div className="toast" role="status">
        <span>A new version is available.</span>
        <button className="btn small primary" onClick={() => updateServiceWorker(true)}>Refresh</button>
        <button className="btn small" onClick={() => setNeedRefresh(false)}>Later</button>
      </div>
    );
  }
  if (offlineReady) {
    return (
      <div className="toast" role="status">
        <span>Ready to work offline.</span>
        <button className="btn small" onClick={() => setOfflineReady(false)}>OK</button>
      </div>
    );
  }
  return null;
}

export function InstallBanner({ ios, onInstall, onDismiss }) {
  return (
    <div className="toast install" role="status">
      <span><strong>Install Museum Hero</strong><br /><small>Works offline and keeps your stamps safe{ios ? ' on iPhone' : ''}.</small></span>
      <button className="btn small primary" onClick={onInstall}>Install</button>
      <button className="btn small" onClick={onDismiss} aria-label="Not now">✕</button>
    </div>
  );
}

export function WelcomeCard({ onPaste, onDismiss }) {
  return (
    <div className="toast welcome" role="dialog" aria-label="Welcome">
      <span>
        <strong>Already collected stamps in your browser?</strong><br />
        <small>In that browser, open this site → ⋯ → Sync devices → Copy link, then paste it here.</small>
      </span>
      <button className="btn small primary" onClick={onPaste}>Paste link</button>
      <button className="btn small" onClick={onDismiss}>Start fresh</button>
    </div>
  );
}
