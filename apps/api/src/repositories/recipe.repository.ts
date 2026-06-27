import type { RowDataPacket, ResultSetHeader } from 'mysql2';
import { pool } from '../lib/db';

export interface RecipeRow {
  id: number;
  title: string;
  description: string;
  image_url: string | null;
  prep_time_minutes: number;
  cook_time_minutes: number;
  servings: number;
  difficulty: string;
  cuisine_type: string;
  dietary_compatibility: string;
  allergen_profile: string;
  ingredients: string;
  instructions: string;
  tags: string;
  nutrition_vector: string;
  created_at: Date;
}

const ALLOWED_SORT = ['created_at', 'prep_time_minutes', 'calories'] as const;
type SortField = (typeof ALLOWED_SORT)[number];

function toSortField(input: unknown): SortField {
  if (ALLOWED_SORT.includes(input as SortField)) return input as SortField;
  return 'created_at';
}

export async function findRecipes(
  page: number,
  limit: number,
  sort: unknown,
): Promise<{ rows: RecipeRow[]; total: number }> {
  const offset = (page - 1) * limit;
  const sortField = toSortField(sort);

  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT id, title, description, image_url, prep_time_minutes, cook_time_minutes,
            servings, difficulty, cuisine_type, dietary_compatibility, allergen_profile,
            nutrition_vector, created_at
     FROM recipes ORDER BY ${sortField} DESC LIMIT ? OFFSET ?`,
    [limit, offset],
  );

  const [countRows] = await pool.query<RowDataPacket[]>('SELECT COUNT(*) AS total FROM recipes');
  const total = (countRows[0] as { total: number }).total;

  return { rows: rows as RecipeRow[], total };
}

export async function findRecipeById(id: number): Promise<RecipeRow | null> {
  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT id, title, description, image_url, prep_time_minutes, cook_time_minutes,
            servings, difficulty, cuisine_type, dietary_compatibility, allergen_profile,
            ingredients, instructions, tags, nutrition_vector, created_at
     FROM recipes WHERE id = ?`,
    [id],
  );
  return (rows[0] as RecipeRow) ?? null;
}

export async function getSavedRecipes(userId: number): Promise<RecipeRow[]> {
  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT r.*, sr.saved_at, sr.cooked_at, sr.notes
     FROM saved_recipes sr
     JOIN recipes r ON r.id = sr.recipe_id
     WHERE sr.user_id = ?
     ORDER BY sr.saved_at DESC`,
    [userId],
  );
  return rows as RecipeRow[];
}

export async function isRecipeSaved(userId: number, recipeId: number): Promise<boolean> {
  const [rows] = await pool.query<RowDataPacket[]>(
    'SELECT 1 FROM saved_recipes WHERE user_id = ? AND recipe_id = ?',
    [userId, recipeId],
  );
  return rows.length > 0;
}

export async function saveRecipe(userId: number, recipeId: number): Promise<void> {
  await pool.query<ResultSetHeader>(
    'INSERT IGNORE INTO saved_recipes (user_id, recipe_id) VALUES (?, ?)',
    [userId, recipeId],
  );
}

export async function unsaveRecipe(userId: number, recipeId: number): Promise<void> {
  await pool.query(
    'DELETE FROM saved_recipes WHERE user_id = ? AND recipe_id = ?',
    [userId, recipeId],
  );
}

export async function saveMealReflection(
  userId: number,
  recipeId: number,
  energyLevel: number | null,
  satiety: number | null,
  digestion: number | null,
  mood: number | null,
  notes: string | null,
): Promise<void> {
  await pool.query<ResultSetHeader>(
    `INSERT INTO meal_reflections
       (user_id, recipe_id, energy_level, satiety, digestion, mood, notes)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [userId, recipeId, energyLevel, satiety, digestion, mood, notes],
  );
}
