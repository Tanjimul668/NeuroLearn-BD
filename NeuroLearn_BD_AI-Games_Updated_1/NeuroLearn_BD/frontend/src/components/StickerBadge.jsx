export default function StickerBadge({ sticker, locked = false, size = 96, caption, sublabel }) {
  const gradient = sticker?.gradient || ['#e2e8f0', '#94a3b8'];

  return (
    <div className="sticker-badge-wrap">
      <div
        className={`sticker-badge ${locked ? 'sticker-badge-locked' : ''}`}
        style={{
          width: size,
          height: size,
          background: locked ? undefined : `linear-gradient(150deg, ${gradient[0]}, ${gradient[1]})`
        }}
      >
        <span className="sticker-badge-emoji" style={{ fontSize: size * 0.46 }}>
          {locked ? '🔒' : sticker?.emoji || '⭐'}
        </span>
      </div>
      {caption && <strong className="sticker-badge-caption">{caption}</strong>}
      {sublabel && <span className="sticker-badge-sublabel">{sublabel}</span>}
    </div>
  );
}