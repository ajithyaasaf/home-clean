import { SignJWT, jwtVerify } from 'jose';
import type { UserRole } from '@home-clean/shared';

export interface AuthTokenPayload {
  sub: string;
  phone: string;
  role: UserRole;
  name: string;
}

const DEFAULT_DEV_SECRET = 'home-clean-dev-jwt-secret-change-in-production-32chars';

function getKey(secret?: string): Uint8Array {
  return new TextEncoder().encode(secret || DEFAULT_DEV_SECRET);
}

export async function signAccessToken(
  payload: AuthTokenPayload,
  secret?: string
): Promise<string> {
  return new SignJWT({
    phone: payload.phone,
    role: payload.role,
    name: payload.name,
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(payload.sub)
    .setIssuedAt()
    .setExpirationTime('30d')
    .sign(getKey(secret));
}

export async function verifyAccessToken(
  token: string,
  secret?: string
): Promise<AuthTokenPayload> {
  const { payload } = await jwtVerify(token, getKey(secret));
  if (!payload.sub || typeof payload.phone !== 'string' || typeof payload.role !== 'string') {
    throw new Error('Malformed token claims');
  }
  return {
    sub: payload.sub,
    phone: payload.phone,
    role: payload.role as UserRole,
    name: typeof payload.name === 'string' ? payload.name : 'User',
  };
}
