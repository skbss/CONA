import { OAuth2Client } from 'google-auth-library';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import type { RowDataPacket } from 'mysql2';
import { pool } from '../lib/db';
import { log } from '../lib/logger';
import { AppError } from '../lib/errors';
import * as userRepo from '../repositories/user.repository';
import type { AuthTokens, JWTPayload } from '@cona/types';

const googleClient = new OAuth2Client(process.env['GOOGLE_CLIENT_ID']);

export async function verifyGoogleToken(idToken: string) {
  const ticket = await googleClient.verifyIdToken({
    idToken,
    audience: process.env['GOOGLE_CLIENT_ID'],
  });
  const payload = ticket.getPayload();
  if (!payload?.sub || !payload.email) {
    throw new AppError('Invalid Google token', 401);
  }
  return {
    sub:     payload.sub,
    email:   payload.email.toLowerCase().trim(),
    name:    payload.name ?? payload.email,
    picture: payload.picture ?? null,
  };
}

export async function loginOrRegister(googleSub: string, email: string, name: string, picture: string | null): Promise<{ tokens: AuthTokens; userId: number; isNew: boolean }> {
  let user = await userRepo.findUserByGoogleSub(googleSub);
  const isNew = !user;

  if (!user) {
    const userId = await userRepo.createUser(googleSub, email, name, picture);
    user = await userRepo.findUserById(userId);
    if (!user) throw new AppError('Failed to create user', 500);
    log.info({ userId, email }, 'New user registered');
  } else {
    log.info({ userId: user.id, ip: 'see request log' }, 'User logged in');
  }

  const tokens = await issueTokens(user.id, user.email, user.role as 'user' | 'admin' | 'moderator');
  return { tokens, userId: user.id, isNew };
}

export async function issueTokens(
  userId: number,
  email: string,
  role: 'user' | 'admin' | 'moderator',
): Promise<AuthTokens> {
  const secret = process.env['JWT_SECRET']!;

  const accessToken = jwt.sign(
    { sub: userId, email, role } satisfies Omit<JWTPayload, 'iat' | 'exp'>,
    secret,
    { algorithm: 'HS256', expiresIn: process.env['JWT_ACCESS_EXPIRES_IN'] ?? '15m' },
  );

  const rawRefresh = crypto.randomBytes(64).toString('hex');
  const tokenHash = crypto.createHash('sha256').update(rawRefresh).digest('hex');
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

  await pool.query(
    'INSERT INTO refresh_tokens (user_id, token_hash, expires_at) VALUES (?, ?, ?)',
    [userId, tokenHash, expiresAt],
  );

  return { accessToken, refreshToken: rawRefresh, expiresIn: 900 };
}

export async function rotateRefreshToken(rawToken: string): Promise<AuthTokens> {
  const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');

  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT rt.id, rt.user_id, rt.expires_at, rt.used_at,
            u.email, u.role
     FROM refresh_tokens rt
     JOIN users u ON u.id = rt.user_id
     WHERE rt.token_hash = ?`,
    [tokenHash],
  );

  const row = rows[0] as { id: number; user_id: number; expires_at: Date; used_at: Date | null; email: string; role: string } | undefined;

  if (!row) {
    log.warn('Refresh token not found');
    throw new AppError('Invalid refresh token', 401);
  }
  if (row.used_at) {
    log.warn({ userId: row.user_id }, 'Refresh token replay detected — invalidating all tokens');
    await pool.query('DELETE FROM refresh_tokens WHERE user_id = ?', [row.user_id]);
    throw new AppError('Token replay detected', 401);
  }
  if (new Date(row.expires_at) < new Date()) {
    throw new AppError('Refresh token expired', 401);
  }

  await pool.query('UPDATE refresh_tokens SET used_at = UTC_TIMESTAMP() WHERE id = ?', [row.id]);

  return issueTokens(row.user_id, row.email, row.role as 'user' | 'admin' | 'moderator');
}

export async function logout(userId: number): Promise<void> {
  await pool.query('DELETE FROM refresh_tokens WHERE user_id = ?', [userId]);
}
