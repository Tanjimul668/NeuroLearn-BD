export default function StatCard({ label, value, hint, accent = 'var(--primary)' }) {
  return (
    <div className="stat-card" style={{ borderTop: `5px solid ${accent}` }}>
      <span className="muted">{label}</span>
      <strong>{value}</strong>
      {hint && <span className="helper">{hint}</span>}
    </div>
  );
}