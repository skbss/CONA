import type { IngredientInput, NutritionAnalysisResult, SynergyAlert, AntiNutrientAlert, CookingMethodImpact } from '@cona/types';
import * as ingredientRepo from '../repositories/ingredient.repository';
import { AppError } from '../lib/errors';

const UNIT_TO_GRAMS: Record<string, number> = {
  g:       1,
  oz:      28.35,
  cup:     240,
  tbsp:    15,
  tsp:     5,
  ml:      1,
  piece:   100,
  serving: 150,
};

const SYNERGY_RULES: Array<{
  ingredients: string[];
  effect: string;
  nutrient: string;
  type: 'enhancing' | 'blocking';
}> = [
  { ingredients: ['iron', 'vitamin_c'], effect: 'Vitamin C enhances iron absorption by up to 3×', nutrient: 'Iron', type: 'enhancing' },
  { ingredients: ['turmeric', 'black_pepper'], effect: 'Piperine in black pepper boosts curcumin bioavailability by 2000%', nutrient: 'Curcumin', type: 'enhancing' },
  { ingredients: ['fat', 'vitamin_d'], effect: 'Dietary fat dramatically increases fat-soluble vitamin absorption', nutrient: 'Vitamin D', type: 'enhancing' },
  { ingredients: ['calcium', 'vitamin_d'], effect: 'Vitamin D is essential for calcium absorption', nutrient: 'Calcium', type: 'enhancing' },
  { ingredients: ['spinach', 'dairy'], effect: 'Oxalates in spinach bind calcium, reducing absorption', nutrient: 'Calcium', type: 'blocking' },
  { ingredients: ['tea', 'iron'], effect: 'Tannins in tea inhibit non-heme iron absorption by up to 64%', nutrient: 'Iron', type: 'blocking' },
];

export async function analyzeNutrition(
  inputs: IngredientInput[],
  cookingMethod = 'raw',
): Promise<NutritionAnalysisResult> {
  let totalCalories = 0;
  let totalProtein  = 0;
  let totalCarbs    = 0;
  let totalFats     = 0;
  let totalFiber    = 0;
  let totalSugar    = 0;
  const perIngredient = [];
  const allAntiNutrients: AntiNutrientAlert[] = [];
  const cookingImpacts: CookingMethodImpact[] = [];

  for (const input of inputs) {
    const nd = await ingredientRepo.getNutritionalData(input.ingredientId, input.form);
    if (!nd) throw new AppError(`Nutritional data not found for ingredient: ${input.ingredientId}`, 404);

    const multiplier = (input.quantity * (UNIT_TO_GRAMS[input.unit] ?? 100)) / 100;

    const cal  = nd.calories_per_100g * multiplier;
    const prot = nd.protein_g * multiplier;
    const carb = nd.carbs_g * multiplier;
    const fat  = nd.fats_g * multiplier;
    const fib  = nd.fiber_g * multiplier;
    const sug  = nd.sugar_g * multiplier;

    totalCalories += cal;
    totalProtein  += prot;
    totalCarbs    += carb;
    totalFats     += fat;
    totalFiber    += fib;
    totalSugar    += sug;

    const impacts = JSON.parse(nd.cooking_impacts) as Record<string, string>;
    if (impacts[cookingMethod]) {
      cookingImpacts.push({
        ingredientName:    nd.ingredient_id,
        method:            cookingMethod as never,
        impact:            impacts[cookingMethod]!,
        recommendedMethod: Object.keys(impacts)[0] as never ?? 'raw',
      });
    }

    const antiNuts = JSON.parse(nd.anti_nutrients) as Array<{ compound: string; nutrient: string; mitigation: string }>;
    for (const a of antiNuts) {
      allAntiNutrients.push({
        ingredient:     nd.ingredient_id,
        compound:       a.compound,
        affectedNutrient: a.nutrient,
        mitigation:     a.mitigation,
      });
    }

    perIngredient.push({
      ingredientId: input.ingredientId,
      name:         nd.ingredient_id,
      calories:     Math.round(cal),
      macros:       {
        proteinG: Math.round(prot * 10) / 10,
        carbsG:   Math.round(carb * 10) / 10,
        fatsG:    Math.round(fat  * 10) / 10,
        fiberG:   Math.round(fib  * 10) / 10,
        sugarG:   Math.round(sug  * 10) / 10,
      },
    });
  }

  const synergies = detectSynergies(inputs.map((i) => i.ingredientId));
  const glycemicLoad = computeGlycemicLoad(totalCarbs, totalFiber);

  return {
    totalCalories:        Math.round(totalCalories),
    macros: {
      proteinG: Math.round(totalProtein * 10) / 10,
      carbsG:   Math.round(totalCarbs   * 10) / 10,
      fatsG:    Math.round(totalFats    * 10) / 10,
      fiberG:   Math.round(totalFiber   * 10) / 10,
      sugarG:   Math.round(totalSugar   * 10) / 10,
    },
    micros:              [],
    glycemicLoad,
    bioavailabilityScore: 3,
    ingredientSynergies:  synergies,
    antiNutrientAlerts:   allAntiNutrients,
    cookingMethodImpact:  cookingImpacts,
    nutritionalGaps:      [],
    perIngredient,
  };
}

function detectSynergies(ingredientIds: string[]): SynergyAlert[] {
  const found: SynergyAlert[] = [];
  for (const rule of SYNERGY_RULES) {
    const hasAll = rule.ingredients.every((tag) =>
      ingredientIds.some((id) => id.includes(tag)),
    );
    if (hasAll) {
      found.push({
        ingredients: rule.ingredients,
        effect:      rule.effect,
        nutrient:    rule.nutrient,
        type:        rule.type,
      });
    }
  }
  return found;
}

function computeGlycemicLoad(carbsG: number, fiberG: number): 'low' | 'medium' | 'high' {
  const netCarbs = carbsG - fiberG;
  if (netCarbs < 10) return 'low';
  if (netCarbs < 20) return 'medium';
  return 'high';
}
