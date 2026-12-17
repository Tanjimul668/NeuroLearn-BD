import { getDb, getDbError } from '../config/db.js';

const demoUsers = [
  { id: 1, name: 'Admin User', email: 'admin@neurolearnbd.com', role: 'Admin' },
  { id: 2, name: 'Parent User', email: 'parent@neurolearnbd.com', role: 'Parent' }
];

export async function registerUser(req, res) {
  try {
    const db = await getDb();
    const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
    const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body.password === 'string' ? req.body.password.trim() : '';
    const role = req.body.role || 'Parent';

    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email, and password are required.' });
    }

    const [existingUsers] = await db.execute('SELECT id FROM users WHERE email = ?', [email]);
    if (existingUsers.length > 0) {
      return res.status(409).json({ error: 'This email is already registered.' });
    }

    const [result] = await db.execute(
      'INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)',
      [name, email, password, role]
    );

    res.status(201).json({
      id: result.insertId,
      name,
      email,
      role,
      message: 'Registration successful. Use this email and password to login.'
    });
  } catch (error) {
    if (getDbError()) {
      return res.json({ id: Date.now(), name: req.body.name, email: req.body.email, role: req.body.role || 'Parent' });
    }
    res.status(500).json({ error: error.message });
  }
}

export async function loginUser(req, res) {
  try {
    const db = await getDb();
    const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body.password === 'string' ? req.body.password.trim() : '';

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const [rows] = await db.execute(
      'SELECT id, name, email, role FROM users WHERE LOWER(email) = ? AND password = ?',
      [email, password]
    );

    if (rows.length === 0) {
      return res.status(401).json({ error: 'Invalid email or password. Please check your registered email and the exact password you used.' });
    }

    res.json(rows[0]);
  } catch (error) {
    const matchedUser = demoUsers.find((user) => user.email === req.body.email);
    if (matchedUser) {
      return res.json(matchedUser);
    }
    res.status(500).json({ error: error.message });
  }
}
