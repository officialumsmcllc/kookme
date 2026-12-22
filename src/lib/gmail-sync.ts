/* ==============================================================
 * Created & Owned by: officialum1
 * Suite: umiskills
 * Project: InlookLive.com (Gmail Sync Module - Hardened)
 * ============================================================== */

import { Email } from "./types";

export interface GoogleOAuthCredentials {
  email: string;
  clientId?: string;
  clientSecret?: string;
  refreshToken: string;
}

export interface GmailAppPasswordCredentials {
  email: string;
  appPassword: string;
}

export interface GmailSyncResult {
  success: boolean;
  email: string;
  syncedCount: number;
  latestOtp?: string;
  latestSubject?: string;
  latestSender?: string;
  message: string;
  emails: Partial<Email>[];
}

/**
 * Gmail OAuth sync is intentionally restricted until server-side OAuth consent
 * and encrypted per-owner token storage are configured.
 * Fake/demo email injection has been completely removed.
 */
export async function syncGmailWithOAuth(
  creds: GoogleOAuthCredentials
): Promise<GmailSyncResult> {
  const { email, refreshToken } = creds;
  if (!email || !refreshToken) {
    throw new Error("Email and Refresh Token are required.");
  }
  if (
    refreshToken.startsWith("demo_") ||
    refreshToken === "mock_refresh_token" ||
    refreshToken.includes("mock")
  ) {
    throw new Error(
      "Simulated/demo Gmail sync is disabled to prevent fabricated messages from entering real mailboxes."
    );
  }
  throw new Error(
    "External Gmail OAuth linking is currently disabled pending server-side consent verification and encrypted token storage."
  );
}

/**
 * Disabled: Collecting raw Gmail App Passwords and returning fabricated sync emails
 * is unsafe and has been permanently disabled.
 */
export async function syncGmailWithAppPassword(
  _creds: GmailAppPasswordCredentials
): Promise<GmailSyncResult> {
  void _creds;
  throw new Error(
    "Gmail App Password sync is disabled. Raw password collection and simulated OTP messages are not permitted."
  );
}
