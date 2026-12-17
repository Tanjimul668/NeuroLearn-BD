import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import SectionTitle from '../components/SectionTitle';
import StickerBadge from '../components/StickerBadge';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function StickerShopPage() {
  const { id: childId } = useParams();
  const { token } = useAuth();
  const [overview, setOverview] = useState(null);
  const [child, setChild] = useState(null);
  const [message, setMessage] = useState('');
  const [busyCode, setBusyCode] = useState('');

  const load = () => {
    api.getStickers(childId, token).then(setOverview).catch(() => setOverview(null));
  };

  useEffect(() => {
    load();
    api.getChild(childId, token).then((res) => setChild(res.child)).catch(() => setChild(null));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [childId, token]);

  const handleBuy = async (item) => {
    setMessage('');
    setBusyCode(item.code);
    try {
      const updated = await api.buySticker(childId, item.code, token);
      setOverview(updated);
      setMessage(`"${item.title}" added to the collection!`);
    } catch (error) {
      setMessage(error.message);
    } finally {
      setBusyCode('');
    }
  };

  if (!overview) {
    return <div className="surface surface-pad">Loading sticker shop...</div>;
  }

  return (
    <div className="page-stack animate-in">
      <section className="surface surface-pad">
        <SectionTitle
          eyebrow="Premium sticker shop"
          title={child ? `${child.name}'s coin shop` : 'Premium sticker shop'}
          description="Spend coins earned from learning sessions on rare premium stickers."
          action={<Link to={`/child/${childId}/stickers`} className="btn btn-secondary">Sticker Album</Link>}
        />
        <div className="section-grid four">
          <div className="stat-card"><span className="muted">Coins Available</span><strong>{overview.totalCoins}</strong></div>
        </div>
        {message && <div className="quiz-feedback" style={{ marginTop: '1rem' }}>{message}</div>}
      </section>

      <section className="surface surface-pad">
        <SectionTitle eyebrow="Shop" title="Premium stickers" description="Prices start at 500 coins for the rarest designs." />
        <div className="sticker-shop-grid">
          {overview.premiumStickers.map((item) => (
            <div key={item.code} className="content-card card-pad sticker-shop-item">
              <StickerBadge sticker={item} size={96} caption={item.title} />
              <span className="tag" style={{ marginTop: '0.6rem' }}>{item.cost} coins</span>
              <button
                type="button"
                className="btn btn-primary"
                style={{ marginTop: '0.7rem', width: '100%' }}
                disabled={item.owned || !item.affordable || busyCode === item.code}
                onClick={() => handleBuy(item)}
              >
                {item.owned ? 'Owned' : busyCode === item.code ? 'Buying...' : item.affordable ? 'Buy' : 'Not enough coins'}
              </button>
            </div>
          ))}
        </div>
      </section>

      {overview.purchaseHistory.length > 0 && (
        <section className="surface surface-pad">
          <SectionTitle eyebrow="History" title="Past purchases" description="Every premium sticker bought with coins." />
          <div className="list-grid">
            {overview.purchaseHistory.map((entry) => (
              <p key={entry.id} className="helper" style={{ margin: 0 }}>
                {new Date(entry.redeemedAt).toLocaleDateString()} — {entry.itemTitle} ({entry.costCoins} coins)
              </p>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}