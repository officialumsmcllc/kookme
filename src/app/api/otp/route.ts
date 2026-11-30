/* ==============================================================
 * Created & Owned by: officialum1
 * Suite: umiskills
 * Project: Inlook.com (Outlook-Style Webmail Platform)
 * ============================================================== */

import { NextRequest, NextResponse } from "next/server";
import { mailStore } from "@/lib/mail-store";

// Automation endpoint for Haromail-style bots and OTP extractors
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const mailbox = searchParams.get("mailbox");

    if (!mailbox) {
      return NextResponse.json(
        { success: false, error: "Query parameter 'mailbox' is required (e.g. ?mailbox=official@inlookmail.com)" },
        { status: 400 }
      );
    }

    // Security check: Guard against unauthorized external bot harvesting
    const apiKey = request.headers.get("x-inlook-api-key") || request.headers.get("authorization");
    const referer = request.headers.get("referer") || "";
    const isInternalApp = referer.includes("localhost") || referer.includes("inlooklive.com") || referer.includes("inlook");

    if (!isInternalApp && !apiKey) {
      return NextResponse.json(
        {
          success: false,
          error: "Authorization required. Pass header 'x-inlook-api-key' or 'Authorization: Bearer <key>'.",
        },
        { status: 401 }
      );
    }

    const waitSeconds = Math.min(Math.max(parseInt(searchParams.get("waitSeconds") || "0", 10), 0), 30);

    let result = mailStore.getLatestOtp(mailbox);
    
    // Support real-time polling wait if requested
    if ((!result || !result.otp) && waitSeconds > 0) {
      const startTime = Date.now();
      const maxWaitMs = waitSeconds * 1000;
      while (Date.now() - startTime < maxWaitMs) {
        await new Promise((resolve) => setTimeout(resolve, 500));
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
