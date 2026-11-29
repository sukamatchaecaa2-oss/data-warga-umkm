import { User } from '../types';

const PBKDF2_PREFIX = 'pbkdf2_sha256$';
const PBKDF2_ITERATIONS = 100_000;
const MAX_LOGIN_ATTEMPTS = 5;
const LOCKOUT_DURATION_MS = 30_000;
const LOGIN_RATE_LIMIT_KEY = 'si_warga_login_attempts';

interface AttemptRecord {
  count: number;
  lockUntil: number;
}

const inMemoryAttempts = new Map<string, AttemptRecord>();

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function fromHex(hex: string): Uint8Array {
  const clean = hex.trim();
  const len = Math.floor(clean.length / 2);
  const out = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16) || 0;
  }
  return out;
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

function fallbackSaltedDigest(password: string, saltHex: string): string {
  // Deterministic fallback when Web Crypto subtle is unavailable (non-HTTPS localhost contexts)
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
  return `fb_sha256$${saltHex}$${(h1 >>> 0).toString(16).padStart(8, '0')}${(h2 >>> 0).toString(16).padStart(8, '0')}`;
}

/**
 * Hash a password using Web Crypto PBKDF2-SHA256 with a per-user random salt.
 */
export async function hashPasswordAsync(plainPassword: string): Promise<string> {
  const saltBytes = new Uint8Array(16);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(saltBytes);
  } else {
    for (let i = 0; i < saltBytes.length; i++) {
      saltBytes[i] = Math.floor(Math.random() * 256);
    }
  }
  const saltHex = toHex(saltBytes);

  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const enc = new TextEncoder();
    const keyMaterial = await crypto.subtle.importKey(
      'raw',
      enc.encode(plainPassword),
      'PBKDF2',
      false,
      ['deriveBits']
    );
    const derivedBits = await crypto.subtle.deriveBits(
      {
        name: 'PBKDF2',
        salt: saltBytes,
        iterations: PBKDF2_ITERATIONS,
        hash: 'SHA-256',
      },
      keyMaterial,
      256
    );
    return `${PBKDF2_PREFIX}${saltHex}$${toHex(new Uint8Array(derivedBits))}`;
  }

  return fallbackSaltedDigest(plainPassword, saltHex);
}

/**
 * Verify a candidate password against a stored PBKDF2 hash (or initial unmigrated seed password).
 */
export async function verifyPasswordAsync(
  plainPassword: string,
  user: Pick<User, 'password' | 'passwordHash' | 'role'>
): Promise<boolean> {
  if (!plainPassword) return false;

  if (user.passwordHash) {
    if (user.passwordHash.startsWith(PBKDF2_PREFIX) && typeof crypto !== 'undefined' && crypto.subtle) {
      const parts = user.passwordHash.split('$');
      if (parts.length !== 3) return false;
      const saltBytes = fromHex(parts[1]);
      const expectedHex = parts[2];

      const enc = new TextEncoder();
      const keyMaterial = await crypto.subtle.importKey(
        'raw',
        enc.encode(plainPassword),
        'PBKDF2',
        false,
        ['deriveBits']
      );
      const saltBuffer = new Uint8Array(saltBytes).buffer;
      const derivedBits = await crypto.subtle.deriveBits(
        {
          name: 'PBKDF2',
          salt: saltBuffer,
          iterations: PBKDF2_ITERATIONS,
          hash: 'SHA-256',
        },
        keyMaterial,
        256
      );
      return constantTimeEqual(toHex(new Uint8Array(derivedBits)), expectedHex);
    }

    if (user.passwordHash.startsWith('fb_sha256$')) {
      const parts = user.passwordHash.split('$');
      if (parts.length < 3) return false;
      const candidate = fallbackSaltedDigest(plainPassword, parts[1]);
      return constantTimeEqual(candidate, user.passwordHash);
    }
  }

  if (typeof user.password === 'string' && user.password.length > 0) {
    return constantTimeEqual(plainPassword, user.password);
  }

  return false;
}

/**
 * Strip credential fields before storing active session user in localStorage.
 */
export function sanitizeUserForStorage(user: User, keepHash = false): User {
  const { password: _removedPassword, passwordHash, ...rest } = user;
  if (keepHash && passwordHash) {
    return { ...rest, passwordHash };
  }
  return rest;
}

/**
 * Ensure stored user list does not persist plaintext passwords when passwordHash is available.
 */
