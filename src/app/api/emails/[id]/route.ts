/* ==============================================================
 * Created & Owned by: officialum1
 * Suite: umiskills
 * Project: Inlook.com (Outlook-Style Webmail Platform)
 * ============================================================== */

import { NextRequest, NextResponse } from "next/server";
import { mailStore } from "@/lib/mail-store";
import { EmailFolder } from "@/lib/types";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const email = mailStore.getEmailById(id);
  if (!email) {
    return NextResponse.json(
      { success: false, error: "Email not found" },
      { status: 404 }
    );
  }
  return NextResponse.json({ success: true, email });
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await request.json();

  if (body.unread !== undefined) {
    mailStore.markAsRead(id, body.unread);
  }
  if (body.toggleFlag) {
    mailStore.toggleFlag(id);
  }
  if (body.togglePin) {
    mailStore.togglePin(id);
  }
  if (body.folder) {
    mailStore.moveToFolder(id, body.folder as EmailFolder);
  }

  const updated = mailStore.getEmailById(id);
  return NextResponse.json({ success: true, email: updated });
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const deleted = mailStore.deleteEmail(id);
  if (!deleted) {
    return NextResponse.json(
      { success: false, error: "Email not found" },
      { status: 404 }
    );
  }
  return NextResponse.json({ success: true, message: "Email removed" });
}
