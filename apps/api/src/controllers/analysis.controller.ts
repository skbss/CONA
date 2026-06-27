import type { Request, Response, NextFunction } from 'express';
import * as nutritionService from '../services/nutrition.service';
import * as userRepo from '../repositories/user.repository';
import * as recipeRepo from '../repositories/recipe.repository';
import * as recommendationService from '../services/recommendation.service';
import type { IngredientInput } from '@cona/types';

export async function analyze(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { ingredients, cookingMethod } = req.body as {
      ingredients: IngredientInput[];
      cookingMethod?: string;
    };
    const result = await nutritionService.analyzeNutrition(ingredients, cookingMethod);
    res.json({ data: result });
  } catch (err) {
    next(err);
  }
}

export async function recommend(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { ingredients, optimizationMode, maxPrepTimeMinutes, cuisineTypes, excludeAllergens, limit } =
      req.body as {
        ingredients: IngredientInput[];
        optimizationMode: 'nutrition' | 'comfort';
        maxPrepTimeMinutes?: number;
        cuisineTypes?: string[];
        excludeAllergens?: string[];
        limit: number;
      };

    const userId = req.user?.sub;
    const profile = userId ? await userRepo.getHealthProfile(userId) : null;

    const recipes = await recommendationService.getRecommendations(
      ingredients,
      profile,
      optimizationMode,
      { maxPrepTimeMinutes, cuisineTypes, excludeAllergens, limit },
    );

    res.json({ data: { recipes, totalCount: recipes.length, filtersApplied: [] } });
  } catch (err) {
    next(err);
  }
}

export async function saveRecipe(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const recipeId = Number(req.params['recipeId']);
    if (!recipeId) { res.status(400).json({ error: 'Invalid recipeId' }); return; }
    await recipeRepo.saveRecipe(req.user!.sub, recipeId);
    res.status(201).json({ data: { message: 'Recipe saved' } });
  } catch (err) {
    next(err);
  }
}

export async function unsaveRecipe(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const recipeId = Number(req.params['recipeId']);
    if (!recipeId) { res.status(400).json({ error: 'Invalid recipeId' }); return; }
    await recipeRepo.unsaveRecipe(req.user!.sub, recipeId);
    res.status(204).end();
  } catch (err) {
    next(err);
  }
}

export async function getSavedRecipes(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const rows = await recipeRepo.getSavedRecipes(req.user!.sub);
    res.json({ data: rows });
  } catch (err) {
    next(err);
  }
}

export async function addReflection(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { recipeId, energyLevel, satiety, digestion, mood, notes } = req.body as {
      recipeId: number;
      energyLevel: number | null;
      satiety: number | null;
      digestion: number | null;
      mood: number | null;
      notes: string | null;
    };
    await recipeRepo.saveMealReflection(req.user!.sub, recipeId, energyLevel, satiety, digestion, mood, notes);
    res.status(201).json({ data: { message: 'Reflection saved' } });
  } catch (err) {
    next(err);
  }
}
