/* ==============================================================
 * Created & Owned by: officialum1
 * Suite: umiskills
 * Project: InlookLive.com (Admin TOTP MFA via otplib)
 * ============================================================== */

import crypto from "crypto";
import { generateSecret, generateURI, verifySync } from "otplib";
import { sha256Hex, timingSafeStringEqual } from "./security";

const MFA_ISSUER = "InlookLive.com";

export interface MfaEnrollmentBundle {
  secret: string;
  otpauthUrl: string;
  recoveryCodes: string[];
  recoveryCodeHashes: string[];
}

export function generateRecoveryCodes(count: number = 8): {
  codes: string[];
  hashes: string[];
} {
  const codes: string[] = [];
  const hashes: string[] = [];
  for (let i = 0; i < count; i++) {
    const raw = crypto.randomBytes(5).toString("hex").toUpperCase();
    const formatted = `${raw.slice(0, 5)}-${raw.slice(5, 10)}`;
    codes.push(formatted);
    hashes.push(sha256Hex(formatted));
  }
  return { codes, hashes };
}

export function generateMfaEnrollment(email: string): MfaEnrollmentBundle {
  const secret = generateSecret();
  const otpauthUrl = generateURI({
    issuer: MFA_ISSUER,
    label: email,
    secret,
  });
  const { codes, hashes } = generateRecoveryCodes(8);
  return {
    secret,
    otpauthUrl,
    recoveryCodes: codes,
    recoveryCodeHashes: hashes,
  };
}

export function verifyMfaTotp(secret: string, token: string): boolean {
  const cleaned = (token || "").replace(/\s+/g, "").trim();
  if (!secret || !/^\d{6}$/.test(cleaned)) return false;
  try {
    const result = verifySync({ secret, token: cleaned });
    return Boolean(result && result.valid);
  } catch {
    return false;
  }
}

export function consumeRecoveryCode(
  storedHashes: string[] | undefined,
  candidateCode: string
): { valid: boolean; remainingHashes: string[] } {
  if (!Array.isArray(storedHashes) || storedHashes.length === 0) {
    return { valid: false, remainingHashes: [] };
  }
  const normalized = (candidateCode || "").trim().toUpperCase();
  if (!normalized) return { valid: false, remainingHashes: storedHashes };

  const candidateHash = sha256Hex(normalized);
  let matchIndex = -1;
  for (let i = 0; i < storedHashes.length; i++) {
    if (timingSafeStringEqual(storedHashes[i], candidateHash)) {
      matchIndex = i;
      break;
    }
  }
  if (matchIndex === -1) {
    return { valid: false, remainingHashes: storedHashes };
  }
  const remainingHashes = storedHashes.filter((_, idx) => idx !== matchIndex);
  return { valid: true, remainingHashes };
}
