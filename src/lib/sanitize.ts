/* ==============================================================
 * Created & Owned by: officialum1
 * Suite: umiskills
 * Project: InlookMail.com (Email Content Sanitization & Anti-XSS Engine)
 * ============================================================== */

import DOMPurify from "dompurify";

/**
 * Sanitizes raw HTML email bodies to neutralize Stored XSS attacks,
 * malicious javascript: URLs, inline event handlers (onerror, onload, onclick),
 * and unauthorized script/iframe/object injections.
 */
export function sanitizeEmailHtml(rawHtml: string): string {
  if (!rawHtml) return "";

  // If running in browser environment with DOM available
  if (typeof window !== "undefined") {
    return DOMPurify.sanitize(rawHtml, {
      ALLOWED_TAGS: [
        "a", "b", "i", "em", "strong", "p", "div", "span", "br", "hr",
        "h1", "h2", "h3", "h4", "h5", "h6", "ul", "ol", "li", "table",
        "thead", "tbody", "tr", "th", "td", "img", "blockquote", "pre",
        "code", "style", "font", "center", "sub", "sup"
      ],
      ALLOWED_ATTR: [
        "href", "target", "rel", "src", "alt", "title", "width", "height",
        "style", "class", "id", "align", "valign", "color", "bgcolor", "border"
      ],
      FORBID_TAGS: ["script", "iframe", "object", "embed", "form", "input", "button", "meta", "base"],
      FORBID_ATTR: [
        "onerror", "onload", "onclick", "onmouseover", "onfocus", "onblur",
        "onchange", "onsubmit", "onreset", "onkeydown", "onkeypress", "onkeyup"
      ],
      ALLOW_DATA_ATTR: false,
    });
  }

  // Fallback server-side basic tag stripper
  return rawHtml
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, "")
    .replace(/\son\w+="[^"]*"/gi, "")
    .replace(/\son\w+='[^']*'/gi, "");
}
