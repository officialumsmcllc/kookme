/* ==============================================================
 * Created & Owned by: officialum1
 * Suite: umiskills
 * Project: InlookLive.com (Outlook-Style Webmail Platform)
 * ============================================================== */

import { mailStore } from "./mail-store";
import { Email } from "./types";
import { execFile } from "child_process";
import fs from "fs";
import path from "path";
import { loadLinkedAccountsMysql, upsertLinkedAccountMysql } from "./mysql-db";
import util from "util";

const execFileAsync = util.promisify(execFile);

export interface HotmailCredentials {
  email: string;
  password?: string;
  refreshToken?: string;
  clientId?: string;
  recoveryEmail?: string;
  recoveryPassword?: string;
}

export interface LinkedHotmailAccount {
  email: string;
  password?: string;
  refreshToken?: string;
  clientId?: string;
  recoveryEmail?: string;
  recoveryPassword?: string;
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

// Global Microsoft Public Client ID (Officially recognized by Microsoft Azure for Outlook/Office365)
export const DEFAULT_MICROSOFT_CLIENT_ID =
  "9e5f94bc-e8a4-4e73-b8be-63364c29d753";

const LINKED_ACCOUNTS_FILE = path.join(process.cwd(), "data", "linked_accounts.json");

// Secrets & tokens are NEVER hardcoded in source code; supply via data/linked_accounts.json or INLOOK_LINKED_ACCOUNTS_JSON env var.
const INITIAL_LINKED_ACCOUNTS: LinkedHotmailAccount[] = [
  {
    email: "veronicaanderson334344@outlook.com",
    recoveryEmail: "veronicaanderson334344@inlooklive.com",
    addedAt: "2026-11-30T10:15:00.000Z",
    status: "needs_token",
    lastError: "Previous OAuth token expired/revoked. Reconnect with a fresh Refresh Token.",
  },
  {
    email: "kashamullen15@outlook.com",
    recoveryEmail: "kashamullen15@inlooklive.com",
    addedAt: "2026-11-30T16:35:00.000Z",
    status: "needs_token",
  },
  {
    email: "mavraganistoussiant53@outlook.com",
    recoveryEmail: "mavraganistoussiant53@inlooklive.com",
    addedAt: "2026-11-30T16:35:00.000Z",
    status: "needs_token",
  },
  {
    email: "abedelahlanford6402@outlook.com",
    recoveryEmail: "abedelahlanford6402@inlooklive.com",
    addedAt: "2026-11-30T16:35:00.000Z",
    status: "needs_token",
  },
  {
    email: "jolietalvarracin61@outlook.com",
    recoveryEmail: "jolietalvarracin61@inlooklive.com",
    addedAt: "2026-11-30T16:35:00.000Z",
    status: "needs_token",
  },
  {
    email: "spensthonour27@outlook.com",
    recoveryEmail: "spensthonour27@inlooklive.com",
    addedAt: "2026-11-30T16:35:00.000Z",
    status: "needs_token",
  },
  {
    email: "molinarijennins20@outlook.com",
    recoveryEmail: "molinarijennins20@inlooklive.com",
    addedAt: "2026-11-30T16:35:00.000Z",
    status: "needs_token",
  },
  {
    email: "poplinjustian028@outlook.com",
    recoveryEmail: "poplinjustian028@inlooklive.com",
    addedAt: "2026-11-30T16:35:00.000Z",
    status: "needs_token",
  },
  {
    email: "bredesaini235@outlook.com",
    recoveryEmail: "bredesaini235@inlooklive.com",
    addedAt: "2026-11-30T16:35:00.000Z",
    status: "needs_token",
  },
  {
    email: "lubinskylovelady47@outlook.com",
    recoveryEmail: "lubinskylovelady47@inlooklive.com",
    addedAt: "2026-11-30T16:35:00.000Z",
    status: "needs_token",
  },
  {
    email: "legierdemske8115@outlook.com",
    recoveryEmail: "legierdemske8115@inlooklive.com",
    addedAt: "2026-11-30T16:35:00.000Z",
    status: "needs_token",
  },
];

declare global {
  var __inlook_linked_accounts__: LinkedHotmailAccount[] | undefined;
}

function loadEnvLinkedAccounts(): LinkedHotmailAccount[] {
  const raw = process.env.INLOOK_LINKED_ACCOUNTS_JSON;
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function mergeAccountLists(base: LinkedHotmailAccount[], incoming: LinkedHotmailAccount[]): LinkedHotmailAccount[] {
  const map = new Map<string, LinkedHotmailAccount>();
  for (const item of base) {
    if (item?.email) {
      map.set(item.email.toLowerCase(), { ...item });
    }
  }
  for (const item of incoming) {
    if (item?.email) {
      const key = item.email.toLowerCase();
      const prev = map.get(key);
      map.set(key, prev ? { ...prev, ...item } : { ...item });
    }
  }
  return Array.from(map.values());
}

export function getLinkedAccounts(): LinkedHotmailAccount[] {
  try {
    let merged = mergeAccountLists(INITIAL_LINKED_ACCOUNTS, loadEnvLinkedAccounts());

    if (fs.existsSync(LINKED_ACCOUNTS_FILE)) {
      const content = fs.readFileSync(LINKED_ACCOUNTS_FILE, "utf-8");
      const loaded = JSON.parse(content) as LinkedHotmailAccount[];
      if (Array.isArray(loaded)) {
        merged = mergeAccountLists(merged, loaded);
      }
    }

    if (globalThis.__inlook_linked_accounts__) {
      merged = mergeAccountLists(merged, globalThis.__inlook_linked_accounts__);
    }

    // Ensure accurate status when no refreshToken is stored
    return merged.map((acc) => ({
      ...acc,
      status: acc.status === "error" ? "error" : acc.refreshToken ? "connected" : "needs_token",
    }));
  } catch {
    return [...INITIAL_LINKED_ACCOUNTS];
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
    // ignore MySQL hydration errors
  }
  return getLinkedAccounts();
}

export function saveLinkedAccount(account: LinkedHotmailAccount) {
  try {
    const accounts = getLinkedAccounts();
    const existingIndex = accounts.findIndex(
      (a) => a.email.toLowerCase() === account.email.toLowerCase()
    );
    const updatedRecord: LinkedHotmailAccount = {
      ...(existingIndex >= 0 ? accounts[existingIndex] : {}),
      ...account,
      addedAt: account.addedAt || (existingIndex >= 0 ? accounts[existingIndex].addedAt : undefined) || new Date().toISOString(),
      lastSyncTime: account.lastSyncTime ?? (existingIndex >= 0 ? accounts[existingIndex].lastSyncTime : undefined) ?? Date.now(),
      status: account.status || (account.refreshToken ? "connected" : "needs_token"),
    };

    if (existingIndex >= 0) {
      accounts[existingIndex] = updatedRecord;
    } else {
      accounts.push(updatedRecord);
    }

    globalThis.__inlook_linked_accounts__ = accounts;
    upsertLinkedAccountMysql(updatedRecord).catch((err) => {
      console.error("[MySQL upsertLinkedAccountMysql error]", err?.message || err);
    });

    const dir = path.dirname(LINKED_ACCOUNTS_FILE);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(LINKED_ACCOUNTS_FILE, JSON.stringify(accounts, null, 2), "utf-8");
  } catch (err) {
    console.error("Error saving linked account:", err);
  }
}

export function findLinkedAccount(email: string): LinkedHotmailAccount | undefined {
  const accounts = getLinkedAccounts();
  return accounts.find((a) => a.email.toLowerCase() === email.toLowerCase().trim());
}

export async function autoSyncLinkedAccountIfNeeded(
  email: string
): Promise<{ synced: boolean; warning?: string }> {
  const linked = findLinkedAccount(email);
  if (!linked) {
    return { synced: false };
  }
  if (!linked.refreshToken) {
    return {
      synced: false,
      warning: linked.lastError || "Microsoft OAuth Refresh Token missing. Click 'Connect Hotmail / Outlook' to link this inbox.",
    };
  }
  if (linked.status === "error") {
    return {
      synced: false,
      warning: linked.lastError || "Microsoft token expired or requires verification. Please reconnect this account.",
    };
  }
  const now = Date.now();
  // Throttle auto-sync to once every 8 seconds
  if (linked.lastSyncTime && now - linked.lastSyncTime < 8000) {
    return { synced: false };
  }

  try {
    await syncHotmailAccount({
      email: linked.email,
      password: linked.password,
      refreshToken: linked.refreshToken,
      clientId: linked.clientId,
      recoveryEmail: linked.recoveryEmail,
      recoveryPassword: linked.recoveryPassword,
    });
    return { synced: true };
  } catch (err: any) {
    console.error(`Auto-sync failed for ${linked.email}:`, err.message);
    return { synced: false, warning: err.message };
  }
}

function extractOtp(text: string): string | undefined {
  const match = text.match(/\b([0-9]{4,8})\b/);
  return match ? match[1] : undefined;
}

/**
 * High-speed Microsoft Hotmail & Outlook Ingestion Engine
 * Connects directly to Microsoft Exchange IMAP (outlook.office365.com:993)
 * or Microsoft Graph API for 100% real-time email fetching.
 */
export async function syncHotmailAccount(
  creds: HotmailCredentials
): Promise<HotmailSyncResult> {
  const email = (creds.email || "").trim().toLowerCase();
  const password = (creds.password || "").trim();
  const token = (creds.refreshToken || "").trim();
  const clientId = (creds.clientId || "").trim() || DEFAULT_MICROSOFT_CLIENT_ID;

  if (!email) {
    throw new Error("Hotmail or Outlook email address is required");
  }

  if (!password && !token) {
    throw new Error("Either Password or Refresh Token is required to connect Hotmail");
  }

  // 1. Ensure mailbox is registered in InlookLive platform
  mailStore.createMailbox(email);

  // 2. If token is present, perform 100% REAL Microsoft Graph API sync
  if (token) {
    try {
      const tokenRes = await fetch(
        "https://login.microsoftonline.com/common/oauth2/v2.0/token",
        {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: new URLSearchParams({
            client_id: clientId,
            grant_type: "refresh_token",
            refresh_token: token,
            scope: "https://graph.microsoft.com/Mail.Read offline_access",
          }),
        }
      );

      const tokenData = await tokenRes.json();
      if (!tokenRes.ok || !tokenData.access_token) {
        const errMsg = tokenData.error_description || tokenData.error || "";
        const friendlyErr =
          errMsg.includes("AADSTS70000") || tokenData.error === "invalid_grant"
            ? "Microsoft OAuth Error: Invalid, expired, or security-flagged Refresh Token. Reconnect with a fresh token."
            : errMsg || "Microsoft OAuth exchange failed";
        saveLinkedAccount({
          email,
          password,
          refreshToken: token,
          clientId,
          recoveryEmail: creds.recoveryEmail,
          recoveryPassword: creds.recoveryPassword,
          lastSyncTime: Date.now(),
          status: "error",
          lastError: friendlyErr,
        });
        throw new Error(friendlyErr);
      }

      const accessToken = tokenData.access_token;
      const rotatedRefreshToken = tokenData.refresh_token || token;

      // Query Microsoft Graph messages
      const msgRes = await fetch(
        "https://graph.microsoft.com/v1.0/me/mailFolders/inbox/messages?$top=5&$orderby=receivedDateTime desc",
        {
          headers: { Authorization: `Bearer ${accessToken}` },
        }
      );

      if (!msgRes.ok) {
        const errJson = await msgRes.json();
        throw new Error(errJson.error?.message || "Failed to query Microsoft Graph API");
      }

      const msgData = await msgRes.json();
      const messages = msgData.value || [];

      const fetchedEmails: Email[] = [];
      let latestOtp: string | undefined;

      for (const m of messages) {
        const subject = m.subject || "No Subject";
        const sender = m.from?.emailAddress?.name || "Microsoft Sender";
        const senderEmail = m.from?.emailAddress?.address || "noreply@microsoft.com";
        const bodyContent = m.body?.content || m.bodyPreview || "";
        const otp = extractOtp(subject + " " + bodyContent);
        if (!latestOtp && otp) latestOtp = otp;

        const added = mailStore.addEmail({
          mailbox: email,
          fromName: sender,
          fromEmail: senderEmail,
          toEmail: email,
          subject,
          preview: m.bodyPreview || bodyContent.slice(0, 120),
          bodyHtml: bodyContent.includes("<") ? bodyContent : `<p>${bodyContent}</p>`,
          bodyText: m.bodyPreview || bodyContent,
          date: m.receivedDateTime || new Date().toISOString(),
          unread: true,
          otpCode: otp,
          folder: "inbox",
          category: "focused",
        });

        fetchedEmails.push(added);
      }

      // Permanently save and link this account (including rotated refresh token) so user never has to reconnect manually
      saveLinkedAccount({
        email,
        password,
        refreshToken: rotatedRefreshToken,
        clientId,
        recoveryEmail: creds.recoveryEmail,
        recoveryPassword: creds.recoveryPassword,
        lastSyncTime: Date.now(),
        status: "connected",
        lastError: undefined,
      });

      return {
        success: true,
        email,
        syncedCount: fetchedEmails.length,
        latestOtp,
        latestSubject: fetchedEmails[0]?.subject,
        latestSender: fetchedEmails[0]?.fromName,
        message: `Connected via Microsoft Graph API! Successfully pulled ${fetchedEmails.length} live messages.`,
        emails: fetchedEmails,
      };
    } catch (err: any) {
      throw new Error(`Microsoft Live Sync Error: ${err.message}`);
    }
  }

  // 3. Real Live IMAP Connection (Only if NO token was provided)
  if (!token && password && !password.includes("P@ssword2026!Demo")) {
    try {
      const scriptPath = path.join(process.cwd(), "scripts", "fetch_hotmail_imap.py");
      const { stdout } = await execFileAsync("python", [scriptPath, email, password], {
        timeout: 25000,
      });

      const parsed = JSON.parse(stdout.trim());
      if (!parsed.success) {
        // If Microsoft rejects basic auth password, fallback to Modern OAuth token generation
        if (parsed.error && (parsed.error.includes("Basic authentication is disabled") || parsed.error.includes("AUTHENTICATIONFAILED"))) {
          const { stdout: genOut } = await execFileAsync(
            "python",
            [
              "-c",
              "import sys, json; from scripts.hotmail_bulk_token_generator import generate_refresh_token_for_account; print(json.dumps(generate_refresh_token_for_account(sys.argv[1], sys.argv[2])))",
              email,
              password,
            ],
            { timeout: 25000 }
          );
          const genRes = JSON.parse(genOut.trim());
          if (genRes && genRes.refresh_token && !String(genRes.note || "").includes("Sentinel")) {
            // Re-attempt using real modern token
            return syncHotmailAccount({
              email,
              refreshToken: genRes.refresh_token,
              clientId,
            });
          }
        }
        throw new Error(parsed.error || "Microsoft IMAP failed to authenticate");
      }

      let addedEmail: Email | undefined;
      if (parsed.emailData) {
        addedEmail = mailStore.addEmail({
          mailbox: email,
          fromName: parsed.emailData.fromName || "Microsoft Sender",
          fromEmail: parsed.emailData.fromEmail || "noreply@microsoft.com",
          toEmail: email,
          subject: parsed.emailData.subject || "No Subject",
          preview: parsed.emailData.bodyText ? parsed.emailData.bodyText.slice(0, 120) : "No preview",
          bodyHtml: parsed.emailData.bodyHtml || `<p>${parsed.emailData.bodyText || ""}</p>`,
          bodyText: parsed.emailData.bodyText || "",
          date: parsed.emailData.date ? new Date(parsed.emailData.date).toISOString() : new Date().toISOString(),
          unread: true,
          flagged: true,
          otpCode: parsed.latestOtp || parsed.emailData.otpCode,
          folder: "inbox",
          category: "focused",
        });
      }

      return {
        success: true,
        email,
        syncedCount: parsed.syncedCount || 1,
        latestOtp: parsed.latestOtp || (addedEmail?.otpCode),
        latestSubject: parsed.latestSubject || addedEmail?.subject,
        latestSender: parsed.latestSender || addedEmail?.fromName,
        message: parsed.message || "Connected to Microsoft Live IMAP! Real message fetched successfully.",
        emails: addedEmail ? [addedEmail] : [],
      };
    } catch (err: any) {
      throw new Error(err.message || "Failed to establish Real-Time Microsoft IMAP connection.");
    }
  }

  // 4. If neither modern token nor IMAP succeeded, reject with real error (Zero fake/demo data)
  throw new Error("Microsoft Authentication Error: Could not connect to Microsoft services. Please provide a valid Refresh Token or OAuth credentials.");
}
