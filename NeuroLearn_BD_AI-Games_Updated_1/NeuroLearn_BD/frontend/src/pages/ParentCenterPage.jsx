import { useEffect, useState } from 'react';
import Navbar from '../components/Navbar';
import Card from '../components/Card';

function ParentCenterPage() {
  const [videos, setVideos] = useState([]);

  useEffect(() => {
    fetch('http://localhost:5000/api/videos')
      .then((res) => res.json())
      .then((data) => setVideos(data));
  }, []);

  return (
    <div className="container section">
      <Navbar />
      <h2 style={{ marginTop: '1rem' }}>Parent Learning Center</h2>
      <div className="grid grid-2" style={{ marginTop: '1rem' }}>
        {videos.map((video) => (
          <Card key={video.id} title={video.title}>
            <p>{video.description}</p>
            <p style={{ marginTop: '0.5rem', color: '#2563eb' }}>{video.category}</p>
          </Card>
        ))}
      </div>
    </div>
  );
}

export default ParentCenterPage;
