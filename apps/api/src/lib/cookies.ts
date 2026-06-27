import type { Response } from 'express';

const BASE_COOKIE_OPTIONS = {
  httpOnly:  true,
  secure:    true,
  sameSite:  'none' as const,
  domain:    process.env['NODE_ENV'] === 'production' ? '.cona.app' : undefined,
  path:      '/',
} as const;

export function setSessionCookie(res: Response, token: string): void {
  res.cookie('cona_session', token, {
    ...BASE_COOKIE_OPTIONS,
    maxAge: 15 * 60 * 1000,
  });
}

export function setRefreshCookie(res: Response, token: string): void {
  res.cookie('cona_refresh', token, {
    ...BASE_COOKIE_OPTIONS,
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path:   '/api/auth/refresh',
  });
}

export function clearSessionCookie(res: Response): void {
  res.clearCookie('cona_session', { ...BASE_COOKIE_OPTIONS });
  res.clearCookie('cona_refresh', { ...BASE_COOKIE_OPTIONS, path: '/api/auth/refresh' });
}
