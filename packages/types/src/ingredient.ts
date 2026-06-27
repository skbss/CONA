export interface IngredientSearchResult {
  id: string;
  name: string;
  category: string;
  commonForms: string[];
  thumbnailUrl: string | null;
}

export interface IngredientInput {
  ingredientId: string;
  quantity: number;
  unit: MeasurementUnit;
  form: IngredientForm;
}

export type MeasurementUnit =
  | 'g'
  | 'oz'
  | 'cup'
  | 'tbsp'
  | 'tsp'
  | 'ml'
  | 'piece'
  | 'serving';

export type IngredientForm =
  | 'raw'
  | 'cooked'
  | 'frozen'
  | 'canned'
  | 'dried';

export interface PantryItem {
  ingredientId: string;
  name: string;
  quantity: number;
  unit: MeasurementUnit;
  form: IngredientForm;
  runningLow: boolean;
  addedAt: string;
}
