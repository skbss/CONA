import type { IngredientInput, RecipeDTO } from '@cona/types';
import type { HealthProfileRow } from '../repositories/user.repository';
import * as recipeRepo from '../repositories/recipe.repository';

export async function getRecommendations(
  inputs: IngredientInput[],
  profile: HealthProfileRow | null,
  optimizationMode: 'nutrition' | 'comfort',
  filters: {
    maxPrepTimeMinutes?: number;
    cuisineTypes?: string[];
    excludeAllergens?: string[];
    limit: number;
  },
): Promise<RecipeDTO[]> {
  const { rows } = await recipeRepo.findRecipes(1, 100, 'created_at');
  const inputIds = new Set(inputs.map((i) => i.ingredientId));
  const allergies: string[] = profile ? JSON.parse(profile.allergies) : [];
  const excludeAllergens = [...allergies, ...(filters.excludeAllergens ?? [])];

  const scored = rows
    .filter((r) => {
      const allergens: string[] = JSON.parse(r.allergen_profile);
      if (allergens.some((a) => excludeAllergens.includes(a))) return false;
      if (filters.maxPrepTimeMinutes && r.prep_time_minutes > filters.maxPrepTimeMinutes) return false;
      if (filters.cuisineTypes?.length && !filters.cuisineTypes.includes(r.cuisine_type)) return false;
      return true;
    })
    .map((r) => {
      const ingredients: Array<{ ingredientId: string }> = JSON.parse(r.ingredients);
      const overlap = ingredients.filter((i) => inputIds.has(i.ingredientId)).length;
      const vector: Record<string, number> = JSON.parse(r.nutrition_vector);

      let score = overlap * 10;

      if (optimizationMode === 'nutrition') {
        score += (vector['micronutrientDensity'] ?? 3) * 5;
        score += (vector['bioavailabilityScore'] ?? 3) * 3;
      } else {
        score += (vector['comfortScore'] ?? 3) * 5;
      }

      const healthGoals: string[] = profile ? JSON.parse(profile.health_goals) : [];
      if (healthGoals.includes('blood-sugar-control') && vector['glycemicLoad'] === 1) score += 15;
      if (healthGoals.includes('muscle-gain') && (vector['proteinDensity'] ?? 0) > 20) score += 10;
      if (healthGoals.includes('anti-inflammatory') && (vector['inflammatoryLoad'] ?? 0) < 0) score += 10;

      return { row: r, score, ingredientOverlap: overlap };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, filters.limit);

  return scored.map(({ row, score }) => ({
    id:                    row.id,
    title:                 row.title,
    description:           row.description,
    imageUrl:              row.image_url,
    prepTimeMinutes:       row.prep_time_minutes,
    cookTimeMinutes:       row.cook_time_minutes,
    servings:              row.servings,
    difficulty:            row.difficulty as never,
    cuisineType:           row.cuisine_type,
    dietaryCompatibility:  JSON.parse(row.dietary_compatibility),
    allergenProfile:       JSON.parse(row.allergen_profile),
    metrics:               JSON.parse(row.nutrition_vector),
    goalAlignmentReason:   buildAlignmentReason(score, profile),
    isSaved:               false,
  }));
}

function buildAlignmentReason(score: number, profile: HealthProfileRow | null): string {
  if (!profile) return 'Recommended for a balanced diet';
  const goals: string[] = JSON.parse(profile.health_goals);
  if (goals.includes('blood-sugar-control')) return 'Low glycemic load — supports blood sugar management';
  if (goals.includes('muscle-gain')) return 'High protein — supports muscle growth';
  if (goals.includes('weight-management')) return 'High fiber, filling, supports satiety';
  return `Scored ${Math.round(score)} — matches your health goals and available ingredients`;
}
