export interface NutritionAnalysisRequest {
  ingredients: import('./ingredient').IngredientInput[];
  cookingMethod?: CookingMethod;
}

export interface NutritionAnalysisResult {
  totalCalories: number;
  macros: Macros;
  micros: Micronutrient[];
  glycemicLoad: GlycemicLoad;
  bioavailabilityScore: number;
  ingredientSynergies: SynergyAlert[];
  antiNutrientAlerts: AntiNutrientAlert[];
  cookingMethodImpact: CookingMethodImpact[];
  nutritionalGaps: NutritionalGap[];
  perIngredient: IngredientNutrition[];
}

export interface Macros {
  proteinG: number;
  carbsG: number;
  fatsG: number;
  fiberG: number;
  sugarG: number;
}

export interface Micronutrient {
  name: string;
  amount: number;
  unit: string;
  percentDailyValue: number;
  density: 1 | 2 | 3 | 4 | 5;
}

export type GlycemicLoad = 'low' | 'medium' | 'high';

export interface SynergyAlert {
  ingredients: string[];
  effect: string;
  nutrient: string;
  type: 'enhancing' | 'blocking';
}

export interface AntiNutrientAlert {
  ingredient: string;
  compound: string;
  affectedNutrient: string;
  mitigation: string;
}

export interface CookingMethodImpact {
  ingredientName: string;
  method: CookingMethod;
  impact: string;
  recommendedMethod: CookingMethod;
}

export interface NutritionalGap {
  nutrient: string;
  currentAmount: number;
  recommendedAmount: number;
  unit: string;
  suggestions: string[];
}

export interface IngredientNutrition {
  ingredientId: string;
  name: string;
  calories: number;
  macros: Macros;
}

export type CookingMethod =
  | 'raw'
  | 'boiled'
  | 'steamed'
  | 'roasted'
  | 'fried'
  | 'sauteed'
  | 'grilled'
  | 'baked'
  | 'microwaved';

export interface NutritionalMetrics {
  macronutrientBalance: number;
  micronutrientDensity: 1 | 2 | 3 | 4 | 5;
  bioavailabilityScore: 1 | 2 | 3 | 4 | 5;
  glycemicLoad: GlycemicLoad;
  ingredientSynergy: 'positive' | 'neutral' | 'blocking';
  antiNutrientLevel: 1 | 2 | 3 | 4 | 5;
  satietyIndex: 1 | 2 | 3 | 4 | 5;
  inflammatoryLoad: -3 | -2 | -1 | 0 | 1 | 2 | 3;
  comfortNourishmentScore: -3 | -2 | -1 | 0 | 1 | 2 | 3;
  environmentalImpact: 1 | 2 | 3 | 4 | 5;
}
