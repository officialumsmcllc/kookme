/* ==============================================================
 * Created & Owned by: officialum1
 * Suite: umiskills
 * Project: InlookLive.com (Robots Engine for AI Crawlers & Search Engines)
 * ============================================================== */

import { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = "https://inlooklive.com";

  return {
    rules: [
      {
        userAgent: "*",
        allow: [
          "/",
          "/api-docs",
          "/status",
          "/security",
          "/privacy",
          "/terms",
          "/icon.png",
          "/icon.svg",
        ],
        disallow: [
          "/admin",
          "/admin/*",
          "/mail",
          "/mail/*",
          "/api/*",
        ],
      },
      {
        // Explicitly welcome AI Search Engines (ChatGPT Search, Perplexity, Claude, Gemini)
        userAgent: [
          "GPTBot",
          "ChatGPT-User",
          "PerplexityBot",
          "ClaudeBot",
          "Google-Extended",
          "Applebot-Extended",
        ],
        allow: [
          "/",
          "/api-docs",
          "/status",
          "/security",
          "/privacy",
          "/terms",
        ],
        disallow: [
          "/admin",
          "/mail",
          "/api/*",
        ],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
