/* ==============================================================
 * Created & Owned by: officialum1
 * Suite: umiskills
 * Project: InlookMail.com (Outlook-Style Webmail Platform)
 * ============================================================== */

import { mailStore } from "./mail-store";
import { Email } from "./types";
import { execFile } from "child_process";
import fs from "fs";
import path from "path";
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
  status?: "connected" | "error";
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

const INITIAL_LINKED_ACCOUNTS: LinkedHotmailAccount[] = [
  {
    email: "veronicaanderson334344@outlook.com",
    refreshToken: "M.C555_BAY.0.U.MsaArtifacts.-CmbgyxCKCZLbcmSQKT77JxEleqO4f*qlr34ppeIftuazPq!VOJ4LwxpoVIkP8xwnfz5J!MHSr4uc57iP!*ECK6rgjRx!t*YEFUGMF9wKO5Gk0HbEGk3A1dezjNjskQQkDhwjaidbJ4N1VenoiPdTGgeBv8jpSNwyphkpWKxQpKI1J1TllcOTF1qk9nV7InNg*2KwwFpwewyy03fFOEgG!OzZNdQY*LtVDF21AyuOHk2S5WspEIvBUVupmMIJ65S69C88nXY0wtEv*mYDleSdHQiYyd3Qpm4FajRRHYhhQAIqND6Bd*0w91hE*FArRCabPjcyiBh7f8CQ1qs52gJN*6NRksnurgnbGKbrmPfL53vJwsCW1YQCeoNX8G!TQdM!jHodjc5c1cmR5X6Dxx!Ul4E$",
    recoveryEmail: "veronicaanderson334344@inlooklive.com",
    recoveryPassword: "unowak729547",
    addedAt: "2026-11-30T10:15:00.000Z",
    status: "connected",
  },
  {
    email: "kashamullen15@outlook.com",
    password: "qfyesj4512",
    recoveryEmail: "kashamullen15@inlooklive.com",
    recoveryPassword: "qfyesj4512",
    addedAt: "2026-11-30T16:35:00.000Z",
    status: "connected",
  },
  {
    email: "mavraganistoussiant53@outlook.com",
    password: "lejkso6566",
    recoveryEmail: "mavraganistoussiant53@inlooklive.com",
    recoveryPassword: "lejkso6566",
    addedAt: "2026-11-30T16:35:00.000Z",
    status: "connected",
  },
  {
    email: "abedelahlanford6402@outlook.com",
    password: "pvtikw6395",
    recoveryEmail: "abedelahlanford6402@inlooklive.com",
    recoveryPassword: "pvtikw6395",
    addedAt: "2026-11-30T16:35:00.000Z",
    status: "connected",
  },
  {
    email: "jolietalvarracin61@outlook.com",
    password: "crdqieg8428",
    recoveryEmail: "jolietalvarracin61@inlooklive.com",
    recoveryPassword: "crdqieg8428",
    addedAt: "2026-11-30T16:35:00.000Z",
    status: "connected",
  },
  {
    email: "spensthonour27@outlook.com",
    password: "fshvon4697",
    recoveryEmail: "spensthonour27@inlooklive.com",
    recoveryPassword: "fshvon4697",
    addedAt: "2026-11-30T16:35:00.000Z",
    status: "connected",
  },
  {
    email: "molinarijennins20@outlook.com",
    password: "yzavgmp4188",
    recoveryEmail: "molinarijennins20@inlooklive.com",
    recoveryPassword: "yzavgmp4188",
    addedAt: "2026-11-30T16:35:00.000Z",
    status: "connected",
  },
  {
    email: "poplinjustian028@outlook.com",
    password: "yugzrqc5835",
    recoveryEmail: "poplinjustian028@inlooklive.com",
    recoveryPassword: "yugzrqc5835",
    addedAt: "2026-11-30T16:35:00.000Z",
    status: "connected",
  },
  {
    email: "bredesaini235@outlook.com",
    password: "dhxspnb1633",
    recoveryEmail: "bredesaini235@inlooklive.com",
    recoveryPassword: "dhxspnb1633",
    addedAt: "2026-11-30T16:35:00.000Z",
    status: "connected",
  },
  {
    email: "lubinskylovelady47@outlook.com",
    password: "nvffmm2627",
    recoveryEmail: "lubinskylovelady47@inlooklive.com",
    recoveryPassword: "nvffmm2627",
    addedAt: "2026-11-30T16:35:00.000Z",
    status: "connected",
  },
  {
    email: "legierdemske8115@outlook.com",
    password: "yugrgo8814",
    recoveryEmail: "legierdemske8115@inlooklive.com",
    recoveryPassword: "yugrgo8814",
    addedAt: "2026-11-30T16:35:00.000Z",
    status: "connected",
  },
];

