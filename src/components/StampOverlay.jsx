import { useEffect } from 'react';
import Stamp from './Stamp.jsx';

// Full-screen "thunk!" moment when a stamp is collected. Tap anywhere to skip.
export default function StampOverlay({ museum, date, color, onDone }) {
  useEffect(() => {
    try { navigator.vibrate?.([12, 40, 30]); } catch { /* not supported */ }
    const t = setTimeout(onDone, 1900);
    return () => clearTimeout(t);
  }, [onDone]);

  return (
    <div className="stamp-overlay" onClick={onDone} role="status" aria-live="polite">
      <div className="stamp-drop" style={{ '--c': color }}>
        <div className="ink-burst" />
        <Stamp museum={museum} date={date} color={color} size={220} />
      </div>
      <p className="stamp-caption">Stamp collected!</p>
    </div>
  );
}
