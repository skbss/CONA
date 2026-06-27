export interface UserDTO {
  id: number;
  name: string;
  picture: string | null;
  onboardingComplete: boolean;
  createdAt: string;
}

export interface HealthProfileDTO {
  dietaryStyle: DietaryStyle;
  healthGoals: HealthGoal[];
  allergies: Allergen[];
  dislikedIngredients: string[];
  region: Region;
  isComplete: boolean;
}

export type DietaryStyle =
  | 'omnivore'
  | 'vegetarian'
  | 'vegan'
  | 'keto'
  | 'paleo'
  | 'mediterranean'
  | 'low-fodmap'
  | 'gluten-free';

export type HealthGoal =
  | 'weight-management'
  | 'muscle-gain'
  | 'blood-sugar-control'
  | 'gut-health'
  | 'energy'
  | 'heart-health'
  | 'anti-inflammatory';

export type Allergen =
  | 'gluten'
  | 'dairy'
  | 'nuts'
  | 'peanuts'
  | 'soy'
  | 'shellfish'
  | 'fish'
  | 'eggs'
  | 'sesame';

export type Region = 'us' | 'in' | 'uk' | 'other';

export interface UpdateHealthProfileRequest {
  dietaryStyle?: DietaryStyle;
  healthGoals?: HealthGoal[];
  allergies?: Allergen[];
  dislikedIngredients?: string[];
  region?: Region;
}
