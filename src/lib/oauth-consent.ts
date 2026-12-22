/* ==============================================================
 * Created & Owned by: officialum1
 * Suite: umiskills
 * Project: InlookLive.com (Consent-Based Individual Owner OAuth)
 * ============================================================== */

import crypto from "crypto";
import { sha256Hex } from "./security";

export type OAuthProvider = "google" | "microsoft";

export interface OAuthConsentState {
  state: string;
  provider: OAuthProvider;
  ownerUserId: string;
  ownerEmail: string;
  codeVerifier: string;
  createdAt: number;
  expiresAt: number;
}

const STATE_TTL_MS = 10 * 60 * 1000;

declare global {
  var __inlook_oauth_states__: Map<string, OAuthConsentState> | undefined;
}

function getStateStore(): Map<string, OAuthConsentState> {
  if (!globalThis.__inlook_oauth_states__) {
    globalThis.__inlook_oauth_states__ = new Map();
  }
  return globalThis.__inlook_oauth_states__;
}

function getProviderConfig(provider: OAuthProvider): {
  configured: boolean;
  clientId: string;
  redirectUri: string;
  authUrl: string;
  scope: string;
} {
  if (provider === "google") {
    const clientId = (process.env.GOOGLE_CLIENT_ID || "").trim();
    const redirectUri = (process.env.GOOGLE_OAUTH_REDIRECT_URI || "").trim();
    return {
      configured: Boolean(clientId && redirectUri && process.env.GOOGLE_CLIENT_SECRET),
      clientId,
      redirectUri,
      authUrl: "https://accounts.google.com/o/oauth2/v2/auth",
      scope: "openid email https://www.googleapis.com/auth/gmail.readonly",
    };
  }
  const clientId = (process.env.MICROSOFT_CLIENT_ID || "").trim();
  const redirectUri = (process.env.MICROSOFT_OAUTH_REDIRECT_URI || "").trim();
  return {
    configured: Boolean(clientId && redirectUri && process.env.MICROSOFT_CLIENT_SECRET),
    clientId,
    redirectUri,
    authUrl: "https://login.microsoftonline.com/common/oauth2/v2.0/authorize",
    scope: "openid email offline_access https://graph.microsoft.com/Mail.Read User.Read",
  };
}

export function isOfficialOAuthConfigured(provider: OAuthProvider): boolean {
  return getProviderConfig(provider).configured;
}

/**
 * Creates a PKCE + single-use state authorization URL bound strictly to an authenticated owner.
 * Never collects passwords, never uses device-code token dumping, and never returns raw tokens.
 */
export function buildConsentAuthorizationUrl(
  provider: OAuthProvider,
  owner: { userId: string; email: string }
): { ok: true; url: string; state: string } | { ok: false; error: string } {
  const cfg = getProviderConfig(provider);
  if (!cfg.configured) {
    return {
      ok: false,
      error: `Official ${provider} OAuth consent flow is not configured on this server.`,
    };
  }

  const state = crypto.randomBytes(24).toString("base64url");
  const codeVerifier = crypto.randomBytes(32).toString("base64url");
  const codeChallenge = crypto
    .createHash("sha256")
    .update(codeVerifier)
    .digest("base64url");

  const now = Date.now();
  getStateStore().set(sha256Hex(state), {
    state,
    provider,
    ownerUserId: owner.userId,
    ownerEmail: owner.email.toLowerCase(),
    codeVerifier,
    createdAt: now,
    expiresAt: now + STATE_TTL_MS,
  });

  const params = new URLSearchParams({
    client_id: cfg.clientId,
    redirect_uri: cfg.redirectUri,
    response_type: "code",
    scope: cfg.scope,
    state,
    code_challenge: codeChallenge,
    code_challenge_method: "S256",
    access_type: "offline",
    prompt: "consent",
  });

  return { ok: true, url: `${cfg.authUrl}?${params.toString()}`, state };
}

/**
 * Consumes a single-use OAuth state and enforces that the callback belongs
 * to the exact same authenticated owner and provider.
 */
export function consumeConsentState(
  state: string,
  provider: OAuthProvider,
  owner: { userId: string }
): OAuthConsentState | null {
  const key = sha256Hex(state || "");
  const store = getStateStore();
  const entry = store.get(key);
  if (!entry) return null;
  store.delete(key);
  if (entry.expiresAt <= Date.now()) return null;
  if (entry.provider !== provider) return null;
  if (entry.ownerUserId !== owner.userId) return null;
  return entry;
}

export interface OAuthCallbackResult {
  ok: boolean;
  status: number;
  provider: OAuthProvider;
  linkedEmail?: string;
  error?: string;
}

