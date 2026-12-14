/* ==============================================================
 * Created & Owned by: officialum1
 * Suite: umiskills
 * Project: InlookLive.com (Outlook-Style Webmail Platform)
 * ============================================================== */

import { NextRequest, NextResponse } from "next/server";
import { mailStore, decodeMimeWords, extractOtpCode } from "@/lib/mail-store";
import { EmailFolder, EmailCategory } from "@/lib/types";
import { autoSyncLinkedAccountIfNeeded } from "@/lib/hotmail-sync";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const mailbox = searchParams.get("mailbox") || undefined;
    const folder = (searchParams.get("folder") as EmailFolder) || "inbox";
    const category = (searchParams.get("category") as EmailCategory) || undefined;

    // Security fix: Reject global unauthenticated enumeration
    if (!mailbox) {
      return NextResponse.json(
        { success: false, error: "A specific mailbox parameter is required to access emails." },
        { status: 400 }
      );
    }

    // Auto-sync live emails from Microsoft Graph API if this is a linked Hotmail/Outlook account
    const syncResult = await autoSyncLinkedAccountIfNeeded(mailbox).catch((err) => ({
      synced: false,
      warning: err?.message,
    }));

    const emails = mailStore.getEmails(mailbox, folder, category).map((e) => ({
      ...e,
      subject: decodeMimeWords(e.subject),
      otpCode: extractOtpCode(`${decodeMimeWords(e.subject)} ${e.bodyText || ""}`),
    }));
    return NextResponse.json({
      success: true,
      count: emails.length,
      emails,
      ...(syncResult.warning ? { syncWarning: syncResult.warning } : {}),
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    if (!body.subject && !body.bodyText && !body.bodyHtml) {
      return NextResponse.json(
        { success: false, error: "Email must have subject or body" },
        { status: 400 }
      );
    }

    const created = mailStore.addEmail(body);
    return NextResponse.json(
      {
        success: true,
        message: "Email received and delivered to Inlook mailbox",
        email: created,
      },
      { status: 201 }
    );
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
