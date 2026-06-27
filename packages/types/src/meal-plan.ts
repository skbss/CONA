import type { RecipeDTO } from './recipe';

export interface MealPlanDTO {
  id: number;
  weekStartDate: string;
  days: MealPlanDay[];
  nutritionSummary: WeeklyNutritionSummary;
  shoppingList: ShoppingListItem[];
  createdAt: string;
}

export interface MealPlanDay {
  date: string;
  dayOfWeek: DayOfWeek;
  meals: PlannedMeal[];
}

export interface PlannedMeal {
  id: number;
  mealType: MealType;
  recipe: RecipeDTO;
  servings: number;
}

export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack';
export type DayOfWeek = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun';

export interface WeeklyNutritionSummary {
  avgDailyCalories: number;
  avgProteinG: number;
  avgCarbsG: number;
  avgFatsG: number;
  goalsMetPercentage: number;
}

export interface ShoppingListItem {
  ingredientId: string;
  name: string;
  totalQuantity: number;
  unit: string;
  usedInMeals: string[];
}

export interface CreateMealPlanRequest {
  weekStartDate: string;
  meals: {
    date: string;
    mealType: MealType;
    recipeId: number;
    servings: number;
  }[];
}
