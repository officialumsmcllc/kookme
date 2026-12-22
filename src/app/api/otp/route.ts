/* ==============================================================
 * Created & Owned by: officialum1
 * Suite: umiskills
 * Project: InlookLive.com (OTP Lookup API - Owner & Scope Protected)
 * ============================================================== */

import { NextRequest, NextResponse } from "next/server";
import { mailStore } from "@/lib/mail-store";
import { resolveAuthContext, isClientIpBlocked, canApiKeyAccessMailbox } from "@/lib/auth-session";

export async function GET(request: NextRequest) {
  try {
    await mailStore.ensureReady();
    if (await isClientIpBlocked(request)) {
      return NextResponse.json({ success: false, error: "Access denied." }, { status: 403 });
    }

    const auth = await resolveAuthContext(request, { requiredApiScope: "otp:read" });
    if (!auth.authenticated) {
      return NextResponse.json(
        {
          success: false,
          error: "Authorization required. Sign in or supply a scoped API key via x-inlook-api-key.",
        },
        { status: 401 }
      );
    }

    if (auth.type === "session" && auth.userId) {
      const user = mailStore.getUserById(auth.userId);
      if (!user || user.status === "suspended") {
        return NextResponse.json(
          { success: false, error: "Account inactive or suspended." },
          { status: 403 }
        );
      }
    }

    const { searchParams } = new URL(request.url);
    const mailbox = (searchParams.get("mailbox") || "").trim().toLowerCase();

    if (!mailbox || !mailbox.includes("@")) {
      return NextResponse.json(
        { success: false, error: "Query parameter 'mailbox' is required." },
        { status: 400 }
      );
    }

    if (auth.type === "session" && !mailStore.canAccessMailbox(auth, mailbox)) {
      return NextResponse.json(
        { success: false, error: "Forbidden: You do not own this mailbox." },
        { status: 403 }
      );
    }
    if (
      auth.type === "api_key" &&
      !canApiKeyAccessMailbox(auth, mailbox, (addr) => mailStore.canAccessMailbox(auth, addr))
    ) {
      return NextResponse.json(
        { success: false, error: "Forbidden: API key is not granted access to this mailbox." },
        { status: 403 }
      );
    }

    const maxAgeMinutes = Math.min(Math.max(parseInt(searchParams.get("maxAgeMinutes") || "15", 10), 1), 60);
    const result = mailStore.getLatestOtp(mailbox, maxAgeMinutes * 60 * 1000);

    if (!result || !result.otp) {
      return NextResponse.json({
        success: true,
        found: false,
        mailbox,
        otp: null,
        message: "No active non-expired verification code found for this mailbox.",
      });
    }

    return NextResponse.json({
      success: true,
      found: true,
      mailbox,
      otp: result.otp,
      subject: result.email?.subject,
      sender: result.email?.fromEmail,
      receivedAt: result.email?.date,
      verificationLink: result.email?.verificationLink,
    });
  } catch (err) {
    return NextResponse.json(
      { success: false, error: err instanceof Error ? err.message : "OTP lookup failed." },
      { status: 500 }
    );
  }
}
