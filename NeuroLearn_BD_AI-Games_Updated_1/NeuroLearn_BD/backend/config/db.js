import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

const pool = mysql.createPool({
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD ?? '',
  database: process.env.DB_NAME || 'neurolearn_bd',
  waitForConnections: true,
  connectionLimit: 10,
  namedPlaceholders: true,
  dateStrings: true,
  charset: 'utf8mb4'
});

export async function query(sql, params = []) {
  // Replace undefined with null so mysql2 does not reject the bind parameters
  const safeParams = Array.isArray(params) ? params.map((p) => (p === undefined ? null : p)) : params;
  const [rows] = await pool.execute(sql, safeParams);
  return rows;
}

export async function getDb() {
  return pool.getConnection();
}

export function getDbError() {
  return null;
}

export async function testConnection() {
  const connection = await pool.getConnection();
  connection.release();
  return true;
}

export default pool;
