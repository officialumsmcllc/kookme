/* ==============================================================
 * Created & Owned by: officialum1
 * Suite: umiskills
 * Project: InlookLive.com (Hotmail Sync Module - Hardened)
 * ============================================================== */

import fs from "fs";
import path from "path";
import { Email } from "./types";
import { encryptSecret, decryptSecret } from "./security";
import { loadLinkedAccountsMysql, upsertLinkedAccountMysql } from "./mysql-db";

export interface HotmailCredentials {
  email: string;
  refreshToken?: string;
  clientId?: string;
  ownerEmail?: string;
  ownerUserId?: string;
}

export interface LinkedHotmailAccount {
  email: string;
  refreshToken?: string;
  clientId?: string;
  ownerEmail?: string;
  ownerUserId?: string;
  recoveryEmail?: string;
  addedAt?: string;
  lastSyncTime?: number;
  status?: "connected" | "needs_token" | "error";
  lastError?: string;
}

export interface HotmailSyncResult {
  success: boolean;
  email: string;
  syncedCount: number;
  latestOtp?: string;
  latestSubject?: string;
  latestSender?: string;
  message: string;
  emails: Partial<Email>[];
}

export const DEFAULT_MICROSOFT_CLIENT_ID =
  process.env.MICROSOFT_CLIENT_ID || "";

function getLinkedAccountsFile(): string {
  const baseDir = process.env.INLOOK_DATA_DIR || path.join(process.cwd(), "data");
  return path.join(baseDir, "linked_accounts.json");
}

declare global {
  var __inlook_linked_accounts__: LinkedHotmailAccount[] | undefined;
}

function mergeAccountLists(
  base: LinkedHotmailAccount[],
  incoming: LinkedHotmailAccount[]
): LinkedHotmailAccount[] {
  const map = new Map<string, LinkedHotmailAccount>();
  for (const item of base) {
    if (item?.email) map.set(item.email.toLowerCase(), { ...item });
  }
  for (const item of incoming) {
    if (item?.email) {
      const key = item.email.toLowerCase();
      const prev = map.get(key);
      // Reject stale updates if prev has a newer lastSyncTime
      if (
        prev?.lastSyncTime &&
        item.lastSyncTime &&
        item.lastSyncTime < prev.lastSyncTime
      ) {
        continue;
      }
      map.set(key, prev ? { ...prev, ...item } : { ...item });
    }
  }
  return Array.from(map.values());
}

/**
 * Returns linked accounts metadata (never exposing raw passwords or tokens).
 * Tokens remain server-only and decrypted only when needed internally.
 */
export function getLinkedAccounts(): LinkedHotmailAccount[] {
  try {
    let merged: LinkedHotmailAccount[] = [];
    const file = getLinkedAccountsFile();
    if (fs.existsSync(file)) {
      const loaded = JSON.parse(fs.readFileSync(file, "utf-8")) as Record<string, unknown>[];
      if (Array.isArray(loaded)) {
        merged = loaded
          .filter((item) => typeof item?.email === "string")
          .map((item) => ({
            email: String(item.email).toLowerCase(),
            // Strip any legacy plaintext passwords when reading into memory
            refreshToken:
              typeof item.refreshToken === "string"
                ? decryptSecret(item.refreshToken)
                : undefined,
            clientId: typeof item.clientId === "string" ? item.clientId : undefined,
            ownerEmail: typeof item.ownerEmail === "string" ? item.ownerEmail : undefined,
            ownerUserId: typeof item.ownerUserId === "string" ? item.ownerUserId : undefined,
            recoveryEmail: typeof item.recoveryEmail === "string" ? item.recoveryEmail : undefined,
            addedAt: typeof item.addedAt === "string" ? item.addedAt : undefined,
            lastSyncTime: typeof item.lastSyncTime === "number" ? item.lastSyncTime : undefined,
            status:
              item.status === "connected" || item.status === "error"
                ? item.status
                : "needs_token",
            lastError: typeof item.lastError === "string" ? item.lastError : undefined,
          }));
      }
    }

    if (globalThis.__inlook_linked_accounts__) {
      merged = mergeAccountLists(merged, globalThis.__inlook_linked_accounts__);
    }

    return merged.map((acc) => ({
      ...acc,
      status: acc.status === "error" ? "error" : acc.refreshToken ? "connected" : "needs_token",
    }));
  } catch {
    return [];
  }
}

