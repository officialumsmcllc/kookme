/* ==============================================================
 * Created & Owned by: officialum1
 * Suite: umiskills
 * Project: InlookLive.com (Microsoft OAuth Consent Callback)
 * ============================================================== */

import { NextRequest, NextResponse } from "next/server";
import { resolveAuthContext } from "@/lib/auth-session";
import { exchangeConsentCallbackCode } from "@/lib/oauth-consent";
import { saveLinkedAccount } from "@/lib/hotmail-sync";

export async function GET(request: NextRequest) {
  const auth = await resolveAuthContext(request);
  if (!auth.authenticated || auth.type !== "session" || !auth.userId || !auth.email) {
    return NextResponse.json(
      { success: false, error: "Authentication required for OAuth callback." },
      { status: 401 }
    );
  }

  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code") || "";
  const state = searchParams.get("state") || "";

  const result = await exchangeConsentCallbackCode({
    provider: "microsoft",
    code,
    state,
    owner: { userId: auth.userId, email: auth.email },
    onTokenPersist: async (rec) => {
      await saveLinkedAccount({
        email: rec.providerEmail,
        ownerUserId: rec.ownerUserId,
        ownerEmail: rec.ownerEmail,
        refreshToken: rec.refreshToken,
        status: "connected",
      });
    },
  });

  const wantsHtml = (request.headers.get("accept") || "").includes("text/html");
  if (!result.ok) {
    if (wantsHtml) {
      const target = new URL("/mail", request.url);
      target.searchParams.set("oauth", "error");
      target.searchParams.set("provider", "microsoft");
      target.searchParams.set("reason", result.error || "callback_failed");
      return NextResponse.redirect(target);
    }
    return NextResponse.json(
      { success: false, error: result.error || "OAuth callback failed." },
      { status: result.status }
    );
  }

  if (wantsHtml) {
    const target = new URL("/mail", request.url);
    target.searchParams.set("oauth", "connected");
    target.searchParams.set("provider", "microsoft");
    return NextResponse.redirect(target);
  }

  return NextResponse.json({
    success: true,
    provider: result.provider,
    linkedEmail: result.linkedEmail,
    message: "Account linked securely. Tokens remain encrypted server-side.",
  });
}
