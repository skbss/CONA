import type { RowDataPacket, ResultSetHeader } from 'mysql2';
import { pool } from '../lib/db';

export interface IngredientRow {
  id: string;
  name: string;
  category: string;
  common_forms: string;
  thumbnail_url: string | null;
  source: string;
  external_id: string | null;
}

export interface NutritionalDataRow {
  ingredient_id: string;
  form: string;
  calories_per_100g: number;
  protein_g: number;
  carbs_g: number;
  fats_g: number;
  fiber_g: number;
  sugar_g: number;
  micros: string;
  glycemic_index: number | null;
  bioavailability: number;
  anti_nutrients: string;
  cooking_impacts: string;
}

export async function searchIngredients(query: string, limit: number): Promise<IngredientRow[]> {
  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT id, name, category, common_forms, thumbnail_url
     FROM ingredients
     WHERE MATCH(name) AGAINST(? IN BOOLEAN MODE)
     LIMIT ?`,
    [`${query}*`, limit],
  );
  return rows as IngredientRow[];
}

export async function findIngredientById(id: string): Promise<IngredientRow | null> {
  const [rows] = await pool.query<RowDataPacket[]>(
    'SELECT id, name, category, common_forms, thumbnail_url, source, external_id FROM ingredients WHERE id = ?',
    [id],
  );
  return (rows[0] as IngredientRow) ?? null;
}

export async function getNutritionalData(
  ingredientId: string,
  form: string,
): Promise<NutritionalDataRow | null> {
  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT ingredient_id, form, calories_per_100g, protein_g, carbs_g, fats_g,
            fiber_g, sugar_g, micros, glycemic_index, bioavailability, anti_nutrients, cooking_impacts
     FROM nutritional_data
     WHERE ingredient_id = ? AND form = ?`,
    [ingredientId, form],
  );
  return (rows[0] as NutritionalDataRow) ?? null;
}

export async function upsertIngredient(
  id: string,
  name: string,
  category: string,
  source: string,
  externalId: string | null,
  thumbnailUrl: string | null,
): Promise<void> {
  await pool.query<ResultSetHeader>(
    `INSERT INTO ingredients (id, name, category, source, external_id, thumbnail_url)
     VALUES (?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE name = VALUES(name), thumbnail_url = VALUES(thumbnail_url)`,
    [id, name, category, source, externalId, thumbnailUrl],
  );
}

export async function getPantryItems(userId: number) {
  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT p.id, p.ingredient_id, i.name, p.quantity, p.unit, p.form, p.running_low, p.added_at
     FROM pantry_items p
     JOIN ingredients i ON i.id = p.ingredient_id
     WHERE p.user_id = ?
     ORDER BY p.added_at DESC`,
    [userId],
  );
  return rows;
}

export async function upsertPantryItem(
  userId: number,
  ingredientId: string,
  quantity: number,
  unit: string,
  form: string,
  runningLow: boolean,
): Promise<void> {
  await pool.query(
    `INSERT INTO pantry_items (user_id, ingredient_id, quantity, unit, form, running_low)
     VALUES (?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE quantity = VALUES(quantity), unit = VALUES(unit),
       form = VALUES(form), running_low = VALUES(running_low)`,
    [userId, ingredientId, quantity, unit, form, runningLow ? 1 : 0],
  );
}

export async function removePantryItem(userId: number, ingredientId: string): Promise<void> {
  await pool.query(
    'DELETE FROM pantry_items WHERE user_id = ? AND ingredient_id = ?',
    [userId, ingredientId],
  );
}
