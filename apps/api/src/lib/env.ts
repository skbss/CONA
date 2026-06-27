import { log } from './logger';

const REQUIRED = [
  'JWT_SECRET',
  'MYSQL_HOST',
  'MYSQL_USER',
  'MYSQL_PASSWORD',
  'MYSQL_DATABASE',
  'GOOGLE_CLIENT_ID',
  'GOOGLE_CLIENT_SECRET',
  'REDIS_URL',
  'LOG_DIR',
] as const;

export function validateEnv(): void {
  const missing = REQUIRED.filter((key) => !process.env[key]);
  if (missing.length > 0) {
    log.fatal({ missing }, 'Missing required environment variables');
    process.exit(1);
  }

  const jwtSecret = process.env['JWT_SECRET']!;
  if (jwtSecret.length < 32) {
    log.fatal('JWT_SECRET must be at least 32 characters');
    process.exit(1);
  }
}
