import type { Request, Response, NextFunction } from 'express';
import * as authService from '../services/auth.service';
import { setSessionCookie, setRefreshCookie, clearSessionCookie } from '../lib/cookies';
import { log } from '../lib/logger';

export async function googleLogin(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { idToken } = req.body as { idToken: string };
    const googleUser = await authService.verifyGoogleToken(idToken);
    const { tokens, userId, isNew } = await authService.loginOrRegister(
      googleUser.sub,
      googleUser.email,
      googleUser.name,
      googleUser.picture,
    );

    setSessionCookie(res, tokens.accessToken);
    setRefreshCookie(res, tokens.refreshToken);
    log.info({ userId, ip: req.ip }, 'Google login success');

    res.status(isNew ? 201 : 200).json({ data: { userId, isNew, expiresIn: tokens.expiresIn } });
  } catch (err) {
    next(err);
  }
}

export async function refresh(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const rawToken = req.cookies?.['cona_refresh'];
    if (!rawToken) {
      res.status(401).json({ error: 'No refresh token' });
      return;
    }
    const tokens = await authService.rotateRefreshToken(rawToken);
    setSessionCookie(res, tokens.accessToken);
    setRefreshCookie(res, tokens.refreshToken);
    res.json({ data: { expiresIn: tokens.expiresIn } });
  } catch (err) {
    next(err);
  }
}

export async function logout(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    if (req.user) {
      await authService.logout(req.user.sub);
    }
    clearSessionCookie(res);
    res.json({ data: { message: 'Logged out' } });
  } catch (err) {
    next(err);
  }
}

export function me(req: Request, res: Response): void {
  res.json({ data: { userId: req.user!.sub, email: req.user!.email, role: req.user!.role } });
}
