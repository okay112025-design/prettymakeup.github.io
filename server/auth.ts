import crypto from 'crypto';
import { NextFunction, Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { DATA_DIR } from './store.ts';

const AUTH_FILE = path.resolve(DATA_DIR, 'auth.json');
const SESSION_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours

// Ephemeral fallback secret if SESSION_SECRET env var is omitted
const SESSION_SECRET =
  process.env.SESSION_SECRET?.trim() || crypto.randomBytes(32).toString('hex');

interface StoredAuthRecord {
  email: string;
  passwordHash: string; // scrypt: saltHex:derivedHex
  createdAt: number;
}

function readStoredAuth(): StoredAuthRecord | null {
  try {
    if (!fs.existsSync(AUTH_FILE)) return null;
    const raw = fs.readFileSync(AUTH_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<StoredAuthRecord>;
    if (parsed.email && parsed.passwordHash) {
      return parsed as StoredAuthRecord;
    }
    return null;
  } catch {
    return null;
  }
}

function writeStoredAuth(record: StoredAuthRecord): void {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tmpFile = `${AUTH_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(record, null, 2), 'utf8');
  fs.renameSync(tmpFile, AUTH_FILE);
}

function hashPasswordScrypt(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPasswordScrypt(password: string, stored: string): boolean {
  const parts = stored.split(':');
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;
  const actualBuf = crypto.scryptSync(password, salt, 64);
  const expectedBuf = Buffer.from(expectedHex, 'hex');
  if (actualBuf.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(actualBuf, expectedBuf);
}

function timingSafeStringEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function getAuthConfigStatus(): {
  envManaged: boolean;
  needsSetup: boolean;
  configuredEmailHint?: string;
} {
  const envPasscode = process.env.ADMIN_PASSCODE?.trim();
  if (envPasscode) {
    return {
      envManaged: true,
      needsSetup: false,
      configuredEmailHint: process.env.ADMIN_EMAIL?.trim() || undefined,
    };
  }
  const stored = readStoredAuth();
  return {
    envManaged: false,
    needsSetup: !stored,
    configuredEmailHint: stored?.email,
  };
}

export function createSessionToken(email: string): string {
  const payload = {
    sub: email,
    exp: Date.now() + SESSION_TTL_MS,
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payloadB64)
    .digest('base64url');
  return `${payloadB64}.${sig}`;
}

export function verifySessionToken(token: string): { email: string } | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payloadB64, sigB64] = parts;
  if (!payloadB64 || !sigB64) return null;

  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payloadB64)
    .digest('base64url');

  if (!timingSafeStringEqual(sigB64, expectedSig)) return null;

  try {
    const parsed = JSON.parse(
      Buffer.from(payloadB64, 'base64url').toString('utf8')
    ) as { sub?: string; exp?: number };
    if (!parsed.sub || !parsed.exp || parsed.exp < Date.now()) {
      return null;
    }
    return { email: parsed.sub };
  } catch {
    return null;
  }
}

export function claimFirstRunAdmin(email: string, password: string): { token: string; email: string } {
  const status = getAuthConfigStatus();
  if (!status.needsSetup) {
    throw new Error('Staff account is already configured. Please sign in.');
  }
  const cleanEmail = email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    throw new Error('Please enter a valid email address.');
  }
  if (password.length < 8) {
    throw new Error('Please choose a password with at least 8 characters.');
  }

  const record: StoredAuthRecord = {
    email: cleanEmail,
    passwordHash: hashPasswordScrypt(password),
    createdAt: Date.now(),
  };
  writeStoredAuth(record);
  return {
    token: createSessionToken(cleanEmail),
    email: cleanEmail,
  };
}

export function verifyStaffLogin(email: string, password: string): { token: string; email: string } {
  const cleanEmail = email.trim().toLowerCase();
  const envPasscode = process.env.ADMIN_PASSCODE?.trim();
  const envEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();

  if (envPasscode) {
    if (envEmail && cleanEmail !== envEmail) {
      throw new Error('Incorrect email or password.');
    }
    if (!timingSafeStringEqual(password, envPasscode)) {
      throw new Error('Incorrect email or password.');
    }
    return {
      token: createSessionToken(cleanEmail || envEmail || 'staff@prettymakeup.rw'),
      email: cleanEmail || envEmail || 'staff@prettymakeup.rw',
    };
  }

  const stored = readStoredAuth();
  if (!stored) {
    throw new Error('No staff account set up yet.');
  }
  if (cleanEmail !== stored.email || !verifyPasswordScrypt(password, stored.passwordHash)) {
    throw new Error('Incorrect email or password.');
  }

  return {
    token: createSessionToken(stored.email),
    email: stored.email,
  };
}

export interface AuthenticatedRequest extends Request {
  staffEmail?: string;
}

export function requireStaffAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  const authHeader = req.headers.authorization || '';
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  if (!match) {
    res.status(401).json({ error: 'Please sign in as staff first.' });
    return;
  }

  const session = verifySessionToken(match[1].trim());
  if (!session) {
    res.status(401).json({ error: 'Your staff session expired. Please sign in again.' });
    return;
  }

  req.staffEmail = session.email;
  next();
}
