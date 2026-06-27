import { z } from 'zod';

const UNITS = ['g', 'oz', 'cup', 'tbsp', 'tsp', 'ml', 'piece', 'serving'] as const;
const FORMS = ['raw', 'cooked', 'frozen', 'canned', 'dried'] as const;
const COOKING_METHODS = [
  'raw', 'boiled', 'steamed', 'roasted', 'fried', 'sauteed', 'grilled', 'baked', 'microwaved',
] as const;

export const IngredientInputSchema = z.object({
  ingredientId: z.string().min(1).max(64),
  quantity:     z.number().positive().max(10_000),
  unit:         z.enum(UNITS),
  form:         z.enum(FORMS),
});

export const NutritionAnalysisSchema = z.object({
  ingredients:   z.array(IngredientInputSchema).min(1).max(30),
  cookingMethod: z.enum(COOKING_METHODS).optional(),
});

export const IngredientSearchSchema = z.object({
  q:     z.string().min(1).max(128).trim(),
  limit: z.coerce.number().min(1).max(20).default(10),
});

export const PantryItemSchema = z.object({
  ingredientId: z.string().min(1).max(64),
  quantity:     z.number().positive().max(10_000),
  unit:         z.enum(UNITS),
  form:         z.enum(FORMS),
  runningLow:   z.boolean().default(false),
});
