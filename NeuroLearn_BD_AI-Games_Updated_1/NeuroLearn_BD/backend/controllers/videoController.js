import { getDb, getDbError } from '../config/db.js';

const demoVideos = [
  { id: 1, title: 'What is Autism?', category: 'Autism Awareness', description: 'A simple introduction to autism for parents and teachers.', youtube_url: 'https://www.youtube.com/watch?v=JfN1P8mWv5A' },
  { id: 2, title: 'Communication Difficulties Explained', category: 'Communication', description: 'Helpful video about communication challenges in children.', youtube_url: 'https://www.youtube.com/watch?v=2x9vS2N2Pj4' },
  { id: 3, title: 'Social Interaction Basics', category: 'Social Skills', description: 'Easy guidance on supporting social interaction.', youtube_url: 'https://www.youtube.com/watch?v=3Q6M4uP6A0k' }
];

export async function getVideos(req, res) {
  try {
    const db = await getDb();
    const [rows] = await db.execute('SELECT * FROM educational_videos ORDER BY id ASC');
    res.json(rows);
  } catch (error) {
    if (getDbError()) {
      return res.json(demoVideos);
    }
    res.status(500).json({ error: error.message });
  }
}

export async function createVideo(req, res) {
  try {
    const db = await getDb();
    const { title, category, description, youtube_url } = req.body;

    const [result] = await db.execute(
      'INSERT INTO educational_videos (title, category, description, youtube_url) VALUES (?, ?, ?, ?)',
      [title, category, description, youtube_url]
    );

    res.status(201).json({ id: result.insertId, title, category, description, youtube_url });
  } catch (error) {
    if (getDbError()) {
      return res.status(201).json({ id: Date.now(), ...req.body });
    }
    res.status(500).json({ error: error.message });
  }
}
