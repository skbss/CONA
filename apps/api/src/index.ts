import { validateEnv } from './lib/env';
import { log } from './lib/logger';

// Register process stability hooks before any other logic
process.on('uncaughtException', (err) => {
  log.fatal({ error: err.message, stack: err.stack }, 'uncaughtException');
  process.exit(1);
});
process.on('unhandledRejection', (reason) => {
  log.fatal({ reason: String(reason) }, 'unhandledRejection');
  process.exit(1);
});

validateEnv();

import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import type { Request, Response, NextFunction } from 'express';
import { checkDb } from './lib/db';
import { connectRateLimitStore, globalLimiter, authLimiter, recommendationLimiter } from './middleware/rateLimiter';
import { scannerBlock } from './middleware/scanner.middleware';
import { authMiddleware } from './middleware/auth.middleware';
import { validate } from './middleware/validate.middleware';
import { AppError } from './lib/errors';
import type { JWTPayload } from '@cona/types';

// Controllers
import * as authCtrl        from './controllers/auth.controller';
import * as userCtrl        from './controllers/user.controller';
import * as ingredientCtrl  from './controllers/ingredient.controller';
import * as analysisCtrl    from './controllers/analysis.controller';

// Schemas
import { GoogleAuthSchema }                          from './schemas/auth.schema';
import { NutritionAnalysisSchema, IngredientSearchSchema, PantryItemSchema } from './schemas/ingredient.schema';
import { RecipeRecommendationSchema, MealReflectionSchema }                  from './schemas/recipe.schema';
import { UpdateHealthProfileSchema }                 from './schemas/health-profile.schema';

const app = express();

// ── Security first ────────────────────────────────────────────────────────────
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc:              ["'self'"],
      scriptSrc:               ["'self'"],
      styleSrc:                ["'self'", "'unsafe-inline'"],
      imgSrc:                  ["'self'", 'data:'],
      connectSrc:              ["'self'"],
      objectSrc:               ["'none'"],
      frameAncestors:          ["'none'"],
      upgradeInsecureRequests: [],
    },
  },
  crossOriginResourcePolicy:  { policy: 'same-site' },
  referrerPolicy:             { policy: 'strict-origin-when-cross-origin' },
}));

app.set('trust proxy', 1);

const ALLOWED_ORIGINS = [
  'https://cona.app',
  'https://www.cona.app',
  ...(process.env['NODE_ENV'] !== 'production' ? ['http://localhost:3000', 'https://localhost:3000'] : []),
];

app.use(cors({
  origin(origin, callback) {
    if (!origin) {
      return process.env['NODE_ENV'] === 'production'
        ? callback(new Error('No-origin requests blocked in production'))
        : callback(null, true);
    }
    return ALLOWED_ORIGINS.includes(origin)
      ? callback(null, true)
      : callback(new Error(`CORS blocked: ${origin}`));
  },
  credentials: true,
}));

// ── Body & cookies ────────────────────────────────────────────────────────────
app.use(express.json({ limit: '256kb' }));
app.use(cookieParser());

// ── Scanner block & global rate limit ─────────────────────────────────────────
app.use(scannerBlock);
app.use(globalLimiter);

// ── Request logging ───────────────────────────────────────────────────────────
app.use((req: Request, res: Response, next: NextFunction) => {
  const start = Date.now();
  res.on('finish', () => {
    log.info({
      method:   req.method,
      path:     req.path,
      status:   res.statusCode,
      ms:       Date.now() - start,
      ip:       req.ip,
      userId:   (req as Request & { user?: JWTPayload }).user?.sub ?? null,
      hasCookie: !!req.cookies?.['cona_session'],
    }, 'request');
  });
  next();
});

// ── Health ─────────────────────────────────────────────────────────────────────
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString(), version: '0.1.0' });
});

// ── Auth routes ────────────────────────────────────────────────────────────────
const auth = express.Router();
auth.post('/google', authLimiter, validate(GoogleAuthSchema), authCtrl.googleLogin);
auth.post('/refresh', authLimiter, authCtrl.refresh);
auth.post('/logout', authMiddleware, authCtrl.logout);
auth.get('/me', authMiddleware, authCtrl.me);
app.use('/api/auth', auth);

// ── User / health profile routes ───────────────────────────────────────────────
const users = express.Router();
users.use(authMiddleware);
users.get('/me', userCtrl.getProfile);
users.get('/me/health-profile', userCtrl.getHealthProfile);
users.put('/me/health-profile', validate(UpdateHealthProfileSchema), userCtrl.updateHealthProfile);
app.use('/api/users', users);

// ── Ingredient routes ──────────────────────────────────────────────────────────
const ingredients = express.Router();
ingredients.get('/search', validate(IngredientSearchSchema, 'query'), ingredientCtrl.searchIngredients);
ingredients.use(authMiddleware);
ingredients.get('/pantry', ingredientCtrl.getPantry);
ingredients.post('/pantry', validate(PantryItemSchema), ingredientCtrl.upsertPantryItem);
ingredients.delete('/pantry/:ingredientId', ingredientCtrl.removePantryItem);
app.use('/api/ingredients', ingredients);

// ── Analysis & recommendations ─────────────────────────────────────────────────
const analysis = express.Router();
analysis.post('/analyze', validate(NutritionAnalysisSchema), analysisCtrl.analyze);
analysis.post('/recommend', recommendationLimiter, validate(RecipeRecommendationSchema), analysisCtrl.recommend);
analysis.use(authMiddleware);
analysis.get('/saved', analysisCtrl.getSavedRecipes);
analysis.post('/saved/:recipeId', analysisCtrl.saveRecipe);
analysis.delete('/saved/:recipeId', analysisCtrl.unsaveRecipe);
analysis.post('/reflections', validate(MealReflectionSchema), analysisCtrl.addReflection);
app.use('/api/analysis', analysis);

// ── Global error handler (must be last) ───────────────────────────────────────
app.use((err: Error & { status?: number }, _req: Request, res: Response, _next: NextFunction) => {
  const status = err instanceof AppError ? err.status : 500;
  if (status === 500) {
    log.error({ message: err.message }, 'Unhandled error');
  }
  res.status(status).json({ error: status === 500 ? 'Internal Server Error' : err.message });
});

// ── Start ──────────────────────────────────────────────────────────────────────
async function start() {
  await checkDb();
  await connectRateLimitStore();

  const port = Number(process.env['PORT'] ?? 4000);
  app.listen(port, () => {
    log.info({ port }, 'CONA API started');
  });
}

start().catch((err) => {
  log.fatal({ err }, 'Failed to start server');
  process.exit(1);
});

export default app;
