/* ==============================================================
 * Created & Owned by: officialum1
 * Suite: umiskills
 * Project: InlookLive.com (GhostMail-Style Cloudflare Email Worker)
 * ============================================================== */

const INLOOK_WEBHOOK_URL = "https://inlooklive.com/api/emails";

function decodeQuotedPrintable(input) {
  const unfolded = input.replace(/=\r?\n/g, "");
  const bytes = [];
  for (let i = 0; i < unfolded.length; i++) {
    if (unfolded[i] === "=" && /^[0-9A-Fa-f]{2}$/.test(unfolded.slice(i + 1, i + 3))) {
      bytes.push(parseInt(unfolded.slice(i + 1, i + 3), 16));
      i += 2;
    } else {
      bytes.push(unfolded.charCodeAt(i) & 0xff);
    }
  }
  try {
    return new TextDecoder("utf-8", { fatal: false }).decode(new Uint8Array(bytes));
  } catch {
    return unfolded;
  }
}

function decodeBase64Utf8(input) {
  try {
    const cleaned = input.replace(/\s+/g, "");
    const binary = atob(cleaned);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new TextDecoder("utf-8", { fatal: false }).decode(bytes);
  } catch {
    return input;
  }
}

function extractBodyParts(rawEmail) {
  const splitIdx = rawEmail.search(/\r?\n\r?\n/);
  if (splitIdx === -1) {
    return { text: rawEmail, html: "" };
  }

  const headersBlock = rawEmail.slice(0, splitIdx);
  const bodyBlock = rawEmail.slice(splitIdx).replace(/^\r?\n\r?\n/, "");

  const boundaryMatch = headersBlock.match(/boundary="?([^"\r\n;]+)"?/i);
  if (!boundaryMatch) {
    const cteMatch = headersBlock.match(/Content-Transfer-Encoding:\s*([^\r\n]+)/i);
    const encoding = cteMatch ? cteMatch[1].trim().toLowerCase() : "";
    let decoded = bodyBlock;
    if (encoding === "base64") decoded = decodeBase64Utf8(bodyBlock);
    else if (encoding === "quoted-printable") decoded = decodeQuotedPrintable(bodyBlock);

    const isHtml = /Content-Type:\s*text\/html/i.test(headersBlock);
    return isHtml ? { text: decoded.replace(/<[^>]+>/g, " ").trim(), html: decoded } : { text: decoded, html: "" };
  }

  const boundary = boundaryMatch[1];
  const parts = bodyBlock.split(new RegExp(`--${boundary.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?:--)?`));
  let text = "";
  let html = "";

  for (const part of parts) {
    const trimmed = part.trim();
    if (!trimmed) continue;

    // Recurse for nested multipart (e.g. multipart/mixed -> multipart/alternative)
    if (/Content-Type:\s*multipart\//i.test(trimmed)) {
      const nested = extractBodyParts(trimmed);
      if (!text && nested.text) text = nested.text;
      if (!html && nested.html) html = nested.html;
      continue;
    }

    const pSplit = trimmed.search(/\r?\n\r?\n/);
    if (pSplit === -1) continue;
    const pHeaders = trimmed.slice(0, pSplit);
    const pBody = trimmed.slice(pSplit).replace(/^\r?\n\r?\n/, "");
    const cteMatch = pHeaders.match(/Content-Transfer-Encoding:\s*([^\r\n]+)/i);
    const encoding = cteMatch ? cteMatch[1].trim().toLowerCase() : "";

    let decoded = pBody;
    if (encoding === "base64") {
      decoded = decodeBase64Utf8(pBody);
    } else if (
      encoding === "quoted-printable" ||
      /=3D|=E2=80=|=[0-9A-F]{2}/i.test(pBody)
    ) {
      decoded = decodeQuotedPrintable(pBody);
    }

    if (/Content-Type:\s*text\/html/i.test(pHeaders) && !html) {
      html = decoded;
    } else if (/Content-Type:\s*text\/plain/i.test(pHeaders) && !text) {
      text = decoded;
    }
  }

  if (!text && html) {
    text = html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  }
  return { text, html };
}

function parseFromHeader(fromRaw, fallbackFrom) {
  if (!fromRaw) return { name: fallbackFrom.split("@")[0], email: fallbackFrom };
  const match = fromRaw.match(/^(?:"?([^"<]+)"?\s*)?<([^>]+)>$/);
  if (match) {
    return { name: (match[1] || match[2]).trim(), email: match[2].trim() };
  }
  return { name: fromRaw.trim(), email: fallbackFrom || fromRaw.trim() };
}

export default {
  async email(message, env, ctx) {
    try {
      const rawBuffer = await new Response(message.raw).arrayBuffer();
      const rawEmail = new TextDecoder("utf-8", { fatal: false }).decode(rawBuffer);

      const subject = message.headers.get("subject") || "No Subject";
      const fromHeader = message.headers.get("from") || "";
      const parsedFrom = parseFromHeader(fromHeader, message.from);
      const mailbox = (message.to || "").trim().toLowerCase();
      const { text, html } = extractBodyParts(rawEmail);

      const targetUrl = (env && env.INLOOK_WEBHOOK_URL) || INLOOK_WEBHOOK_URL;
      const headers = { "Content-Type": "application/json" };
      if (env && env.INLOOK_API_KEY) {
        headers["x-inlook-api-key"] = env.INLOOK_API_KEY;
      }

      const res = await fetch(targetUrl, {
        method: "POST",
        headers,
        body: JSON.stringify({
          mailbox,
          fromName: parsedFrom.name,
          fromEmail: parsedFrom.email,
          toEmail: mailbox,
          subject,
          bodyText: text || "(Empty body)",
          bodyHtml: html || `<p>${(text || "").replace(/\n/g, "<br/>")}</p>`,
          date: new Date().toISOString(),
        }),
      });

      if (!res.ok) {
        console.error("InlookLive webhook failed:", res.status, await res.text());
      }
    } catch (err) {
      console.error("Cloudflare Email Worker error:", err);
    }
  },
};
