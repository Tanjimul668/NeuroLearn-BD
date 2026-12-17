import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Card from '../components/Card';

function HomePage() {
  const [scores] = useState([2, 3, 2, 2, 3]);
  const [result, setResult] = useState(null);
  const [areas, setAreas] = useState([]);

  const handleScreening = async () => {
    const response = await fetch('http://localhost:5000/api/screening', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ child_id: 1, scores })
    });
    const data = await response.json();
    setResult(data);
  };

  useEffect(() => {
    fetch('http://localhost:5000/api/learning-areas')
      .then((res) => res.json())
      .then((data) => setAreas(data));
  }, []);

  return (
    <div className="container">
      <Navbar />
      <section className="hero">
        <div>
          <h1>Learning That Feels Fun, Safe, and Inclusive</h1>
          <p style={{ margin: '1rem 0' }}>
            A modern learning platform for Bangladeshi children with playful activities, early screening support, and parent-friendly guidance.
          </p>
          <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
            <button className="btn btn-primary" onClick={handleScreening}>Try Early Screening</button>
            <Link className="btn btn-secondary" to="/parent-center">Explore Parent Center</Link>
          </div>
        </div>
        <Card title="Early Screening Preview">
          <p style={{ marginBottom: '0.8rem' }}>Simple risk estimate for learning support planning.</p>
          <div className="grid">
            {['Communication', 'Social', 'Attention', 'Sensory', 'Routine'].map((label, index) => (
              <div key={label} style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>{label}</span>
                <strong>{scores[index]}</strong>
              </div>
            ))}
          </div>
        </Card>
      </section>

      {result && (
        <section className="card section">
          <h3>Screening Result</h3>
          <p><strong>Risk:</strong> {result.risk}</p>
          <p><strong>Recommendation:</strong> {result.recommendation}</p>
          <p style={{ marginTop: '0.7rem', color: '#b45309' }}>{result.message}</p>
        </section>
      )}

      <section className="section">
        <h2>Featured Learning Areas</h2>
        <div className="grid grid-3" style={{ marginTop: '1rem' }}>
          {areas.map((item) => (
            <Card key={item.id} title={item.title}>
              <p>{item.description}</p>
              <p style={{ marginTop: '0.6rem', color: '#2563eb' }}>{item.category}</p>
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
}

export default HomePage;
