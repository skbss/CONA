import { z } from 'zod';

const DIETARY_STYLES = [
  'omnivore', 'vegetarian', 'vegan', 'keto',
  'paleo', 'mediterranean', 'low-fodmap', 'gluten-free',
] as const;

const HEALTH_GOALS = [
  'weight-management', 'muscle-gain', 'blood-sugar-control',
  'gut-health', 'energy', 'heart-health', 'anti-inflammatory',
] as const;

const ALLERGENS = [
  'gluten', 'dairy', 'nuts', 'peanuts', 'soy',
  'shellfish', 'fish', 'eggs', 'sesame',
] as const;

const REGIONS = ['us', 'in', 'uk', 'other'] as const;

export const UpdateHealthProfileSchema = z.object({
  dietaryStyle:        z.enum(DIETARY_STYLES).optional(),
  healthGoals:         z.array(z.enum(HEALTH_GOALS)).max(7).optional(),
  allergies:           z.array(z.enum(ALLERGENS)).max(15).optional(),
  dislikedIngredients: z.array(z.string().max(128)).max(50).optional(),
  region:              z.enum(REGIONS).optional(),
});
