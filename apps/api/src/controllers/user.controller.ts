import type { Request, Response, NextFunction } from 'express';
import * as userRepo from '../repositories/user.repository';
import type { UpdateHealthProfileRequest } from '@cona/types';

export async function getProfile(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const user = await userRepo.findUserById(req.user!.sub);
    if (!user) { res.status(404).json({ error: 'User not found' }); return; }

    const hp = await userRepo.getHealthProfile(req.user!.sub);
    res.json({
      data: {
        id:                  user.id,
        name:                user.name,
        picture:             user.picture,
        onboardingComplete:  hp?.is_complete === 1,
        createdAt:           user.created_at,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function getHealthProfile(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const hp = await userRepo.getHealthProfile(req.user!.sub);
    if (!hp) { res.status(404).json({ error: 'Profile not found' }); return; }

    res.json({
      data: {
        dietaryStyle:        hp.dietary_style,
        healthGoals:         JSON.parse(hp.health_goals),
        allergies:           JSON.parse(hp.allergies),
        dislikedIngredients: JSON.parse(hp.disliked_ingredients),
        region:              hp.region,
        isComplete:          hp.is_complete === 1,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function updateHealthProfile(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const body = req.body as UpdateHealthProfileRequest;
    const current = await userRepo.getHealthProfile(req.user!.sub);

    const merged = {
      dietaryStyle:        body.dietaryStyle         ?? current?.dietary_style,
      healthGoals:         body.healthGoals          ?? (current ? JSON.parse(current.health_goals) : []),
      allergies:           body.allergies            ?? (current ? JSON.parse(current.allergies) : []),
      dislikedIngredients: body.dislikedIngredients  ?? (current ? JSON.parse(current.disliked_ingredients) : []),
      region:              body.region               ?? current?.region,
    };

    const isComplete = !!(merged.dietaryStyle && merged.healthGoals.length > 0);

    await userRepo.upsertHealthProfile(req.user!.sub, {
      ...merged,
      isComplete,
    });

    res.json({ data: { ...merged, isComplete } });
  } catch (err) {
    next(err);
  }
}