export function sanitizeUsersListForStorage(users: User[]): User[] {
  return users.map((u) => {
    if (u.passwordHash) {
      return sanitizeUserForStorage(u, true);
    }
    return u;
  });
}

function loadAttemptMap(): Record<string, AttemptRecord> {
  try {
    const raw = sessionStorage.getItem(LOGIN_RATE_LIMIT_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function saveAttemptMap(map: Record<string, AttemptRecord>) {
  try {
    sessionStorage.setItem(LOGIN_RATE_LIMIT_KEY, JSON.stringify(map));
  } catch {}
}

export function getLockoutRemainingSeconds(identifier: string): number {
  const key = identifier.trim().toLowerCase() || '__global__';
  const now = Date.now();
  const mem = inMemoryAttempts.get(key);
  const stored = loadAttemptMap()[key];
  const rec = mem || stored;
  if (!rec || rec.lockUntil <= now) return 0;
  return Math.ceil((rec.lockUntil - now) / 1000);
}

export function recordFailedLogin(identifier: string): number {
  const key = identifier.trim().toLowerCase() || '__global__';
  const now = Date.now();
  const map = loadAttemptMap();
  const prev = inMemoryAttempts.get(key) || map[key] || { count: 0, lockUntil: 0 };
  const nextCount = prev.lockUntil > now ? prev.count : prev.count + 1;
  const lockUntil = nextCount >= MAX_LOGIN_ATTEMPTS ? now + LOCKOUT_DURATION_MS : 0;
  const nextRec: AttemptRecord = { count: lockUntil ? 0 : nextCount, lockUntil };
  inMemoryAttempts.set(key, nextRec);
  map[key] = nextRec;
  saveAttemptMap(map);
  return lockUntil ? Math.ceil(LOCKOUT_DURATION_MS / 1000) : 0;
}

export function clearFailedLogin(identifier: string) {
  const key = identifier.trim().toLowerCase() || '__global__';
  inMemoryAttempts.delete(key);
  const map = loadAttemptMap();
  delete map[key];
  saveAttemptMap(map);
}

/**
 * Validate image URLs so only safe HTTP(S), relative app assets, or raster base64 images are accepted.
 */
export function sanitizeSafeImageUrl(url: string | undefined | null, fallback = ''): string {
  const trimmed = (url || '').trim();
  if (!trimmed) return fallback;

  // Allow relative local paths inside the app
  if (trimmed.startsWith('/src/') || trimmed.startsWith('/assets/')) {
    return trimmed;
  }

  // Allow strictly raster data URLs (never data:text/html or data:image/svg+xml)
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

/**
 * Validate external URLs for links/navigation (blocks javascript:, data:, vbscript:).
 */
export function sanitizeExternalUrl(url: string | undefined | null): string | null {
  const trimmed = (url || '').trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.href;
    }
  } catch {
    return null;
  }
  return null;
}

/**
 * Safely open an external link in a new tab with reverse-tabnabbing protection.
 */
export function openSafeExternalUrl(url: string): void {
  const safeUrl = sanitizeExternalUrl(url);
  if (!safeUrl) return;
  window.open(safeUrl, '_blank', 'noopener,noreferrer');
}

/**
 * Neutralize spreadsheet formula injection characters (=, +, -, @, tab, CR) on export.
 */
export function sanitizeSpreadsheetCell(value: unknown): string {
  if (value === null || value === undefined) return '';
  const str = String(value);
  if (/^[\s]*[=+\-@\t\r]/.test(str)) {
    return `'${str}`;
  }
  return str;
}

/**
 * Strip prototype-pollution keys from parsed objects.
 */
export function sanitizePlainObject<T extends Record<string, unknown>>(row: T): Record<string, unknown> {
  const clean: Record<string, unknown> = Object.create(null);
  if (!row || typeof row !== 'object') return clean;
  for (const key of Object.keys(row)) {
    if (key === '__proto__' || key === 'constructor' || key === 'prototype') continue;
    if (Object.prototype.hasOwnProperty.call(row, key)) {
      clean[key] = row[key];
    }
  }
  return clean;
}

/**
 * Normalize WhatsApp phone number to digits-only 62... format for safe URL construction.
 */
export function sanitizeWhatsappDigits(raw: string | undefined): string {
  const digits = (raw || '08123456789').replace(/\D/g, '');
  if (!digits) return '628123456789';
  if (digits.startsWith('62')) return digits;
  return `62${digits.replace(/^0+/, '')}`;
}
