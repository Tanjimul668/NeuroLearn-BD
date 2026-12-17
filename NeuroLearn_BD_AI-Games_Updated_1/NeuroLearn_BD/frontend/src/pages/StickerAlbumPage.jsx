import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import SectionTitle from '../components/SectionTitle';
import ProgressBar from '../components/ProgressBar';
import StickerBadge from '../components/StickerBadge';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function StickerAlbumPage() {
  const { id: childId } = useParams();
  const { token } = useAuth();
  const [overview, setOverview] = useState(null);
  const [child, setChild] = useState(null);

  useEffect(() => {
    api.getStickers(childId, token).then(setOverview).catch(() => setOverview(null));
    api.getChild(childId, token).then((res) => setChild(res.child)).catch(() => setChild(null));
  }, [childId, token]);

  if (!overview) {
    return <div className="surface surface-pad">Loading sticker album...</div>;
  }

  const progressPercent = Math.round(
    ((overview.starPerSticker - overview.starsUntilNextSticker) / overview.starPerSticker) * 100
  );

  return (
    <div className="page-stack animate-in">
      <section className="surface surface-pad">
        <SectionTitle
          eyebrow="Sticker album"
          title={child ? `${child.name}'s stickers` : 'Sticker album'}
          description="A new sticker unlocks automatically every 10 stars earned in learning sessions."
          action={<Link to={`/child/${childId}/stickers/shop`} className="btn btn-secondary">Premium Shop</Link>}
        />

        <div className="section-grid four">
          <div className="stat-card"><span className="muted">Total Stars</span><strong>{overview.totalStars}</strong></div>
          <div className="stat-card"><span className="muted">Stickers Earned</span><strong>{overview.totalStickersEarned}</strong></div>
          <div className="stat-card"><span className="muted">Still Locked</span><strong>{overview.lockedFreeStickerCount}</strong></div>
          <div className="stat-card"><span className="muted">Coins</span><strong>{overview.totalCoins}</strong></div>
        </div>

        <div className="content-card card-pad" style={{ marginTop: '1rem' }}>
          <div className="label-row">
            <strong>Next sticker</strong>
            <span className="tag">{overview.starsUntilNextSticker} stars to go</span>
          </div>
          <ProgressBar value={progressPercent} />
        </div>
      </section>

      <section className="surface surface-pad">
        <SectionTitle eyebrow="Collection" title="All stickers" description="Three sticker types: Learning, Achievement, and AI Special." />
        <div className="pill-row" style={{marginBottom:'1rem'}}><span className="pill">📚 Learning</span><span className="pill">🏆 Achievement</span><span className="pill">🤖 AI Special</span></div>
        <div className="sticker-grid">
          {overview.earnedFreeStickers.concat(
            overview.lockedFreeStickerCount > 0
              ? Array.from({ length: overview.lockedFreeStickerCount }).map((_, i) => ({ locked: true, key: `locked-${i}` }))
              : []
          ).map((sticker, index) =>
            sticker.locked ? (
              <StickerBadge key={sticker.key || index} locked size={92} caption="???" />
            ) : (
              <StickerBadge
                key={sticker.code}
                sticker={sticker}
                size={92}
                caption={sticker.title}
                sublabel={sticker.count > 1 ? `x${sticker.count}` : undefined}
              />
            )
          )}
        </div>
        {!overview.earnedFreeStickers.length && (
          <div className="empty-state" style={{ marginTop: '1rem' }}>
            No stickers yet — finish a learning session to earn your first one!
          </div>
        )}
      </section>
    </div>
  );
}