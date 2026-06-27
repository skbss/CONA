import type { Allergen, DietaryStyle, HealthGoal } from './user';

export interface HouseholdDTO {
  id: number;
  name: string;
  members: HouseholdMemberDTO[];
  mergedDietaryConstraints: DietaryStyle[];
  mergedAllergens: Allergen[];
  conflicts: DietaryConflict[];
}

export interface HouseholdMemberDTO {
  id: number;
  name: string;
  dietaryStyle: DietaryStyle;
  allergies: Allergen[];
  healthGoals: HealthGoal[];
  isOwner: boolean;
}

export interface DietaryConflict {
  description: string;
  memberNames: string[];
  suggestion: string;
}

export interface CreateHouseholdRequest {
  name: string;
}

export interface AddHouseholdMemberRequest {
  name: string;
  dietaryStyle: DietaryStyle;
  allergies: Allergen[];
  healthGoals: HealthGoal[];
}
