import { getDb, getDbError } from '../config/db.js';

const demoChildren = [
  { id: 1, name: 'Ayan', age: 7, parent_id: 2, learning_level: 'Beginner' },
  { id: 2, name: 'Maya', age: 6, parent_id: 2, learning_level: 'Intermediate' }
];

export async function getChildren(req, res) {
  try {
    const db = await getDb();
    const [rows] = await db.execute('SELECT * FROM children ORDER BY id ASC');
    res.json(rows);
  } catch (error) {
    if (getDbError()) {
      return res.json(demoChildren);
    }
    res.status(500).json({ error: error.message });
  }
}

export async function createChild(req, res) {
  try {
    const db = await getDb();
    const { name, age, parent_id, learning_level = 'Beginner' } = req.body;

    const [result] = await db.execute(
      'INSERT INTO children (name, age, parent_id, learning_level) VALUES (?, ?, ?, ?)',
      [name, age, parent_id, learning_level]
    );

    res.status(201).json({ id: result.insertId, name, age, parent_id, learning_level });
  } catch (error) {
    if (getDbError()) {
      return res.status(201).json({ id: Date.now(), ...req.body, learning_level: req.body.learning_level || 'Beginner' });
    }
    res.status(500).json({ error: error.message });
  }
}
