import type { NutritionalMetrics } from './nutrition';
import type { Allergen, DietaryStyle } from './user';

export interface RecipeDTO {
  id: number;
  title: string;
  description: string;
  imageUrl: string | null;
  prepTimeMinutes: number;
  cookTimeMinutes: number;
  servings: number;
  difficulty: RecipeDifficulty;
  cuisineType: string;
  dietaryCompatibility: DietaryStyle[];
  allergenProfile: Allergen[];
  metrics: NutritionalMetrics;
  goalAlignmentReason: string;
  isSaved: boolean;
}

export interface RecipeDetailDTO extends RecipeDTO {
  ingredients: RecipeIngredient[];
  instructions: string[];
  nutritionFacts: import('./nutrition').NutritionAnalysisResult;
  tags: string[];
}

export interface RecipeIngredient {
  ingredientId: string;
  name: string;
  quantity: number;
  unit: string;
  form: string;
  notes: string | null;
}

export type RecipeDifficulty = 'easy' | 'moderate' | 'advanced';

export interface RecipeRecommendationRequest {
  ingredients: import('./ingredient').IngredientInput[];
  optimizationMode: 'nutrition' | 'comfort';
  maxPrepTimeMinutes?: number;
  cuisineTypes?: string[];
  excludeAllergens?: Allergen[];
  limit?: number;
}

export interface RecipeRecommendationResponse {
  recipes: RecipeDTO[];
  totalCount: number;
  filtersApplied: string[];
}

export interface RecipeModificationRequest {
  recipeId: number;
  healthGoals: import('./user').HealthGoal[];
}

export interface RecipeModificationSuggestion {
  original: string;
  substitute: string;
  reason: string;
  nutritionalImpact: string;
}

export interface SavedRecipeDTO {
  id: number;
  recipe: RecipeDTO;
  savedAt: string;
  cookedAt: string | null;
  notes: string | null;
}