export async function hydrateLinkedAccountsFromMysql(): Promise<LinkedHotmailAccount[]> {
  try {
    const dbAccounts = await loadLinkedAccountsMysql();
    if (dbAccounts.length > 0) {
      const merged = mergeAccountLists(getLinkedAccounts(), dbAccounts as LinkedHotmailAccount[]);
      globalThis.__inlook_linked_accounts__ = merged;
      return merged;
    }
  } catch {
    // ignore MySQL errors when unavailable
  }
  return getLinkedAccounts();
}

export async function saveLinkedAccount(account: LinkedHotmailAccount): Promise<void> {
  const accounts = getLinkedAccounts();
  const key = account.email.trim().toLowerCase();
  const idx = accounts.findIndex((a) => a.email.toLowerCase() === key);
  const existing = idx >= 0 ? accounts[idx] : undefined;

  const updatedRecord: LinkedHotmailAccount = {
    ...existing,
    ...account,
    email: key,
    ownerEmail: existing?.ownerEmail || account.ownerEmail,
    ownerUserId: existing?.ownerUserId || account.ownerUserId,
    addedAt: account.addedAt || existing?.addedAt || new Date().toISOString(),
    lastSyncTime: Math.max(account.lastSyncTime ?? 0, existing?.lastSyncTime ?? 0) || Date.now(),
    status: account.status || (account.refreshToken ? "connected" : "needs_token"),
  };

  if (idx >= 0) accounts[idx] = updatedRecord;
  else accounts.push(updatedRecord);

  globalThis.__inlook_linked_accounts__ = accounts;

  // Persist to MySQL (encrypts refreshToken inside mysql-db)
  await upsertLinkedAccountMysql(updatedRecord).catch(() => {});

  // Persist sanitized + encrypted copy to local disk atomically
  const file = getLinkedAccountsFile();
  const dir = path.dirname(file);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  const diskRecords = accounts.map((acc) => ({
    ...acc,
    refreshToken: acc.refreshToken ? encryptSecret(acc.refreshToken) : undefined,
  }));
  const tmpFile = `${file}.tmp-${process.pid}-${Date.now()}`;
  fs.writeFileSync(tmpFile, JSON.stringify(diskRecords, null, 2), "utf-8");
  fs.renameSync(tmpFile, file);
}

export function findLinkedAccount(email: string): LinkedHotmailAccount | undefined {
  const target = (email || "").trim().toLowerCase();
  return getLinkedAccounts().find((a) => a.email.toLowerCase() === target);
}

export async function deleteLinkedAccountsForOwner(
  addresses: string[],
  ownerUserId?: string,
  ownerEmail?: string
): Promise<number> {
  const addrSet = new Set(addresses.map((a) => a.toLowerCase()));
  const emailLower = (ownerEmail || "").trim().toLowerCase();
  const current = getLinkedAccounts();
  const kept = current.filter((acc) => {
    if (addrSet.has(acc.email.toLowerCase())) return false;
    if (ownerUserId && acc.ownerUserId === ownerUserId) return false;
    if (emailLower && acc.ownerEmail?.toLowerCase() === emailLower) return false;
    return true;
  });
  const removed = current.length - kept.length;
  if (removed > 0) {
    globalThis.__inlook_linked_accounts__ = kept;
    const file = getLinkedAccountsFile();
    if (fs.existsSync(file)) {
      const dir = path.dirname(file);
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
      const diskRecords = kept.map((acc) => ({
        ...acc,
        refreshToken: acc.refreshToken ? encryptSecret(acc.refreshToken) : undefined,
      }));
      const tmpFile = `${file}.tmp-${process.pid}-${Date.now()}`;
      fs.writeFileSync(tmpFile, JSON.stringify(diskRecords, null, 2), "utf-8");
      fs.renameSync(tmpFile, file);
    }
  }
  return removed;
}

export async function autoSyncLinkedAccountIfNeeded(
  _email: string
): Promise<{ synced: boolean; warning?: string }> {
  void _email;
  // Automatic background polling of external Microsoft accounts is disabled until
  // verified per-owner OAuth consent and server-side encryption keys are configured.
  return { synced: false };
}

/**
 * Disabled: Direct password IMAP subprocess execution, bulk token automation,
 * and unverified external account linking are disabled for security.
 */
export async function syncHotmailAccount(
  _creds: HotmailCredentials
): Promise<HotmailSyncResult> {
  void _creds;
  throw new Error(
    "External Hotmail/Outlook linking and password IMAP sync are currently disabled pending verified OAuth consent and server-only encrypted token storage."
  );
}
