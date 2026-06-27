export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

export interface GoogleAuthRequest {
  idToken: string;
}

export interface RefreshRequest {
  refreshToken: string;
}

export interface JWTPayload {
  sub: number;
  email: string;
  role: UserRole;
  iat: number;
  exp: number;
}

export type UserRole = 'user' | 'admin' | 'moderator';
