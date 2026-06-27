import type { RowDataPacket, ResultSetHeader } from 'mysql2';
import { pool } from '../lib/db';

export interface UserRow {
  id: number;
  google_sub: string;
  email: string;
  name: string;
  picture: string | null;
  role: string;
  created_at: Date;
}

export interface HealthProfileRow {
  id: number;
  user_id: number;
  dietary_style: string;
  health_goals: string;
  allergies: string;
  disliked_ingredients: string;
  region: string;
  is_complete: number;
}

export async function findUserByGoogleSub(sub: string): Promise<UserRow | null> {
  const [rows] = await pool.query<RowDataPacket[]>(
    'SELECT id, google_sub, email, name, picture, role, created_at FROM users WHERE google_sub = ?',
    [sub],
  );
  return (rows[0] as UserRow) ?? null;
}

export async function findUserById(id: number): Promise<UserRow | null> {
  const [rows] = await pool.query<RowDataPacket[]>(
    'SELECT id, google_sub, email, name, picture, role, created_at FROM users WHERE id = ?',
    [id],
  );
  return (rows[0] as UserRow) ?? null;
}

export async function createUser(
  googleSub: string,
  email: string,
  name: string,
  picture: string | null,
): Promise<number> {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [result] = await conn.query<ResultSetHeader>(
      'INSERT INTO users (google_sub, email, name, picture) VALUES (?, ?, ?, ?)',
      [googleSub, email, name, picture],
    );
    const userId = result.insertId;
    await conn.query(
      'INSERT INTO health_profiles (user_id) VALUES (?)',
      [userId],
    );
    await conn.commit();
    return userId;
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

export async function getHealthProfile(userId: number): Promise<HealthProfileRow | null> {
  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT id, user_id, dietary_style, health_goals, allergies,
            disliked_ingredients, region, is_complete
     FROM health_profiles WHERE user_id = ?`,
    [userId],
  );
  return (rows[0] as HealthProfileRow) ?? null;
}

export async function upsertHealthProfile(
  userId: number,
  fields: Partial<{
    dietaryStyle: string;
    healthGoals: string[];
    allergies: string[];
    dislikedIngredients: string[];
    region: string;
    isComplete: boolean;
  }>,
): Promise<void> {
  const updates: string[] = [];
  const values: unknown[] = [];

  if (fields.dietaryStyle !== undefined) {
    updates.push('dietary_style = ?');
    values.push(fields.dietaryStyle);
  }
  if (fields.healthGoals !== undefined) {
    updates.push('health_goals = ?');
    values.push(JSON.stringify(fields.healthGoals));
  }
  if (fields.allergies !== undefined) {
    updates.push('allergies = ?');
    values.push(JSON.stringify(fields.allergies));
  }
  if (fields.dislikedIngredients !== undefined) {
    updates.push('disliked_ingredients = ?');
    values.push(JSON.stringify(fields.dislikedIngredients));
  }
  if (fields.region !== undefined) {
    updates.push('region = ?');
    values.push(fields.region);
  }
  if (fields.isComplete !== undefined) {
    updates.push('is_complete = ?');
    values.push(fields.isComplete ? 1 : 0);
  }

  if (updates.length === 0) return;

  values.push(userId);
  await pool.query(
    `UPDATE health_profiles SET ${updates.join(', ')} WHERE user_id = ?`,
    values,
  );
}
