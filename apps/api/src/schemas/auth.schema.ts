import { z } from 'zod';

export const GoogleAuthSchema = z.object({
  idToken: z.string().min(1).max(4096),
});

export const RefreshSchema = z.object({
  refreshToken: z.string().min(1).max(512),
});
