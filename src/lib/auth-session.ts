/* ==============================================================
 * Created & Owned by: officialum1
 * Suite: umiskills
 * Project: InlookLive.com (Server Session & Authorization Layer)
 * ============================================================== */

import crypto from "crypto";
import fs from "fs";
import path from "path";
import os from "os";
import { NextRequest, NextResponse } from "next/server";
import { sha256Hex, timingSafeStringEqual, getTrustedClientIp } from "./security";
import { getSettingMysql } from "./mysql-db";

export const SESSION_COOKIE_NAME = "inlook_session";
export const ADMIN_SESSION_TTL_MS = 2 * 60 * 60 * 1000; // 2 hours
export const USER_SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

export interface SessionRecord {
  tokenHash: string;
  userId: string;
  email: string;
  role: "user" | "admin";
  createdAt: string;
  expiresAt: number;
  revokedAt?: number;
}

export interface StoredApiKey {
  id: string;
  label: string;
  keyHash: string;
  keyPreview: string;
  scopes: string[];
  ownerUserId?: string;
  ownerEmail?: string;
  allowedMailboxes?: string[];
  createdAt: string;
  revokedAt?: string;
}

export interface AuthContext {
  authenticated: boolean;
  type: "session" | "api_key" | "worker" | "none";
  userId?: string;
  email?: string;
  role?: "user" | "admin";
  scopes: string[];
  allowedMailboxes?: string[];
  sessionTokenHash?: string;
}

function getSessionsFile(): string {
  const baseDir =
    process.env.INLOOK_DATA_DIR ||
    (process.cwd().includes("hbuilds")
      ? path.join(os.homedir(), ".inlooklive_data")
      : path.join(process.cwd(), "data"));
  return path.join(baseDir, "sessions.json");
}

declare global {
  var __inlook_sessions__: Map<string, SessionRecord> | undefined;
  var __inlook_rate_limits__: Map<string, { count: number; resetAt: number }> | undefined;
}

function getSessionMap(): Map<string, SessionRecord> {
  if (!globalThis.__inlook_sessions__) {
    const map = new Map<string, SessionRecord>();
    const sessionsFile = getSessionsFile();
    try {
      if (fs.existsSync(sessionsFile)) {
        const parsed = JSON.parse(fs.readFileSync(sessionsFile, "utf-8"));
        if (Array.isArray(parsed)) {
          const now = Date.now();
          for (const rec of parsed as SessionRecord[]) {
            if (rec && rec.tokenHash && !rec.revokedAt && rec.expiresAt > now) {
              map.set(rec.tokenHash, rec);
            }
          }
        }
      }
    } catch {
      // start with empty session store
    }
    globalThis.__inlook_sessions__ = map;
  }
  return globalThis.__inlook_sessions__;
}

export function resetSessionsForTesting(): void {
  globalThis.__inlook_sessions__ = undefined;
}

function persistSessions(): void {
  const map = getSessionMap();
  const sessionsFile = getSessionsFile();
  const dir = path.dirname(sessionsFile);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  const tmpFile = `${sessionsFile}.tmp-${process.pid}-${Date.now()}`;
  const active = Array.from(map.values()).filter((s) => !s.revokedAt && s.expiresAt > Date.now());
  fs.writeFileSync(tmpFile, JSON.stringify(active), "utf-8");
  fs.renameSync(tmpFile, sessionsFile);
}

export function createSession(user: { id: string; email: string; role: "user" | "admin" }): {
  token: string;
  record: SessionRecord;
} {
  const rawToken = crypto.randomBytes(32).toString("base64url");
  const tokenHash = sha256Hex(rawToken);
  const ttl = user.role === "admin" ? ADMIN_SESSION_TTL_MS : USER_SESSION_TTL_MS;
  const record: SessionRecord = {
    tokenHash,
    userId: user.id,
    email: user.email.toLowerCase(),
    role: user.role,
    createdAt: new Date().toISOString(),
    expiresAt: Date.now() + ttl,
  };
  const map = getSessionMap();
  map.set(tokenHash, record);
  persistSessions();
  return { token: rawToken, record };
}

export function getSessionByRawToken(rawToken?: string | null): SessionRecord | null {
  if (!rawToken) return null;
  const tokenHash = sha256Hex(rawToken);
  const map = getSessionMap();
  const rec = map.get(tokenHash);
  if (!rec) return null;
  if (rec.revokedAt || rec.expiresAt <= Date.now()) {
    map.delete(tokenHash);
    try {
      persistSessions();
    } catch {
      // ignore cleanup write failure
    }
    return null;
  }
  return rec;
}

export function revokeSessionByRawToken(rawToken?: string | null): boolean {
  if (!rawToken) return false;
  const tokenHash = sha256Hex(rawToken);
  const map = getSessionMap();
  const existed = map.delete(tokenHash);
  if (existed) {
    try {
      persistSessions();
    } catch {
      // ignore
    }
  }
  return existed;
}

export function revokeAllUserSessions(userId: string, exceptTokenHash?: string): number {
  const map = getSessionMap();
  let removed = 0;
  for (const [key, rec] of map.entries()) {
    if (rec.userId === userId && key !== exceptTokenHash) {
      map.delete(key);
      removed++;
    }
  }
  if (removed > 0) {
    try {
      persistSessions();
    } catch {
      // ignore
    }
  }
  return removed;
}

