import { z } from 'zod';
import { IngredientInputSchema } from './ingredient.schema';

const OPTIMIZATION_MODES = ['nutrition', 'comfort'] as const;
const ALLERGENS = [
  'gluten', 'dairy', 'nuts', 'peanuts', 'soy',
  'shellfish', 'fish', 'eggs', 'sesame',
] as const;

const ALLOWED_SORT = ['created_at', 'prep_time_minutes', 'calories'] as const;

export const RecipeRecommendationSchema = z.object({
  ingredients:          z.array(IngredientInputSchema).min(1).max(30),
  optimizationMode:     z.enum(OPTIMIZATION_MODES).default('nutrition'),
  maxPrepTimeMinutes:   z.number().min(5).max(300).optional(),
  cuisineTypes:         z.array(z.string().max(64)).max(10).optional(),
  excludeAllergens:     z.array(z.enum(ALLERGENS)).max(15).optional(),
  limit:                z.number().min(1).max(20).default(5),
});

export const SaveRecipeSchema = z.object({
  recipeId: z.number().int().positive(),
});

export const RecipeQuerySchema = z.object({
  page:     z.coerce.number().min(1).max(1000).default(1),
  limit:    z.coerce.number().min(1).max(50).default(20),
  sort:     z.enum(ALLOWED_SORT).default('created_at'),
});

export const MealReflectionSchema = z.object({
  recipeId:    z.number().int().positive(),
  energyLevel: z.number().int().min(1).max(5).nullable(),
  satiety:     z.number().int().min(1).max(5).nullable(),
  digestion:   z.number().int().min(1).max(5).nullable(),
  mood:        z.number().int().min(1).max(5).nullable(),
  notes:       z.string().max(1000).nullable(),
});
