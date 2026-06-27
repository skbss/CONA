import pino from 'pino';
import path from 'path';
import fs from 'fs';

const LOG_DIR = process.env['LOG_DIR'] ?? '/tmp/cona-logs';

if (!fs.existsSync(LOG_DIR)) {
  fs.mkdirSync(LOG_DIR, { recursive: true });
}

const streams: pino.StreamEntry[] = [
  { stream: process.stdout },
  {
    stream: pino.destination({
      dest: path.join(LOG_DIR, 'api-combined.log'),
      sync: false,
    }),
  },
];

export const log = pino(
  {
    level: process.env['NODE_ENV'] === 'production' ? 'info' : 'debug',
    timestamp: pino.stdTimeFunctions.isoTime,
    base: { service: 'cona-api' },
    redact: {
      paths: ['req.headers.authorization', '*.password', '*.token', '*.secret'],
      censor: '[REDACTED]',
    },
  },
  pino.multistream(streams),
);
