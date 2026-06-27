import mysql from 'mysql2/promise';
import { log } from './logger';

export const pool = mysql.createPool({
  host:               process.env['MYSQL_HOST'],
  user:               process.env['MYSQL_USER'],
  password:           process.env['MYSQL_PASSWORD'],
  database:           process.env['MYSQL_DATABASE'],
  port:               Number(process.env['MYSQL_PORT'] ?? 3306),
  connectionLimit:    5,
  connectTimeout:     10_000,
  waitForConnections: true,
  queueLimit:         0,
  timezone:           '+00:00',
  ssl:
    process.env['MYSQL_SSL'] === 'true'
      ? { rejectUnauthorized: true }
      : undefined,
});

export async function checkDb(): Promise<void> {
  const conn = await pool.getConnection();
  await conn.ping();
  conn.release();
  log.info('Database connection verified');
}
