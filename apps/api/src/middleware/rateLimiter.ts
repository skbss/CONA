import rateLimit from 'express-rate-limit';
import { RedisStore } from 'rate-limit-redis';
import { createClient } from 'redis';
import { log } from '../lib/logger';

let redisClient: ReturnType<typeof createClient> | null = null;

export async function connectRateLimitStore(): Promise<void> {
  redisClient = createClient({ url: process.env['REDIS_URL'] });
  redisClient.on('error', (err) => log.error({ err }, 'Redis client error'));
  await redisClient.connect();
  log.info('Redis connected for rate limiting');
}

function makeStore(): RedisStore | undefined {
  if (!redisClient) return undefined;
  return new RedisStore({
    sendCommand: (...args: string[]) =>
      redisClient!.sendCommand(args) as Promise<never>,
  });
}

export const globalLimiter = rateLimit({
  windowMs: 60 * 1000,
  max:      60,
  standardHeaders: true,
  legacyHeaders:   false,
  store: makeStore(),
  handler: (req, res) => {
    log.warn({ ip: req.ip, path: req.path }, 'Global rate limit exceeded');
    res.status(429).json({ error: 'Too many requests' });
  },
});

export const authLimiter = rateLimit({
  windowMs:              15 * 60 * 1000,
  max:                   10,
  skipSuccessfulRequests: true,
  standardHeaders:       true,
  legacyHeaders:         false,
  store: makeStore(),
  handler: (req, res) => {
    log.warn({ ip: req.ip }, 'Auth rate limit exceeded');
    res.status(429).json({ error: 'Too many auth attempts — try again in 15 minutes' });
  },
});

export const recommendationLimiter = rateLimit({
  windowMs: 60 * 1000,
  max:      30,
  keyGenerator: (req) => (req as { user?: { id: number } }).user?.id?.toString() ?? req.ip ?? 'unknown',
  store: makeStore(),
  handler: (_req, res) => {
    res.status(429).json({ error: 'Too many recommendation requests' });
  },
});
