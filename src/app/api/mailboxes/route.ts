/* ==============================================================
 * Created & Owned by: officialum1
 * Suite: umiskills
 * Project: InlookLive.com (Outlook-Style Webmail Platform)
 * ============================================================== */

import { NextRequest, NextResponse } from "next/server";
import { mailStore } from "@/lib/mail-store";
import { getLinkedAccounts } from "@/lib/hotmail-sync";

const ADMIN_API_KEY =
  process.env.INLOOK_API_KEY ||
  process.env.INLOOK_ADMIN_TOKEN ||
  process.env.ADMIN_SECRET ||
  "inlook_sentinel_master_auth";

function isValidApiKey(headerVal: string | null): boolean {
  if (!headerVal) return false;
  const cleaned = headerVal.replace(/^Bearer\s+/i, "").trim();
  return cleaned === ADMIN_API_KEY;
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const requestedUser = (
    searchParams.get("user") ||
    request.headers.get("x-inlook-user") ||
    ""
  )
    .trim()
    .toLowerCase();

  const apiKey =
    request.headers.get("x-inlook-api-key") || request.headers.get("authorization");
  const referer = request.headers.get("referer") || "";
  const isInternal = referer.includes("localhost") || referer.includes("inlook");
  const hasAdminKey = isValidApiKey(apiKey);

  if (!isInternal && !hasAdminKey) {
    return NextResponse.json(
      { success: false, error: "Private API: Unauthorized access" },
      { status: 401 }
    );
  }

  // Ensure all linked accounts are registered in mailStore
  const linked = getLinkedAccounts();
  const linkedMap = new Map(linked.map((l) => [l.email.toLowerCase(), l]));

  for (const acc of linked) {
    mailStore.createMailbox(acc.email);
  }

  // Ensure logged-in user's own primary inbox exists even after serverless cold starts
  if (requestedUser) {
    mailStore.createMailbox(requestedUser, requestedUser);
  }

  const isAdminUser = hasAdminKey || requestedUser === "admin@inlooklive.com";
  const userHandle = requestedUser.includes("@")
    ? requestedUser.split("@")[0].toLowerCase()
    : "";

  const rawMailboxes = mailStore.getMailboxes();
  const filteredMailboxes = isAdminUser
    ? rawMailboxes
    : requestedUser
    ? rawMailboxes.filter((m) => {
        const addr = m.address.toLowerCase();
        const linkedAcc = linkedMap.get(addr);
        if (addr === requestedUser) return true;
        if (m.ownerEmail?.toLowerCase() === requestedUser) return true;
        if (linkedAcc?.recoveryEmail?.toLowerCase() === requestedUser) return true;
        if (userHandle && addr.split("@")[0] === userHandle) return true;
        return false;
      })
    : [];

  const mailboxes = filteredMailboxes.map((m) => {
    const addr = m.address.toLowerCase();
    const linkedAcc = linkedMap.get(addr);
    const isOutlookDomain =
      addr.includes("@outlook.") || addr.includes("@hotmail.") || addr.includes("@live.");
    const hasActiveToken = Boolean(
      linkedAcc && linkedAcc.refreshToken && linkedAcc.status === "connected"
    );
    const syncStatus = linkedAcc?.status || (isOutlookDomain ? "needs_token" : undefined);

    return {
      ...m,
      isLinked: hasActiveToken,
      provider: isOutlookDomain || Boolean(linkedAcc) ? ("microsoft" as const) : ("custom" as const),
      syncStatus,
      lastError: linkedAcc?.lastError,
      label: hasActiveToken
        ? "Microsoft Outlook (Connected)"
        : syncStatus === "error"
        ? "Outlook (Reconnect Required)"
        : syncStatus === "needs_token"
        ? "Outlook (Token Required)"
        : m.label,
    };
  });

  const visibleLinked = isAdminUser
    ? linked
    : requestedUser
    ? linked.filter(
        (l) =>
          l.email.toLowerCase() === requestedUser ||
          l.recoveryEmail?.toLowerCase() === requestedUser ||
          (userHandle && l.email.split("@")[0].toLowerCase() === userHandle)
      )
    : [];

  return NextResponse.json({
    success: true,
    mailboxes,
    linkedAccounts: visibleLinked.map((l) => ({
      email: l.email,
      status: l.status,
      recoveryEmail: l.recoveryEmail,
      lastSyncTime: l.lastSyncTime,
      lastError: l.lastError,
    })),
  });
}

export async function POST(request: NextRequest) {
  try {
    const apiKey =
      request.headers.get("x-inlook-api-key") || request.headers.get("authorization");
    const referer = request.headers.get("referer") || "";
    const isInternal = referer.includes("localhost") || referer.includes("inlook");

    if (!isInternal && !isValidApiKey(apiKey)) {
      return NextResponse.json(
        { success: false, error: "Private API: Unauthorized access" },
        { status: 401 }
      );
    }

    const body = await request.json().catch(() => ({}));
    const newBox = mailStore.createMailbox(body.address, body.ownerEmail);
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
