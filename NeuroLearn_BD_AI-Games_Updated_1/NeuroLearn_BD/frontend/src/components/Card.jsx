function Card({ title, children }) {
  return (
    <div className="card">
      {title && <h3 style={{ marginBottom: '0.7rem' }}>{title}</h3>}
      {children}
    </div>
  );
}

export default Card;
