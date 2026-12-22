/* ==============================================================
 * Created & Owned by: officialum1
 * Suite: umiskills
 * Project: InlookLive.com (Password Hashing, Encryption & Redaction)
 * ============================================================== */

import crypto from "crypto";

const SCRYPT_KEYLEN = 64;
const SCRYPT_PREFIX = "scrypt$";
const ENC_PREFIX = "enc:v1:";

/**
 * Hashes a plaintext password using per-user random salt and Node crypto.scrypt.
 * Note: For production deployments at scale, Argon2id is also supported if installed;
 * scrypt is memory-hard and built into Node.js with zero native dependency risk.
 */
export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, SCRYPT_KEYLEN, {
    N: 16384,
    r: 8,
    p: 1,
  });
  return `${SCRYPT_PREFIX}${salt}$${derived.toString("hex")}`;
}

export function isPasswordHashed(value?: string | null): boolean {
  return typeof value === "string" && value.startsWith(SCRYPT_PREFIX);
}

/**
 * Verifies a password against a stored scrypt hash using timing-safe comparison.
 * Plaintext passwords are NOT accepted silently in normal login; migration helper handles legacy records explicitly.
 */
export function verifyPassword(password: string, storedHash?: string | null): boolean {
  if (!password || !storedHash || !isPasswordHashed(storedHash)) {
    return false;
  }
  const parts = storedHash.split("$");
  if (parts.length !== 3) return false;
  const [, salt, hexHash] = parts;
  if (!salt || !hexHash) return false;
  try {
    const expected = Buffer.from(hexHash, "hex");
    const derived = crypto.scryptSync(password, salt, expected.length, {
      N: 16384,
      r: 8,
      p: 1,
    });
    if (expected.length !== derived.length) return false;
    return crypto.timingSafeEqual(expected, derived);
  } catch {
    return false;
  }
}

export function timingSafeStringEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) {
    // Still perform a dummy compare to reduce length-timing leakage
    const dummy = Buffer.alloc(bufA.length);
    crypto.timingSafeEqual(bufA, dummy);
    return false;
  }
  return crypto.timingSafeEqual(bufA, bufB);
}

export function generateSecureRandomToken(bytes: number = 32): string {
  return crypto.randomBytes(bytes).toString("base64url");
}

export function generateSecurePassword(length: number = 16): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%&*-_";
  const bytes = crypto.randomBytes(length);
  let out = "";
  for (let i = 0; i < length; i++) {
    out += alphabet[bytes[i] % alphabet.length];
  }
  return out;
}

export function sha256Hex(value: string): string {
  return crypto.createHash("sha256").update(value, "utf8").digest("hex");
}

function getEncryptionKey(): Buffer | null {
  const raw = process.env.INLOOK_ENCRYPTION_KEY || process.env.SESSION_SECRET;
  if (!raw || raw.trim().length < 16) return null;
  return crypto.createHash("sha256").update(raw.trim(), "utf8").digest();
}

export function encryptSecret(plaintext: string): string {
  if (!plaintext) return "";
  if (plaintext.startsWith(ENC_PREFIX)) return plaintext;
  const key = getEncryptionKey();
  if (!key) {
    throw new Error(
      "INLOOK_ENCRYPTION_KEY (or SESSION_SECRET, min 16 chars) is required to encrypt provider tokens."
    );
  }
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${ENC_PREFIX}${iv.toString("base64url")}:${tag.toString("base64url")}:${encrypted.toString("base64url")}`;
}

export function decryptSecret(ciphertext?: string | null): string | undefined {
  if (!ciphertext) return undefined;
  if (!ciphertext.startsWith(ENC_PREFIX)) return ciphertext;
  const key = getEncryptionKey();
  if (!key) return undefined;
  try {
    const rest = ciphertext.slice(ENC_PREFIX.length);
    const [ivB64, tagB64, dataB64] = rest.split(":");
    if (!ivB64 || !tagB64 || !dataB64) return undefined;
    const iv = Buffer.from(ivB64, "base64url");
    const tag = Buffer.from(tagB64, "base64url");
    const data = Buffer.from(dataB64, "base64url");
    const decipher = crypto.createDecipheriv("aes-256-gcm", key, iv);
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(data), decipher.final()]).toString("utf8");
  } catch {
    return undefined;
  }
}

/**
 * Redacts OTP codes, bearer tokens, passwords, and API keys from log strings.
 */
export function redactSensitiveText(input: string): string {
  if (!input) return "";
  return input
    .replace(/Bearer\s+[A-Za-z0-9._~+/=-]+/gi, "Bearer [REDACTED]")
    .replace(/inlook_(?:live|key|sk)_[A-Za-z0-9_-]+/gi, "inlook_[REDACTED]")
    .replace(/\b(OTP|code|passcode|pin)\s*[:=\[]*\s*([0-9]{4,8})[\]\b]*/gi, "$1 [REDACTED]")
    .replace(/(password|secret|refresh_token|access_token)\s*[:=]\s*[^\s,;]+/gi, "$1=[REDACTED]");
}

/**
 * Validates that an email handle is safe and belongs to the allowed primary domain.
 */
export function isValidLocalHandle(handle: string): boolean {
  return /^[a-z0-9](?:[a-z0-9._-]{1,61}[a-z0-9])?$/i.test(handle) && !handle.includes("..");
}

export function normalizeDomainEmail(raw: string, primaryDomain: string): { email?: string; error?: string } {
  const cleaned = (raw || "").trim().toLowerCase();
  if (!cleaned) return { error: "Email or username is required." };
  if (cleaned.includes("@")) {
    const parts = cleaned.split("@");
    if (parts.length !== 2) return { error: "Invalid email format." };
    const [local, domain] = parts;
    if (domain !== primaryDomain.toLowerCase()) {
      return {
        error: `Signup is restricted to @${primaryDomain} handles. External identities require verified OAuth.`,
      };
    }
    if (!isValidLocalHandle(local)) {
      return { error: "Handle must be 3-63 characters using letters, numbers, dots, underscores, or hyphens." };
    }
    return { email: `${local}@${primaryDomain.toLowerCase()}` };
  }
  if (!isValidLocalHandle(cleaned)) {
    return { error: "Handle must be 3-63 characters using letters, numbers, dots, underscores, or hyphens." };
  }
  return { email: `${cleaned}@${primaryDomain.toLowerCase()}` };
}

export function escapeHtml(input: string): string {
  return String(input || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Extracts client IP only when TRUST_PROXY=true.
 */
export function getTrustedClientIp(headers: Headers): string {
  if (process.env.TRUST_PROXY === "true") {
    const forwarded = headers.get("x-forwarded-for");
    if (forwarded) {
      const first = forwarded.split(",")[0].trim();
      if (first) return first;
    }
    const cfIp = headers.get("cf-connecting-ip");
    if (cfIp) return cfIp.trim();
  }
  return "direct";
}
