import { createMiddleware } from 'hono/factory';
import type { UserRole } from '@home-clean/shared';
import { verifyAccessToken, type AuthTokenPayload } from '../lib/jwt.ts';

export interface AppBindings {
  JWT_SECRET?: string;
  OTP_PROVIDER?: string;
  MOCK_OTP_CODE?: string;
  MSG91_AUTH_KEY?: string;
  DATABASE_URL?: string;
  GOOGLE_MAPS_API_KEY?: string;
  UPSTASH_REDIS_REST_URL?: string;
  UPSTASH_REDIS_REST_TOKEN?: string;
  RAZORPAY_KEY_ID?: string;
  RAZORPAY_KEY_SECRET?: string;
  RAZORPAY_WEBHOOK_SECRET?: string;
}

export interface AppVariables {
  auth: AuthTokenPayload;
}

export const requireAuth = (allowedRoles?: UserRole[]) =>
  createMiddleware<{ Bindings: AppBindings; Variables: AppVariables }>(async (c, next) => {
    const authHeader = c.req.header('Authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return c.json({ error: 'Unauthorized: missing Bearer token' }, 401);
    }
    const token = authHeader.slice('Bearer '.length).trim();
    let claims: AuthTokenPayload;
    try {
      claims = await verifyAccessToken(token, c.env?.JWT_SECRET ?? process.env.JWT_SECRET);
    } catch {
      return c.json({ error: 'Unauthorized: invalid or expired token' }, 401);
    }
    if (allowedRoles && !allowedRoles.includes(claims.role)) {
      return c.json({ error: 'Forbidden: insufficient role' }, 403);
    }
    c.set('auth', claims);
    await next();
  });
