import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import SectionTitle from '../components/SectionTitle';
import ProgressBar from '../components/ProgressBar';
import StickerBadge from '../components/StickerBadge';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function StickerRevealPage() {
  const { sessionId } = useParams();
  const { token } = useAuth();
  const [earnedStickers, setEarnedStickers] = useState([]);
  const [childId, setChildId] = useState('');
  const [overview, setOverview] = useState(null);

  useEffect(() => {
    const storedStickers = sessionStorage.getItem(`neurolearn-stickers-${sessionId}`);
    if (storedStickers) setEarnedStickers(JSON.parse(storedStickers));

    const storedSession = sessionStorage.getItem(`neurolearn-session-${sessionId}`);
    if (storedSession) {
      const parsed = JSON.parse(storedSession);
      const id = parsed?.session?.childId;
      if (id) setChildId(String(id));
    }
  }, [sessionId]);

  useEffect(() => {
    if (!childId) return;
    api.getStickers(childId, token).then(setOverview).catch(() => setOverview(null));
  }, [childId, token]);

  const gotSticker = earnedStickers.length > 0;
  const progressPercent = overview
    ? Math.round(((overview.starPerSticker - overview.starsUntilNextSticker) / overview.starPerSticker) * 100)
    : 0;

  return (
    <div className="page-stack animate-in">
      <section className="surface surface-pad sticker-reveal-banner">
        <SectionTitle
          eyebrow="Sticker reward"
          title={gotSticker ? 'New sticker unlocked!' : 'Almost there!'}
          description={
            gotSticker
              ? 'Every 10 stars earns a brand new sticker for the collection.'
              : 'Keep answering questions to earn stars and unlock your next sticker.'
          }
        />

        {gotSticker ? (
          <div className="sticker-reveal-grid">
            {earnedStickers.map((sticker, index) => (
              <StickerBadge
                key={`${sticker.code}-${index}`}
                sticker={sticker}
                size={132}
                caption={sticker.title}
                sublabel="New!"
              />
            ))}
          </div>
        ) : (
          <div className="content-card card-pad" style={{ marginTop: '1rem' }}>
            <p className="helper">
              {overview
                ? `${overview.starsUntilNextSticker} more star${overview.starsUntilNextSticker === 1 ? '' : 's'} until the next sticker.`
                : 'Keep practicing to earn more stars.'}
            </p>
            <ProgressBar value={progressPercent} />
          </div>
        )}
      </section>

      <section className="surface surface-pad">
        <SectionTitle
          eyebrow="Keep going"
          title="Where to next?"
          description="Check the sticker album, visit the premium shop, or start another session."
        />
        <div className="hero-actions" style={{ marginTop: '0.5rem' }}>
          {childId && <Link to={`/child/${childId}/stickers`} className="btn btn-primary">My Sticker Album</Link>}
          {childId && <Link to={`/child/${childId}/stickers/shop`} className="btn btn-secondary">Sticker Shop</Link>}
          <Link to="/learn" className="btn btn-neutral">Practice Again</Link>
          <Link to="/parent" className="btn btn-neutral">Parent Dashboard</Link>
        </div>
      </section>
    </div>
  );
}