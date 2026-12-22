/* ==============================================================
 * Created & Owned by: officialum1
 * Suite: umiskills
 * Project: InlookLive.com (Email Content Sanitization & Anti-XSS Engine)
 * ============================================================== */

import DOMPurify from "dompurify";
import { escapeHtml } from "./security";

export interface SanitizeOptions {
  allowRemoteImages?: boolean;
}

/**
 * Sanitizes raw HTML email bodies to neutralize Stored XSS attacks,
 * malicious javascript:/data: URLs, inline event handlers, CSS redressing,
 * and remote tracking images (blocked by default).
 */
export function sanitizeEmailHtml(rawHtml: string, options?: SanitizeOptions): string {
  if (!rawHtml) return "";
  const allowRemoteImages = Boolean(options?.allowRemoteImages);

  if (typeof window !== "undefined") {
    const clean = DOMPurify.sanitize(rawHtml, {
      ALLOWED_TAGS: [
        "a", "b", "i", "em", "strong", "p", "div", "span", "br", "hr",
        "h1", "h2", "h3", "h4", "h5", "h6", "ul", "ol", "li", "table",
        "thead", "tbody", "tr", "th", "td", "img", "blockquote", "pre",
        "code", "font", "center", "sub", "sup",
      ],
      ALLOWED_ATTR: [
        "href", "target", "rel", "src", "alt", "title", "width", "height",
        "align", "valign", "color", "bgcolor", "border",
      ],
      FORBID_TAGS: [
        "script", "style", "iframe", "object", "embed", "form", "input",
        "button", "meta", "base", "svg", "math",
      ],
      FORBID_ATTR: [
        "style", "onerror", "onload", "onclick", "onmouseover", "onfocus",
        "onblur", "onchange", "onsubmit", "onreset", "onkeydown", "onkeypress",
        "onkeyup",
      ],
      ALLOW_DATA_ATTR: false,
    });

    const parser = new DOMParser();
    const doc = parser.parseFromString(clean, "text/html");

    for (const anchor of Array.from(doc.querySelectorAll("a"))) {
      const href = (anchor.getAttribute("href") || "").trim();
      if (href && !/^(https?:|mailto:)/i.test(href)) {
        anchor.removeAttribute("href");
      } else if (href) {
        anchor.setAttribute("target", "_blank");
        anchor.setAttribute("rel", "noopener noreferrer");
      }
    }

    if (!allowRemoteImages) {
      for (const img of Array.from(doc.querySelectorAll("img"))) {
        const src = (img.getAttribute("src") || "").trim();
        if (/^(https?:|\/\/|data:)/i.test(src)) {
          img.removeAttribute("src");
          const alt = img.getAttribute("alt") || "Remote image blocked";
          img.setAttribute("alt", `${alt} (remote content blocked)`);
        }
      }
    }

    return doc.body.innerHTML;
  }

  // Server-side safe fallback: escape raw HTML instead of permissive regex stripping
  return `<pre>${escapeHtml(rawHtml)}</pre>`;
}
