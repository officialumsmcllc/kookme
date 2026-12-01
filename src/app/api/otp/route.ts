/* ==============================================================
 * Created & Owned by: officialum1
 * Suite: umiskills
 * Project: InlookLive.com (Outlook-Style Webmail Platform)
 * ============================================================== */

import { NextRequest, NextResponse } from "next/server";
import { mailStore } from "@/lib/mail-store";
import { autoSyncLinkedAccountIfNeeded } from "@/lib/hotmail-sync";

const EXPECTED_API_KEY =
  process.env.INLOOK_API_KEY ||
  process.env.INLOOK_ADMIN_TOKEN ||
  process.env.ADMIN_SECRET ||
  "inlook_sentinel_master_auth";

// Automation endpoint for bots and real-time OTP extractors
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const mailbox = searchParams.get("mailbox");

    if (!mailbox) {
      return NextResponse.json(
        { success: false, error: "Query parameter 'mailbox' is required (e.g. ?mailbox=official@inlooklive.com)" },
        { status: 400 }
      );
    }

    // Security check: Validate API key or internal app origin
    const rawKey = request.headers.get("x-inlook-api-key") || request.headers.get("authorization") || "";
    const cleanedKey = rawKey.replace(/^Bearer\s+/i, "").trim();
    const referer = request.headers.get("referer") || "";
    const isInternalApp = referer.includes("localhost") || referer.includes("inlooklive.com") || referer.includes("inlook");

    if (!isInternalApp && cleanedKey !== EXPECTED_API_KEY) {
      return NextResponse.json(
        {
          success: false,
          error: "Authorization required. Pass valid header 'x-inlook-api-key' or 'Authorization: Bearer <key>'.",
        },
        { status: 401 }
      );
    }

    const waitSeconds = Math.min(Math.max(parseInt(searchParams.get("waitSeconds") || "0", 10), 0), 30);

    // Trigger Microsoft Graph auto-sync if linked Outlook account
    await autoSyncLinkedAccountIfNeeded(mailbox).catch(() => {});
    let result = mailStore.getLatestOtp(mailbox);
    
    // Support real-time polling wait if requested
    if ((!result || !result.otp) && waitSeconds > 0) {
      const startTime = Date.now();
      const maxWaitMs = waitSeconds * 1000;
      while (Date.now() - startTime < maxWaitMs) {
        await new Promise((resolve) => setTimeout(resolve, 500));
        await autoSyncLinkedAccountIfNeeded(mailbox).catch(() => {});
        result = mailStore.getLatestOtp(mailbox);
        if (result && result.otp) break;
      }
    }

    if (!result || !result.otp) {
      return NextResponse.json({
        success: true,
        found: false,
        mailbox,
        otp: null,
        message: "No OTP code found for this mailbox yet",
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
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