function getTokenEndpointAndSecret(provider: OAuthProvider): {
  tokenUrl: string;
  clientId: string;
  clientSecret: string;
  redirectUri: string;
  userinfoUrl: string;
} | null {
  if (provider === "google") {
    const clientId = (process.env.GOOGLE_CLIENT_ID || "").trim();
    const clientSecret = (process.env.GOOGLE_CLIENT_SECRET || "").trim();
    const redirectUri = (process.env.GOOGLE_OAUTH_REDIRECT_URI || "").trim();
    if (!clientId || !clientSecret || !redirectUri) return null;
    return {
      tokenUrl: "https://oauth2.googleapis.com/token",
      clientId,
      clientSecret,
      redirectUri,
      userinfoUrl: "https://openidconnect.googleapis.com/v1/userinfo",
    };
  }
  const clientId = (process.env.MICROSOFT_CLIENT_ID || "").trim();
  const clientSecret = (process.env.MICROSOFT_CLIENT_SECRET || "").trim();
  const redirectUri = (process.env.MICROSOFT_OAUTH_REDIRECT_URI || "").trim();
  if (!clientId || !clientSecret || !redirectUri) return null;
  return {
    tokenUrl: "https://login.microsoftonline.com/common/oauth2/v2.0/token",
    clientId,
    clientSecret,
    redirectUri,
    userinfoUrl: "https://graph.microsoft.com/v1.0/me",
  };
}

/**
 * Exchanges an authorization code using PKCE verifier after validating the single-use,
 * owner-bound state parameter. Never returns raw access/refresh tokens to callers.
 */
export async function exchangeConsentCallbackCode(params: {
  provider: OAuthProvider;
  code: string;
  state: string;
  owner: { userId: string; email: string };
  fetchFn?: typeof fetch;
  onTokenPersist?: (record: {
    provider: OAuthProvider;
    providerEmail: string;
    ownerUserId: string;
    ownerEmail: string;
    refreshToken: string;
  }) => Promise<void>;
}): Promise<OAuthCallbackResult> {
  const { provider, code, state, owner, fetchFn = fetch, onTokenPersist } = params;
  if (!code || !state) {
    return { ok: false, status: 400, provider, error: "Missing OAuth code or state parameter." };
  }

  const cfg = getTokenEndpointAndSecret(provider);
  if (!cfg) {
    return {
      ok: false,
      status: 501,
      provider,
      error: `Official ${provider} OAuth callback is not configured on this server.`,
    };
  }

  const stateRecord = consumeConsentState(state, provider, { userId: owner.userId });
  if (!stateRecord) {
    return {
      ok: false,
      status: 403,
      provider,
      error: "Invalid, expired, replayed, or cross-owner OAuth state.",
    };
  }

  try {
    const tokenRes = await fetchFn(cfg.tokenUrl, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: cfg.clientId,
        client_secret: cfg.clientSecret,
        code,
        redirect_uri: cfg.redirectUri,
        grant_type: "authorization_code",
        code_verifier: stateRecord.codeVerifier,
      }),
    });

    const tokenData = (await tokenRes.json().catch(() => ({}))) as {
      access_token?: string;
      refresh_token?: string;
      error_description?: string;
      error?: string;
    };
    if (!tokenRes.ok || !tokenData.access_token || !tokenData.refresh_token) {
      return {
        ok: false,
        status: 502,
        provider,
        error: tokenData.error_description || tokenData.error || "OAuth token exchange failed.",
      };
    }

    const userRes = await fetchFn(cfg.userinfoUrl, {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });
    if (!userRes.ok) {
      return {
        ok: false,
        status: 502,
        provider,
        error: "Failed to verify provider account identity.",
      };
    }
    const profile = (await userRes.json().catch(() => ({}))) as {
      email?: string;
      mail?: string;
      userPrincipalName?: string;
    };
    const providerEmail = (profile.email || profile.mail || profile.userPrincipalName || "")
      .trim()
      .toLowerCase();
    if (!providerEmail || !providerEmail.includes("@")) {
      return {
        ok: false,
        status: 502,
        provider,
        error: "Provider did not return a verified email address.",
      };
    }

    if (onTokenPersist) {
      await onTokenPersist({
        provider,
        providerEmail,
        ownerUserId: owner.userId,
        ownerEmail: owner.email.toLowerCase(),
        refreshToken: tokenData.refresh_token,
      });
    }

    // Never return raw access_token or refresh_token in response payload
    return {
      ok: true,
      status: 200,
      provider,
      linkedEmail: providerEmail,
    };
  } catch (err) {
    return {
      ok: false,
      status: 502,
      provider,
      error: err instanceof Error ? err.message : "OAuth callback exchange failed.",
    };
  }
}
