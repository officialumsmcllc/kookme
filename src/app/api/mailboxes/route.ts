/* ==============================================================
 * Created & Owned by: officialum1
 * Suite: umiskills
 * Project: InlookLive.com (Mailboxes API - Owner Enforced)
 * ============================================================== */

import { NextRequest, NextResponse } from "next/server";
import { mailStore, PRIMARY_DOMAIN } from "@/lib/mail-store";
import { resolveAuthContext, isClientIpBlocked, canApiKeyAccessMailbox } from "@/lib/auth-session";
import { normalizeDomainEmail } from "@/lib/security";

export async function GET(request: NextRequest) {
  await mailStore.ensureReady();
  if (await isClientIpBlocked(request)) {
    return NextResponse.json({ success: false, error: "Access denied." }, { status: 403 });
  }

  const auth = await resolveAuthContext(request, { requiredApiScope: "mailboxes:read" });
  if (!auth.authenticated) {
    return NextResponse.json(
      { success: false, error: "Authentication required." },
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

  const mailboxes =
    auth.role === "admin"
      ? mailStore.getMailboxes()
      : auth.type === "api_key"
      ? mailStore
          .getMailboxes()
          .filter((m) =>
            canApiKeyAccessMailbox(auth, m.address, (addr) => mailStore.canAccessMailbox(auth, addr))
          )
      : mailStore.getMailboxesForOwner(auth.userId, auth.email);

  return NextResponse.json({
    success: true,
    count: mailboxes.length,
    mailboxes,
    linkedAccounts: [],
  });
}

export async function POST(request: NextRequest) {
  try {
    await mailStore.ensureReady();
    if (await isClientIpBlocked(request)) {
      return NextResponse.json({ success: false, error: "Access denied." }, { status: 403 });
    }

    const auth = await resolveAuthContext(request, { requiredApiScope: "mailboxes:write" });
    if (!auth.authenticated) {
      return NextResponse.json(
        { success: false, error: "Authentication required." },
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

    const body = await request.json().catch(() => ({}));
    const requestedAddress = typeof body.address === "string" ? body.address.trim() : "";

    let finalAddress: string | undefined;
    if (requestedAddress) {
      const normalized = normalizeDomainEmail(requestedAddress, PRIMARY_DOMAIN);
      if (normalized.error || !normalized.email) {
        return NextResponse.json(
          { success: false, error: normalized.error || "Invalid mailbox address." },
          { status: 400 }
        );
      }
      finalAddress = normalized.email;

      // Prevent claiming another user's existing mailbox
      const existing = mailStore.getMailboxes().find(
        (m) => m.address.toLowerCase() === finalAddress!.toLowerCase()
      );
      if (existing && auth.type === "session" && !mailStore.canAccessMailbox(auth, existing.address)) {
        return NextResponse.json(
          { success: false, error: "Mailbox address is already owned by another account." },
          { status: 409 }
        );
      }
    }

    const ownerEmail = auth.type === "session" ? auth.email : undefined;
    const ownerUserId = auth.type === "session" ? auth.userId : undefined;
    const newBox = await mailStore.createMailbox(finalAddress, ownerEmail, ownerUserId);

    return NextResponse.json(
      { success: true, mailbox: newBox },
      { status: 201 }
    );
  } catch (err) {
    return NextResponse.json(
      { success: false, error: err instanceof Error ? err.message : "Failed to create mailbox." },
      { status: 500 }
    );
  }
}
