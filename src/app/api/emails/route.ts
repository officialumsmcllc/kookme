/* ==============================================================
 * Created & Owned by: officialum1
 * Suite: umiskills
 * Project: InlookLive.com (Emails API - Owner & Worker Protected)
 * ============================================================== */

import { NextRequest, NextResponse } from "next/server";
import { mailStore } from "@/lib/mail-store";
import {
  resolveAuthContext,
  verifyWorkerSecret,
  isClientIpBlocked,
  canApiKeyAccessMailbox,
} from "@/lib/auth-session";
import { sendOutboundEmail } from "@/lib/outbound-transport";
import { escapeHtml } from "@/lib/security";
import { EmailFolder, EmailCategory } from "@/lib/types";

const MAX_INBOUND_BODY_CHARS = 250_000;

export async function GET(request: NextRequest) {
  try {
    await mailStore.ensureReady();
    if (await isClientIpBlocked(request)) {
      return NextResponse.json({ success: false, error: "Access denied." }, { status: 403 });
    }

    const auth = await resolveAuthContext(request, { requiredApiScope: "emails:read" });
    if (!auth.authenticated) {
      return NextResponse.json(
        { success: false, error: "Authentication required." },
        { status: 401 }
      );
    }

    if (auth.type === "session" && auth.userId) {
      const user = mailStore.getUserById(auth.userId);
      if (!user || user.status === "suspended") {
        return NextResponse.json({ success: false, error: "Account inactive or suspended." }, { status: 403 });
      }
    }

    const { searchParams } = new URL(request.url);
    const mailbox = (searchParams.get("mailbox") || "").trim().toLowerCase();
    const folder = (searchParams.get("folder") as EmailFolder) || "inbox";
    const category = (searchParams.get("category") as EmailCategory) || undefined;
    const includeBody = searchParams.get("includeBody") === "true";
    const limit = Math.min(Math.max(parseInt(searchParams.get("limit") || "50", 10), 1), 200);
    const offset = Math.max(parseInt(searchParams.get("offset") || "0", 10), 0);

    if (!mailbox || mailbox === "all") {
      return NextResponse.json(
        { success: false, error: "A specific mailbox parameter is required." },
        { status: 400 }
      );
    }

    if (auth.type === "session") {
      if (!mailStore.canAccessMailbox(auth, mailbox)) {
        return NextResponse.json(
          { success: false, error: "Forbidden: You do not own this mailbox." },
          { status: 403 }
        );
      }
    } else if (auth.type === "api_key") {
      if (!canApiKeyAccessMailbox(auth, mailbox, (addr) => mailStore.canAccessMailbox(auth, addr))) {
        return NextResponse.json(
          { success: false, error: "Forbidden: API key is not granted access to this mailbox." },
          { status: 403 }
        );
      }
    }

    if (includeBody) {
      const all = mailStore.getEmails(mailbox, folder, category);
      const slice = all.slice(offset, offset + limit);
      return NextResponse.json({
        success: true,
        total: all.length,
        count: slice.length,
        limit,
        offset,
        emails: slice,
      });
    }

    const { total, items } = mailStore.getEmailSummaries({
      mailbox,
      folder,
      category,
      limit,
      offset,
    });

    return NextResponse.json({
      success: true,
      total,
      count: items.length,
      limit,
      offset,
      emails: items,
    });
  } catch (err) {
    return NextResponse.json(
      { success: false, error: err instanceof Error ? err.message : "Failed to load emails." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    await mailStore.ensureReady();
    if (await isClientIpBlocked(request)) {
      return NextResponse.json({ success: false, error: "Access denied." }, { status: 403 });
    }

    const isWorker = verifyWorkerSecret(request);
    if (isWorker) {
      const body = await request.json().catch(() => ({}));
      const mailbox = typeof body.mailbox === "string" ? body.mailbox.trim().toLowerCase() : "";
      if (!mailbox || !mailbox.includes("@")) {
        return NextResponse.json(
          { success: false, error: "Valid recipient mailbox is required." },
          { status: 400 }
        );
      }
      const subject = typeof body.subject === "string" ? body.subject.slice(0, 500) : "No Subject";
      const bodyText = typeof body.bodyText === "string" ? body.bodyText : "";
      const rawHtml = typeof body.bodyHtml === "string" ? body.bodyHtml : "";

      if (bodyText.length > MAX_INBOUND_BODY_CHARS || rawHtml.length > MAX_INBOUND_BODY_CHARS) {
        return NextResponse.json(
          { success: false, error: "Inbound message exceeds maximum allowed size." },
          { status: 413 }
        );
      }
      if (!subject && !bodyText && !rawHtml) {
        return NextResponse.json(
          { success: false, error: "Email must have subject or body." },
          { status: 400 }
        );
      }

      const safeHtmlFallback = rawHtml || `<p>${escapeHtml(bodyText).replace(/\n/g, "<br/>")}</p>`;
      const created = await mailStore.addEmail({
        mailbox,
        providerMessageId:
          typeof body.providerMessageId === "string" ? body.providerMessageId : undefined,
        fromName: typeof body.fromName === "string" ? body.fromName : "Unknown Sender",
        fromEmail: typeof body.fromEmail === "string" ? body.fromEmail : "sender@external.invalid",
        toEmail: typeof body.toEmail === "string" ? body.toEmail : mailbox,
        subject,
        bodyText,
        bodyHtml: safeHtmlFallback,
        date: typeof body.date === "string" ? body.date : new Date().toISOString(),
        folder: "inbox",
        unread: true,
        deliveryStatus: "received",
      });

      return NextResponse.json(
        {
          success: true,
          message: "Inbound email stored.",
          id: created.id,
          providerMessageId: created.providerMessageId,
        },
        { status: 201 }
      );
    }

    // Authenticated user compose: use configurable outbound transport, strictly fail closed
    const auth = await resolveAuthContext(request);
    if (!auth.authenticated || auth.type !== "session" || !auth.userId) {
      return NextResponse.json(
        { success: false, error: "Unauthorized: Valid worker secret or user session required." },
        { status: 401 }
      );
    }

    const user = mailStore.getUserById(auth.userId);
    if (!user || user.status === "suspended") {
      return NextResponse.json(
        { success: false, error: "Account inactive or suspended." },
        { status: 403 }
      );
    }

    const body = await request.json().catch(() => ({}));
    const fromMailbox = typeof body.mailbox === "string" ? body.mailbox.trim().toLowerCase() : "";
    const toEmail = typeof body.toEmail === "string" ? body.toEmail.trim().toLowerCase() : "";
    const subject = typeof body.subject === "string" ? body.subject.slice(0, 500) : "";
    const bodyText = typeof body.bodyText === "string" ? body.bodyText : "";

    if (!fromMailbox || !mailStore.canAccessMailbox(auth, fromMailbox)) {
      return NextResponse.json(
        { success: false, error: "Forbidden: You do not own the sender mailbox." },
        { status: 403 }
      );
    }
    if (!toEmail || !toEmail.includes("@")) {
      return NextResponse.json(
        { success: false, error: "A valid recipient email address is required." },
        { status: 400 }
      );
    }

    const transportResult = await sendOutboundEmail({
      from: fromMailbox,
      fromName: user.name,
      to: toEmail,
      subject,
      bodyText,
    });

    if (!transportResult.ok) {
      const httpStatus = transportResult.status === "unconfigured" ? 501 : 502;
      return NextResponse.json(
        {
          success: false,
          deliveryStatus: transportResult.status,
          error: transportResult.error || "Outbound email delivery failed. Draft preserved.",
        },
        { status: httpStatus }
      );
    }

    const sentRecord = await mailStore.addEmail({
      mailbox: fromMailbox,
      providerMessageId: transportResult.providerMessageId,
      fromName: user.name,
      fromEmail: fromMailbox,
      toEmail,
      subject: subject || "(No subject)",
      bodyText,
      bodyHtml: `<p>${escapeHtml(bodyText).replace(/\n/g, "<br/>")}</p>`,
      folder: "sent",
      unread: false,
      deliveryStatus: transportResult.status === "queued" ? "queued" : "sent",
    });

    return NextResponse.json(
      {
        success: true,
        deliveryStatus: sentRecord.deliveryStatus,
        email: sentRecord,
      },
      { status: 201 }
    );
  } catch (err) {
    return NextResponse.json(
      { success: false, error: err instanceof Error ? err.message : "Failed to process email." },
      { status: 500 }
    );
  }
}
