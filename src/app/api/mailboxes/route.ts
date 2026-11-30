/* ==============================================================
 * Created & Owned by: officialum1
 * Suite: umiskills
 * Project: Inlook.com (Outlook-Style Webmail Platform)
 * ============================================================== */

import { NextRequest, NextResponse } from "next/server";
import { mailStore } from "@/lib/mail-store";
import { getLinkedAccounts } from "@/lib/hotmail-sync";

export async function GET(request: NextRequest) {
  const apiKey = request.headers.get("x-inlook-api-key") || request.headers.get("authorization");
  const referer = request.headers.get("referer") || "";
  const isInternal = referer.includes("localhost") || referer.includes("inlook");

  if (!isInternal && apiKey !== (process.env.INLOOK_ADMIN_TOKEN || "inlook_sentinel_master_auth")) {
    return NextResponse.json({ success: false, error: "Private API: Unauthorized access" }, { status: 401 });
  }

  // Ensure all linked accounts are registered in mailStore
  const linked = getLinkedAccounts();
  const linkedEmails = new Set(linked.map((l) => l.email.toLowerCase()));

  for (const acc of linked) {
    mailStore.createMailbox(acc.email);
  }

  const rawMailboxes = mailStore.getMailboxes();
  const mailboxes = rawMailboxes.map((m) => {
    const isLinked =
      linkedEmails.has(m.address.toLowerCase()) ||
      m.address.toLowerCase().includes("@outlook.") ||
      m.address.toLowerCase().includes("@hotmail.");

    return {
      ...m,
      isLinked,
      provider: isLinked ? ("microsoft" as const) : ("custom" as const),
      label: isLinked ? "Microsoft Outlook (Connected)" : m.label,
    };
  });

  return NextResponse.json({
    success: true,
    mailboxes,
    linkedAccounts: linked.map((l) => ({
      email: l.email,
      status: l.status,
      recoveryEmail: l.recoveryEmail,
      lastSyncTime: l.lastSyncTime,
    })),
  });
}

export async function POST(request: NextRequest) {
  try {
    const apiKey = request.headers.get("x-inlook-api-key") || request.headers.get("authorization");
    const referer = request.headers.get("referer") || "";
    const isInternal = referer.includes("localhost") || referer.includes("inlook");

    if (!isInternal && apiKey !== (process.env.INLOOK_ADMIN_TOKEN || "inlook_sentinel_master_auth")) {
      return NextResponse.json({ success: false, error: "Private API: Unauthorized access" }, { status: 401 });
    }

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
