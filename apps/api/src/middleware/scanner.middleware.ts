import type { Request, Response, NextFunction } from 'express';
import { log } from '../lib/logger';

const BLOCKED_PATTERNS = [
  /\.env/i,
  /\.php$/i,
  /wp-admin/i,
  /phpinfo/i,
  /\.git\//i,
  /xmlrpc/i,
  /\/etc\/passwd/i,
  /\/proc\//i,
  /\.htaccess/i,
  /\/wp-login/i,
  /\/admin\.php/i,
  /\/config\.php/i,
];

export function scannerBlock(req: Request, res: Response, next: NextFunction): void {
  const isBlocked = BLOCKED_PATTERNS.some((p) => p.test(req.path));
  if (isBlocked) {
    log.warn({ ip: req.ip, path: req.path }, 'Scanner path blocked');
    res.status(404).end();
    return;
  }
  next();
}
