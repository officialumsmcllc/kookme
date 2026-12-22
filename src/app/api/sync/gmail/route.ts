/* ==============================================================
 * Created & Owned by: officialum1
 * Suite: umiskills
 * Project: InlookLive.com (Gmail Sync API - Consent-Based Only)
 * ============================================================== */

import { NextRequest, NextResponse } from "next/server";
import { resolveAuthContext } from "@/lib/auth-session";
import { buildConsentAuthorizationUrl } from "@/lib/oauth-consent";

export async function POST(request: NextRequest) {
  const auth = await resolveAuthContext(request);
  if (!auth.authenticated || auth.type !== "session" || !auth.userId || !auth.email) {
    return NextResponse.json(
      { success: false, error: "Authentication required." },
      { status: 401 }
    );
  }

  const body = await request.json().catch(() => ({}));
  if (body.method === "oauth_consent") {
    const res = buildConsentAuthorizationUrl("google", {
      userId: auth.userId,
      email: auth.email,
    });
    if (!res.ok) {
      return NextResponse.json({ success: false, error: res.error }, { status: 501 });
    }
    return NextResponse.json({ success: true, authorizationUrl: res.url });
  }

  return NextResponse.json(
    {
      success: false,
      disabled: true,
      error:
        "Password/app-password collection, demo sync, and raw refresh-token uploads are disabled. Only official individual-owner OAuth consent is allowed.",
    },
    { status: 501 }
  );
}
