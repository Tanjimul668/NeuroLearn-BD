import { useEffect, useState } from 'react';
import Navbar from '../components/Navbar';
import Card from '../components/Card';

function DashboardPage() {
  const [dashboard, setDashboard] = useState(null);

  useEffect(() => {
    fetch('http://localhost:5000/api/dashboard')
      .then((res) => res.json())
      .then((data) => setDashboard(data));
  }, []);

  return (
    <div className="container section">
      <Navbar />
      <h2 style={{ marginTop: '1rem' }}>Dashboard</h2>
      {!dashboard ? (
        <p style={{ marginTop: '1rem' }}>Loading dashboard data...</p>
      ) : (
        <div className="grid grid-3" style={{ marginTop: '1rem' }}>
          <Card title="Child Focus">
            <p><strong>{dashboard.childName}</strong></p>
            <p>{dashboard.weeklyGoal}</p>
          </Card>
          <Card title="Progress">
            <p>Stories: {dashboard.progress?.stories}%</p>
            <p>Rhymes: {dashboard.progress?.rhymes}%</p>
            <p>Games: {dashboard.progress?.games}%</p>
          </Card>
          <Card title="Suggested Activities">
            {dashboard.activities?.map((activity) => <p key={activity}>{activity}</p>)}
            <p style={{ marginTop: '0.6rem', color: '#7c3aed' }}>{dashboard.recommendations?.[0]}</p>
          </Card>
        </div>
      )}
    </div>
  );
}

export default DashboardPage;
