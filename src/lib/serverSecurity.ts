import crypto from 'node:crypto';
import type { User, UserRole } from '../types/index.ts';

const SCRYPT_PREFIX = 'scrypt$';
const PBKDF2_PREFIX = 'pbkdf2_sha256$';
const MAX_LOGIN_ATTEMPTS = 5;
const LOCKOUT_DURATION_MS = 30_000;
const TOKEN_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days

interface SecretGlobalState {
  __ephemeralSessionSecret?: string;
}

const globalSec = globalThis as unknown as SecretGlobalState;

function getSessionSecret(): string {
  const envSecret = process.env.SESSION_SECRET?.trim();
  if (envSecret && envSecret.length >= 16) {
    return envSecret;
  }
  const dbUrl = process.env.DATABASE_URL?.trim();
  if (dbUrl) {
    return crypto
      .createHmac('sha256', 'si-warga-serverless-session-key-v1')
      .update(dbUrl)
      .digest('hex');
  }
  if (!globalSec.__ephemeralSessionSecret) {
    globalSec.__ephemeralSessionSecret = crypto.randomBytes(32).toString('hex');
  }
  return globalSec.__ephemeralSessionSecret;
}

function timingSafeEqualStr(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function fallbackSaltedDigest(password: string, saltHex: string): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  const input = `${saltHex}:${password}`;
  for (let round = 0; round < 64; round++) {
    for (let i = 0; i < input.length; i++) {
      const ch = input.charCodeAt(i);
      h1 ^= ch ^ round;
      h1 = Math.imul(h1, 0x01000193);
      h2 = Math.imul(h2 ^ ch, 0x85ebca6b) ^ (h1 >>> 13);
    }
  }
  return `fb_sha256$${saltHex}$${(h1 >>> 0).toString(16).padStart(8, '0')}$${(h2 >>> 0).toString(16).padStart(8, '0')}`;
}

export function hashPasswordServer(plainPassword: string): string {
  const saltHex = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(plainPassword, saltHex, 64).toString('hex');
  return `${SCRYPT_PREFIX}${saltHex}$${derived}`;
}

export function verifyPasswordServer(plainPassword: string, storedHashOrPassword: string | undefined | null): boolean {
  if (!plainPassword || !storedHashOrPassword) return false;

  if (storedHashOrPassword.startsWith(SCRYPT_PREFIX)) {
    const parts = storedHashOrPassword.split('$');
    if (parts.length !== 3) return false;
    const saltHex = parts[1];
    const expectedHex = parts[2];
    const derivedHex = crypto.scryptSync(plainPassword, saltHex, 64).toString('hex');
    return timingSafeEqualStr(derivedHex, expectedHex);
  }

  if (storedHashOrPassword.startsWith(PBKDF2_PREFIX)) {
    const parts = storedHashOrPassword.split('$');
    if (parts.length !== 3) return false;
    const saltBytes = Buffer.from(parts[1], 'hex');
    const expectedHex = parts[2];
    const derivedHex = crypto.pbkdf2Sync(plainPassword, saltBytes, 100_000, 32, 'sha256').toString('hex');
    return timingSafeEqualStr(derivedHex, expectedHex);
  }

  if (storedHashOrPassword.startsWith('fb_sha256$')) {
    const parts = storedHashOrPassword.split('$');
    if (parts.length < 3) return false;
    const candidate = fallbackSaltedDigest(plainPassword, parts[1]);
    return timingSafeEqualStr(candidate, storedHashOrPassword);
  }

  // Fallback for unmigrated seed rows
  return timingSafeEqualStr(plainPassword, storedHashOrPassword);
}

export interface AuthTokenPayload {
  userId: string;
  role: UserRole;
  exp: number;
}

export function signAuthToken(userId: string, role: UserRole): string {
  const payload: AuthTokenPayload = {
    userId,
    role,
    exp: Date.now() + TOKEN_TTL_MS,
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sigB64 = crypto
    .createHmac('sha256', getSessionSecret())
    .update(payloadB64)
    .digest('base64url');
  return `${payloadB64}.${sigB64}`;
}

export function verifyAuthToken(token: string | undefined | null): AuthTokenPayload | null {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payloadB64, sigB64] = parts;
  if (!payloadB64 || !sigB64) return null;

  const expectedSig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(payloadB64)
    .digest('base64url');

  if (!timingSafeEqualStr(sigB64, expectedSig)) return null;

  try {
    const decoded = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8')) as AuthTokenPayload;
    if (!decoded || typeof decoded.userId !== 'string' || typeof decoded.exp !== 'number') {
      return null;
    }
    if (decoded.exp < Date.now()) return null;
    if (decoded.role !== 'super_admin' && decoded.role !== 'warga') return null;
    return decoded;
  } catch {
    return null;
  }
}

export function sanitizeUserForClient(user: User): User {
  const { password: _pw, passwordHash: _hash, ...safeUser } = user;
  return safeUser;
}

const attemptStore = new Map<string, { count: number; lockUntil: number }>();

export function getServerLockoutSeconds(identifier: string): number {
  const key = identifier.trim().toLowerCase() || '__global__';
  const rec = attemptStore.get(key);
  if (!rec || rec.lockUntil <= Date.now()) return 0;
  return Math.ceil((rec.lockUntil - Date.now()) / 1000);
}

export function recordServerFailedLogin(identifier: string): number {
  const key = identifier.trim().toLowerCase() || '__global__';
  const now = Date.now();
  const prev = attemptStore.get(key) || { count: 0, lockUntil: 0 };
  const nextCount = prev.lockUntil > now ? prev.count : prev.count + 1;
  const lockUntil = nextCount >= MAX_LOGIN_ATTEMPTS ? now + LOCKOUT_DURATION_MS : 0;
  attemptStore.set(key, { count: lockUntil ? 0 : nextCount, lockUntil });
  return lockUntil ? Math.ceil(LOCKOUT_DURATION_MS / 1000) : 0;
}

export function clearServerFailedLogin(identifier: string): void {
  const key = identifier.trim().toLowerCase() || '__global__';
  attemptStore.delete(key);
}

export function sanitizeServerImageUrl(url: string | undefined | null, fallback = ''): string {
  const trimmed = (url || '').trim();
  if (!trimmed) return fallback;
  if (trimmed.startsWith('/src/') || trimmed.startsWith('/assets/')) {
    return trimmed;
  }
  if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,[a-zA-Z0-9+/=]+$/i.test(trimmed)) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.href;
    }
  } catch {
    return fallback;
  }
  return fallback;
}

export function stripPrototypeKeys<T extends Record<string, unknown>>(obj: T): Record<string, unknown> {
  const clean: Record<string, unknown> = {};
  if (!obj || typeof obj !== 'object') return clean;
  for (const key of Object.keys(obj)) {
    if (key === '__proto__' || key === 'constructor' || key === 'prototype') continue;
    if (Object.prototype.hasOwnProperty.call(obj, key)) {
      clean[key] = obj[key];
    }
  }
  return clean;
}
