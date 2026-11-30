import { useEffect, useRef, useState } from 'react';

// Personal note + 1–5 star rating for one museum. Saves automatically (debounced) and on blur.
export default function NotesEditor({ note, onSave }) {
  const [text, setText] = useState(note?.text ?? '');
  const [rating, setRating] = useState(note?.rating ?? 0);
  const [saved, setSaved] = useState(false);
  const timer = useRef(null);
  const latest = useRef({ text, rating });

  const commit = (next) => {
    clearTimeout(timer.current);
    const cur = latest.current;
    if ((note?.text ?? '') === cur.text && (note?.rating ?? 0) === cur.rating && !next) return;
    onSave(cur);
    setSaved(true);
    setTimeout(() => setSaved(false), 1500);
  };

  const update = (patch) => {
    latest.current = { ...latest.current, ...patch };
    if ('text' in patch) setText(patch.text);
    if ('rating' in patch) setRating(patch.rating);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => commit(), 700);
  };

  // Flush pending edits when the panel closes or switches museum.
  useEffect(() => () => {
    clearTimeout(timer.current);
    const cur = latest.current;
    if ((note?.text ?? '') !== cur.text || (note?.rating ?? 0) !== cur.rating) onSave(cur);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="notes-editor">
      <div className="notes-head">
        <strong>My notes</strong>
        <div className="stars" role="radiogroup" aria-label="My rating">
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              role="radio"
              aria-checked={rating === n}
              aria-label={`${n} star${n > 1 ? 's' : ''}`}
              className={n <= rating ? 'on' : ''}
              onClick={() => update({ rating: rating === n ? 0 : n })}
            >
              ★
            </button>
          ))}
        </div>
        <span className={`saved ${saved ? 'show' : ''}`} aria-live="polite">{saved ? 'Saved' : ''}</span>
      </div>
      <textarea
        value={text}
        placeholder="What did you like? Anything to remember for next time…"
        rows={3}
        maxLength={5000}
        onChange={(e) => update({ text: e.target.value })}
        onBlur={() => commit()}
      />
    </div>
  );
}