export function getLinkedAccounts(): LinkedHotmailAccount[] {
  try {
    if (!fs.existsSync(LINKED_ACCOUNTS_FILE)) {
      return [...INITIAL_LINKED_ACCOUNTS];
    }
    const content = fs.readFileSync(LINKED_ACCOUNTS_FILE, "utf-8");
    const loaded = JSON.parse(content) as LinkedHotmailAccount[];
    // Merge loaded with initial
    const loadedEmails = new Set(loaded.map((a) => a.email.toLowerCase()));
    for (const init of INITIAL_LINKED_ACCOUNTS) {
      if (!loadedEmails.has(init.email.toLowerCase())) {
        loaded.push(init);
      }
    }
    return loaded;
  } catch (err) {
    return [...INITIAL_LINKED_ACCOUNTS];
  }
}

export function saveLinkedAccount(account: LinkedHotmailAccount) {
  try {
    const dir = path.dirname(LINKED_ACCOUNTS_FILE);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    const accounts = getLinkedAccounts();
    const existingIndex = accounts.findIndex(
      (a) => a.email.toLowerCase() === account.email.toLowerCase()
    );
    if (existingIndex >= 0) {
      accounts[existingIndex] = {
        ...accounts[existingIndex],
        ...account,
        lastSyncTime: account.lastSyncTime || accounts[existingIndex].lastSyncTime || Date.now(),
      };
    } else {
      accounts.push({
        ...account,
        addedAt: account.addedAt || new Date().toISOString(),
        lastSyncTime: account.lastSyncTime || Date.now(),
        status: "connected",
      });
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

export async function autoSyncLinkedAccountIfNeeded(email: string): Promise<boolean> {
  const linked = findLinkedAccount(email);
  if (!linked || !linked.refreshToken) {
    return false;
  }
  const now = Date.now();
  // Throttle auto-sync to once every 8 seconds
  if (linked.lastSyncTime && now - linked.lastSyncTime < 8000) {
    return false;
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
    return true;
  } catch (err: any) {
    console.error(`Auto-sync failed for ${linked.email}:`, err.message);
    return false;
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

  // 1. Ensure mailbox is registered in InlookMail platform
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
        if (errMsg.includes("AADSTS70000") || tokenData.error === "invalid_grant") {
          throw new Error(
            "Microsoft OAuth Error: Invalid or expired Refresh Token. If you bought wholesale accounts (email|pass|token), ensure the full token is provided."
          );
        }
        throw new Error(errMsg || "Microsoft OAuth exchange failed");
      }

      const accessToken = tokenData.access_token;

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

      // Permanently save and link this account so user never has to reconnect manually
      saveLinkedAccount({
        email,
        password,
        refreshToken: token,
        clientId,
        recoveryEmail: creds.recoveryEmail,
        recoveryPassword: creds.recoveryPassword,
        lastSyncTime: Date.now(),
        status: "connected",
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
          const genScript = path.join(process.cwd(), "scripts", "hotmail_bulk_token_generator.py");
          const { stdout: genOut } = await execFileAsync("python", ["-c", `
from scripts.hotmail_bulk_token_generator import generate_refresh_token_for_account
import json
res = generate_refresh_token_for_account('${email}', '${password}')
print(json.dumps(res))
          `]);
          const genRes = JSON.parse(genOut.trim());
          if (genRes && genRes.refresh_token) {
            // Re-attempt using modern token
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
