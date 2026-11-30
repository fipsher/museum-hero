import { useCallback, useEffect, useRef, useState } from 'react';
import { loadCategoryPhotos, fileTitleOf } from '../lib/commons.js';

// Swipeable strip: the hand-picked photos first, then (if the museum has a Commons category)
// more photos loaded live as the user swipes towards the end.
export default function PhotoStrip({ photos = [], category, exclude = [], name }) {
  const [extra, setExtra] = useState([]);
  const [state, setState] = useState({ cont: null, done: !category, loading: false, error: false });
  const stripRef = useRef(null);
  const sentinelRef = useRef(null);
  const seen = useRef(new Set([...photos.map((p) => fileTitleOf(p.page)), ...exclude]));

  const loadMore = useCallback(async () => {
    if (state.done || state.loading) return;
    setState((s) => ({ ...s, loading: true, error: false }));
    try {
      let { cont } = state;
      let found = [];
      // Keep paging until we get something new to show (or the category runs out).
      for (let i = 0; i < 4 && !found.length; i++) {
        const page = await loadCategoryPhotos(category, cont, seen.current);
        page.photos.forEach((p) => seen.current.add(fileTitleOf(p.page)));
        found = page.photos;
        cont = page.cont;
        if (!cont) break;
      }
      setExtra((e) => [...e, ...found]);
      setState({ cont, done: !cont, loading: false, error: false });
    } catch {
      setState((s) => ({ ...s, loading: false, error: true }));
    }
  }, [category, state]);

  useEffect(() => {
    const el = sentinelRef.current;
    if (!el || state.done || state.error) return;
    const io = new IntersectionObserver((entries) => entries[0].isIntersecting && loadMore(), {
      root: stripRef.current,
      rootMargin: '0px 600px 0px 0px',
    });
    io.observe(el);
    return () => io.disconnect();
  }, [loadMore, state.done, state.error]);

  const all = [...photos, ...extra];
  if (!all.length && state.done) return null;

  return (
    <div className="photos" ref={stripRef} role="group" aria-label={`Photos of ${name}`}>
      {all.map((p, i) => (
        <figure key={p.src} className={`photo ${i >= photos.length ? 'extra' : ''}`}>
          <img
            src={p.src}
            width={p.width}
            height={p.height}
            alt={`${name}, photo ${i + 1}`}
            loading={i === 0 ? 'eager' : 'lazy'}
            decoding="async"
            crossOrigin="anonymous"
          />
          <figcaption>
            <a href={p.page} target="_blank" rel="noopener noreferrer">
              © {p.author} · {p.license}
            </a>
          </figcaption>
        </figure>
      ))}
      {!state.done && (
        <div ref={sentinelRef} className="photo more" aria-live="polite">
          {state.error ? (
            <button className="btn small" onClick={loadMore}>Couldn’t load photos · Retry</button>
          ) : (
            <span className="spinner" aria-label="Loading more photos" />
          )}
        </div>
      )}
    </div>
  );
}
