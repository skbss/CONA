import type { Request, Response, NextFunction } from 'express';
import * as ingredientRepo from '../repositories/ingredient.repository';

export async function searchIngredients(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const q = req.query['q'] as string;
    const limit = Number(req.query['limit'] ?? 10);
    const results = await ingredientRepo.searchIngredients(q, Math.min(limit, 20));
    res.json({
      data: results.map((r) => ({
        id:          r.id,
        name:        r.name,
        category:    r.category,
        commonForms: JSON.parse(r.common_forms),
        thumbnailUrl: r.thumbnail_url,
      })),
    });
  } catch (err) {
    next(err);
  }
}

export async function getPantry(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const items = await ingredientRepo.getPantryItems(req.user!.sub);
    res.json({ data: items });
  } catch (err) {
    next(err);
  }
}

export async function upsertPantryItem(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { ingredientId, quantity, unit, form, runningLow } = req.body as {
      ingredientId: string; quantity: number; unit: string; form: string; runningLow: boolean;
    };
    await ingredientRepo.upsertPantryItem(req.user!.sub, ingredientId, quantity, unit, form, runningLow);
    res.status(201).json({ data: { message: 'Pantry updated' } });
  } catch (err) {
    next(err);
  }
}

export async function removePantryItem(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const ingredientId = req.params['ingredientId'];
    if (!ingredientId) { res.status(400).json({ error: 'Missing ingredientId' }); return; }
    await ingredientRepo.removePantryItem(req.user!.sub, ingredientId);
    res.status(204).end();
  } catch (err) {
    next(err);
  }
}
