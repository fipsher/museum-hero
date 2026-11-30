// Swipeable strip of Wikimedia Commons photos with photographer credit.
export default function PhotoStrip({ photos, name }) {
  if (!photos?.length) return null;
  return (
    <div className="photos" role="group" aria-label={`Photos of ${name}`}>
      {photos.map((p, i) => (
        <figure key={p.src} className="photo">
          <img
            src={p.src}
            width={p.width}
            height={p.height}
            alt={`${name}, photo ${i + 1}`}
            loading={i === 0 ? 'eager' : 'lazy'}
            decoding="async"
          />
          <figcaption>
            <a href={p.page} target="_blank" rel="noopener noreferrer">
              © {p.author} · {p.license}
            </a>
          </figcaption>
        </figure>
      ))}
    </div>
  );
}
