/* ==============================================================
 * Created & Owned by: officialum1
 * Suite: umiskills
 * Project: InlookLive.com (Single Email API - Owner Enforced)
 * ============================================================== */

import { NextRequest, NextResponse } from "next/server";
import { mailStore } from "@/lib/mail-store";
import { resolveAuthContext, isClientIpBlocked, canApiKeyAccessMailbox } from "@/lib/auth-session";
import { EmailFolder } from "@/lib/types";

const ALLOWED_FOLDERS = new Set<EmailFolder>([
  "inbox",
  "junk",
  "drafts",
  "sent",
  "trash",
  "archive",
  "flagged",
]);

async function authorizeEmailAccess(request: NextRequest, id: string) {
  await mailStore.ensureReady();
  if (await isClientIpBlocked(request)) {
    return {
      ok: false as const,
      response: NextResponse.json({ success: false, error: "Access denied." }, { status: 403 }),
    };
  }
  const auth = await resolveAuthContext(request, { requiredApiScope: "emails:read" });
  if (!auth.authenticated) {
    return {
      ok: false as const,
      response: NextResponse.json({ success: false, error: "Authentication required." }, { status: 401 }),
    };
  }
  if (auth.type === "session" && auth.userId) {
    const user = mailStore.getUserById(auth.userId);
    if (!user || user.status === "suspended") {
      return {
        ok: false as const,
        response: NextResponse.json(
          { success: false, error: "Account inactive or suspended." },
          { status: 403 }
        ),
      };
    }
  }
  const email = mailStore.getEmailById(id);
  if (!email) {
    return {
      ok: false as const,
      response: NextResponse.json({ success: false, error: "Email not found." }, { status: 404 }),
    };
  }
  if (auth.type === "session" && !mailStore.canAccessMailbox(auth, email.mailbox)) {
    return {
      ok: false as const,
      response: NextResponse.json(
        { success: false, error: "Forbidden: You do not own this email." },
        { status: 403 }
      ),
    };
  }
  if (
    auth.type === "api_key" &&
    !canApiKeyAccessMailbox(auth, email.mailbox, (addr) => mailStore.canAccessMailbox(auth, addr))
  ) {
    return {
      ok: false as const,
      response: NextResponse.json(
        { success: false, error: "Forbidden: API key is not granted access to this email." },
        { status: 403 }
      ),
    };
  }
  return { ok: true as const, auth, email };
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const check = await authorizeEmailAccess(request, id);
  if (!check.ok) return check.response;
  return NextResponse.json({ success: true, email: check.email });
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const check = await authorizeEmailAccess(request, id);
    if (!check.ok) return check.response;
    if (check.auth.type !== "session") {
      return NextResponse.json({ success: false, error: "Forbidden." }, { status: 403 });
    }

    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json({ success: false, error: "Invalid JSON body." }, { status: 400 });
    }

    if (body.unread !== undefined) {
      if (typeof body.unread !== "boolean") {
        return NextResponse.json({ success: false, error: "'unread' must be boolean." }, { status: 400 });
      }
      await mailStore.markAsRead(id, body.unread);
    }
    if (body.toggleFlag) {
      await mailStore.toggleFlag(id);
    }
    if (body.togglePin) {
      await mailStore.togglePin(id);
    }
    if (body.folder !== undefined) {
      if (typeof body.folder !== "string" || !ALLOWED_FOLDERS.has(body.folder as EmailFolder)) {
        return NextResponse.json({ success: false, error: "Invalid folder." }, { status: 400 });
      }
      await mailStore.moveToFolder(id, body.folder as EmailFolder);
    }

    const updated = mailStore.getEmailById(id);
    if (!updated) {
      return NextResponse.json({ success: false, error: "Email not found." }, { status: 404 });
    }
    return NextResponse.json({ success: true, email: updated });
  } catch (err) {
    return NextResponse.json(
      { success: false, error: err instanceof Error ? err.message : "Failed to update email." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const check = await authorizeEmailAccess(request, id);
    if (!check.ok) return check.response;
    if (check.auth.type !== "session") {
      return NextResponse.json({ success: false, error: "Forbidden." }, { status: 403 });
    }
    const deleted = await mailStore.deleteEmail(id);
    if (!deleted) {
      return NextResponse.json({ success: false, error: "Email not found." }, { status: 404 });
    }
    return NextResponse.json({ success: true, message: "Email removed." });
  } catch (err) {
    return NextResponse.json(
      { success: false, error: err instanceof Error ? err.message : "Failed to delete email." },
      { status: 500 }
    );
  }
}
