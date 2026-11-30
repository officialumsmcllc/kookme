/* ==============================================================
 * Created & Owned by: officialum1
 * Suite: umiskills
 * Project: Inlook.com (Outlook-Style Webmail Platform)
 * ============================================================== */

import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://inlooklive.com"),
  title: {
    default: "InlookLive.com - Outlook Webmail, Private Inboxes & Automation Suite",
    template: "%s | InlookLive.com",
  },
  description: "Enterprise private webmail platform for InlookLive.com with authentic Outlook aesthetics, instant private inboxes, sub-100ms real-time OTP extraction, and developer REST APIs.",
  keywords: [
    "InlookLive",
    "Outlook webmail",
    "Hotmail sync",
    "private inboxes",
    "OTP extraction",
    "email API",
    "temp mail",
    "webmail suite",
  ],
  authors: [{ name: "officialum1" }],
  creator: "officialum1",
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "https://inlooklive.com",
    siteName: "InlookLive Webmail Suite",
    title: "InlookLive.com - Next-Gen Outlook Webmail & Private Inboxes",
    description: "Enterprise private webmail with instant inboxes, authentic Outlook design, and sub-100ms real-time verification code extraction.",
  },
  twitter: {
    card: "summary_large_image",
    title: "InlookLive.com - Private Inboxes & Webmail Suite",
    description: "Authentic Outlook aesthetics with real-time OTP extraction and developer REST APIs.",
  },
  icons: {
    icon: [
      { url: "/favicon.ico?v=3", sizes: "any" },
      { url: "/favicon.png?v=3", type: "image/png" },
      { url: "/favicon.svg?v=3", type: "image/svg+xml" },
    ],
    shortcut: "/favicon.ico?v=3",
    apple: "/apple-touch-icon.png?v=3",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        <link rel="icon" href="/favicon.ico?v=3" sizes="any" />
        <link rel="icon" href="/favicon.png?v=3" type="image/png" />
        <link rel="icon" href="/favicon.svg?v=3" type="image/svg+xml" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png?v=3" />
      </head>
      <body className="min-h-screen w-full antialiased bg-white text-[#201f1e]">
        {children}
      </body>
    </html>
  );
}
