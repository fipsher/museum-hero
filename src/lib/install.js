import { useEffect, useState } from 'react';

const VISITS = 'museumHero.visits';
const DISMISSED = 'museumHero.installDismissed';
const get = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const set = (k, v) => { try { localStorage.setItem(k, v); } catch { /* ignore */ } };

export const isStandalone = () =>
  window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone === true;

export const isIOS = () =>
  /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

/** Which browser this is on iPhone/iPad (all use WebKit, but menus differ). */
export function iosBrowser() {
  const ua = navigator.userAgent;
  if (/CriOS/.test(ua)) return 'chrome';
  if (/FxiOS/.test(ua)) return 'firefox';
  if (/EdgiOS/.test(ua)) return 'edge';
  if (/OPiOS|OPT\//.test(ua)) return 'opera';
  if (/Safari/.test(ua) && !/(GSA|YaBrowser|DuckDuckGo|Brave)/.test(ua)) return 'safari';
  return 'other';
}

let visitCounted = false;

/** Install state: Chrome/Android/desktop get a real prompt; iOS gets instructions. */
export function useInstall() {
  const [deferred, setDeferred] = useState(null);
  const [installed, setInstalled] = useState(isStandalone);
  const [dismissed, setDismissed] = useState(() => get(DISMISSED) === '1');
  const [visits] = useState(() => {
    const n = Number(get(VISITS) || 0) + (visitCounted ? 0 : 1);
    if (!visitCounted) { set(VISITS, String(n)); visitCounted = true; }
    return n;
  });

  useEffect(() => {
    const onPrompt = (e) => { e.preventDefault(); setDeferred(e); };
    const onInstalled = () => { setInstalled(true); setDeferred(null); };
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  const ios = isIOS();
  return {
    installed,
    canPrompt: !!deferred,
    ios,
    showBanner: !installed && !dismissed && visits >= 2 && (!!deferred || ios),
    dismiss: () => { set(DISMISSED, '1'); setDismissed(true); },
    /** Returns true if the native prompt was shown; false means show manual instructions. */
    prompt: async () => {
      if (!deferred) return false;
      deferred.prompt();
      await deferred.userChoice.catch(() => null);
      setDeferred(null);
      return true;
    },
  };
}
