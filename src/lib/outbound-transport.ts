/* ==============================================================
 * Created & Owned by: officialum1
 * Suite: umiskills
 * Project: InlookLive.com (Configurable Outbound Mail Transport)
 * ============================================================== */

export interface OutboundEmailPayload {
  from: string;
  fromName: string;
  to: string;
  subject: string;
  bodyText: string;
}

export interface OutboundSendResult {
  ok: boolean;
  status: "sent" | "queued" | "failed" | "unconfigured";
  providerMessageId?: string;
  error?: string;
}

export type OutboundTransportFn = (
  payload: OutboundEmailPayload
) => Promise<OutboundSendResult>;

let customTransportOverride: OutboundTransportFn | null = null;

/**
 * Used exclusively by isolated tests to inject a mock outbound transport.
 */
export function setOutboundTransportForTesting(
  fn: OutboundTransportFn | null
): void {
  customTransportOverride = fn;
}

export function isOutboundTransportConfigured(): boolean {
  if (customTransportOverride) return true;
  return Boolean(
    process.env.OUTBOUND_MAIL_WEBHOOK_URL &&
      process.env.OUTBOUND_MAIL_WEBHOOK_SECRET
  );
}

/**
 * Sends an authenticated outbound email through a configured HTTP relay transport.
 * Strictly fails closed when unconfigured or when the relay rejects/errors.
 */
export async function sendOutboundEmail(
  payload: OutboundEmailPayload
): Promise<OutboundSendResult> {
  const from = (payload.from || "").trim().toLowerCase();
  const to = (payload.to || "").trim().toLowerCase();
  if (!from.includes("@") || !to.includes("@")) {
    return {
      ok: false,
      status: "failed",
      error: "Valid sender and recipient email addresses are required.",
    };
  }
  if (!payload.subject && !payload.bodyText) {
    return {
      ok: false,
      status: "failed",
      error: "Message subject or body is required.",
    };
  }

  if (customTransportOverride) {
    try {
      return await customTransportOverride({ ...payload, from, to });
    } catch (err) {
      return {
        ok: false,
        status: "failed",
        error: err instanceof Error ? err.message : "Transport error.",
      };
    }
  }

  const webhookUrl = (process.env.OUTBOUND_MAIL_WEBHOOK_URL || "").trim();
  const webhookSecret = (process.env.OUTBOUND_MAIL_WEBHOOK_SECRET || "").trim();

  // Fail closed when no outbound transport is configured
  if (!webhookUrl || !webhookSecret) {
    return {
      ok: false,
      status: "unconfigured",
      error: "Outbound mail transport is not configured.",
    };
  }

  try {
    const res = await fetch(webhookUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-inlook-outbound-secret": webhookSecret,
      },
      body: JSON.stringify({
        from,
        fromName: payload.fromName,
        to,
        subject: payload.subject.slice(0, 500),
        bodyText: payload.bodyText.slice(0, 200_000),
      }),
    });

    if (!res.ok) {
      return {
        ok: false,
        status: "failed",
        error: `Outbound relay rejected message (HTTP ${res.status}).`,
      };
    }

    const data = (await res.json().catch(() => ({}))) as {
      providerMessageId?: string;
      status?: string;
    };

    return {
      ok: true,
      status: data.status === "queued" ? "queued" : "sent",
      providerMessageId: data.providerMessageId,
    };
  } catch (err) {
    return {
      ok: false,
      status: "failed",
      error: err instanceof Error ? err.message : "Outbound relay connection failed.",
    };
  }
}
