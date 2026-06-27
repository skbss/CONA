import type { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import type { JWTPayload } from '@cona/types';
import { log } from '../lib/logger';
import { AppError } from '../lib/errors';

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: JWTPayload;
    }
  }
}

export function authMiddleware(req: Request, _res: Response, next: NextFunction): void {
  const token =
    req.cookies?.['cona_session'] ??
    req.headers.authorization?.replace('Bearer ', '');

  if (!token) {
    next(new AppError('Unauthorized', 401));
    return;
  }

  try {
    const payload = jwt.verify(token, process.env['JWT_SECRET']!, {
      algorithms: ['HS256'],
    }) as JWTPayload;
    req.user = payload;
    next();
  } catch (err) {
    log.warn({ ip: req.ip, reason: (err as Error).message }, 'JWT verification failed');
    next(new AppError('Unauthorized', 401));
  }
}
