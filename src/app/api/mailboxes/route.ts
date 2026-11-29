/* ==============================================================
 * Created & Owned by: officialum1
 * Suite: umiskills
 * Project: Inlook.com (Outlook-Style Webmail Platform)
 * ============================================================== */

import { NextRequest, NextResponse } from "next/server";
import { mailStore } from "@/lib/mail-store";

export async function GET() {
  const mailboxes = mailStore.getMailboxes();
  return NextResponse.json({
    success: true,
    mailboxes,
  });
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const newBox = mailStore.createMailbox(body.address);
    return NextResponse.json({
      success: true,
      mailbox: newBox,
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