export function setSessionCookie(response: NextResponse, token: string, role: "user" | "admin"): void {
  const maxAgeSec = Math.floor((role === "admin" ? ADMIN_SESSION_TTL_MS : USER_SESSION_TTL_MS) / 1000);
  response.cookies.set({
    name: SESSION_COOKIE_NAME,
    value: token,
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production" && process.env.INLOOK_INSECURE_LOCAL !== "true",
    path: "/",
    maxAge: maxAgeSec,
  });
}

export function clearSessionCookie(response: NextResponse): void {
  response.cookies.set({
    name: SESSION_COOKIE_NAME,
    value: "",
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production" && process.env.INLOOK_INSECURE_LOCAL !== "true",
    path: "/",
    maxAge: 0,
  });
}

/**
 * Simple sliding-window in-memory rate limiter for auth endpoints.
 */
export function checkRateLimit(key: string, maxAttempts: number, windowMs: number): boolean {
  if (!globalThis.__inlook_rate_limits__) {
    globalThis.__inlook_rate_limits__ = new Map();
  }
  const map = globalThis.__inlook_rate_limits__;
  const now = Date.now();
  const entry = map.get(key);
  if (!entry || entry.resetAt <= now) {
    map.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (entry.count >= maxAttempts) {
    return false;
  }
  entry.count += 1;
  return true;
}

export async function isClientIpBlocked(request: NextRequest): Promise<boolean> {
  const ip = getTrustedClientIp(request.headers);
  if (ip === "direct") return false;
  try {
    const blocked = (await getSettingMysql<string[]>("blocked_ips")) || [];
    return blocked.includes(ip);
  } catch {
    return false;
  }
}

export async function verifyScopedApiKey(rawKey?: string | null, requiredScope?: string): Promise<StoredApiKey | null> {
  if (!rawKey) return null;
  const cleaned = rawKey.replace(/^Bearer\s+/i, "").trim();
  if (!cleaned) return null;

  // Check env-configured static API key only if explicitly set (never hardcoded fallback!)
  const envKey = (process.env.INLOOK_API_KEY || "").trim();
  if (envKey && timingSafeStringEqual(cleaned, envKey)) {
    const envAllowed = (process.env.INLOOK_API_KEY_MAILBOXES || "")
      .split(",")
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);
    return {
      id: "env_primary",
      label: "Environment API Key",
      keyHash: sha256Hex(envKey),
      keyPreview: "env_key",
      scopes: ["mailboxes:read", "mailboxes:write", "otp:read", "emails:read"],
      allowedMailboxes: envAllowed.length > 0 ? envAllowed : undefined,
      createdAt: "",
    };
  }

  try {
    const keys = (await getSettingMysql<StoredApiKey[]>("api_keys")) || [];
    const candidateHash = sha256Hex(cleaned);
    for (const k of keys) {
      if (k.revokedAt) continue;
      if (!k.keyHash) continue;
      if (timingSafeStringEqual(candidateHash, k.keyHash)) {
        if (!requiredScope || (Array.isArray(k.scopes) && k.scopes.includes(requiredScope))) {
          return k;
        }
      }
    }
  } catch {
    return null;
  }
  return null;
}

export function verifyWorkerSecret(request: NextRequest): boolean {
  const expected = (process.env.INLOOK_WORKER_SECRET || "").trim();
  if (!expected) return false;
  const provided =
    request.headers.get("x-inlook-worker-secret") ||
    request.headers.get("x-inlook-api-key") ||
    "";
  if (!provided) return false;
  return timingSafeStringEqual(provided.trim(), expected);
}

/**
 * Resolves the verified caller identity strictly from HttpOnly session cookie,
 * scoped hashed API key, or inbound worker secret.
 * Never trusts Referer, x-inlook-user, or query parameters for authentication.
 */
export async function resolveAuthContext(
  request: NextRequest,
  options?: { requiredApiScope?: string }
): Promise<AuthContext> {
  const sessionCookie = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = getSessionByRawToken(sessionCookie);
  if (session) {
    return {
      authenticated: true,
      type: "session",
      userId: session.userId,
      email: session.email,
      role: session.role,
      scopes: session.role === "admin" ? ["*"] : ["user:self"],
      sessionTokenHash: session.tokenHash,
    };
  }

  const apiHeader =
    request.headers.get("x-inlook-api-key") || request.headers.get("authorization");
  if (apiHeader) {
    const keyRecord = await verifyScopedApiKey(apiHeader, options?.requiredApiScope);
    if (keyRecord) {
      return {
        authenticated: true,
        type: "api_key",
        userId: keyRecord.ownerUserId,
        email: keyRecord.ownerEmail,
        scopes: keyRecord.scopes,
        allowedMailboxes: keyRecord.allowedMailboxes,
      };
    }
  }

  return {
    authenticated: false,
    type: "none",
    scopes: [],
  };
}

/**
 * Enforces explicit owner / allowedMailboxes grants for scoped API keys.
 * A key without allowedMailboxes AND without owner binding is denied by default (fail closed).
 */
export function canApiKeyAccessMailbox(
  auth: AuthContext,
  mailboxAddress: string,
  ownerCheck?: (addr: string) => boolean
): boolean {
  if (auth.type !== "api_key") return false;
  const target = (mailboxAddress || "").trim().toLowerCase();
  if (!target || !target.includes("@")) return false;
  if (Array.isArray(auth.allowedMailboxes) && auth.allowedMailboxes.length > 0) {
    return auth.allowedMailboxes.map((m) => m.toLowerCase()).includes(target);
  }
  if ((auth.userId || auth.email) && ownerCheck) {
    return ownerCheck(target);
  }
  return false;
}
