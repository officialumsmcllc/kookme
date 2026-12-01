/* ==============================================================
 * Created & Owned by: officialum1
 * Suite: umiskills
 * Project: InlookLive.com (Developer API Documentation)
 * ============================================================== */

import React from "react";
import Link from "next/link";
import {
  Code,
  ArrowLeft,
  Mail,
  Copy,
  Terminal,
  Zap,
  KeyRound,
  Inbox,
  Check,
  Send,
} from "lucide-react";

export const metadata = {
  title: "Developer REST API & Webhooks - InlookLive.com",
  description: "Automate mailbox creation, poll verification OTP codes, and handle inbound webhook events with the InlookLive Developer API.",
};

export default function ApiDocsPage() {
  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-800 font-sans flex flex-col justify-between">
      {/* Top Header */}
      <header className="h-[60px] bg-white border-b border-slate-200 px-6 flex items-center justify-between sticky top-0 z-30 shadow-xs">
        <Link href="/" className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center text-white font-bold shadow-md shadow-blue-500/20">
            <Mail className="w-4 h-4" />
          </div>
          <div className="flex flex-col">
            <div className="flex items-center gap-1.5 leading-none">
              <span className="font-bold text-base tracking-tight text-slate-900">InlookLive</span>
              <span className="text-[10px] bg-blue-100 text-blue-700 px-1.5 py-0.5 rounded font-mono font-medium">.com</span>
            </div>
            <span className="text-[9px] text-slate-400">Developer API</span>
          </div>
        </Link>

        <div className="flex items-center gap-4 text-xs font-semibold">
          <Link href="/" className="text-slate-600 hover:text-blue-600 flex items-center gap-1">
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Home</span>
          </Link>
          <Link href="/mail" className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors shadow-xs">
            Open Webmail
          </Link>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto px-6 py-12 flex-1 w-full space-y-10">
        <div className="space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-blue-50 text-blue-700 rounded-full text-xs font-semibold border border-blue-200">
            <Code className="w-3.5 h-3.5" />
            <span>Developer REST API v2.0</span>
          </div>
          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
            Developer API &amp; Bot Automation
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed max-w-2xl">
            Integrate InlookLive into your automated testing frameworks, QA pipelines, and Discord/Telegram bots to dynamically spin up permanent inboxes and instantly extract OTP codes.
          </p>
        </div>

        {/* Base URL */}
        <div className="p-4 bg-slate-900 text-white rounded-xl border border-slate-800 font-mono text-xs flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-slate-400">Base URL:</span>
            <span className="text-blue-400 font-bold">https://inlooklive.com/api</span>
          </div>
          <span className="text-[10px] bg-slate-800 text-slate-300 px-2 py-0.5 rounded">JSON / HTTPS</span>
        </div>

        {/* Endpoints Breakdown */}
        <div className="space-y-8">
          {/* Endpoint 1: Generate Mailbox */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-4">
            <div className="flex items-center gap-3">
              <span className="px-2.5 py-1 bg-emerald-100 text-emerald-800 font-mono font-bold text-xs rounded">POST</span>
              <code className="text-sm font-bold text-slate-900">/api/mailboxes</code>
              <span className="text-xs text-slate-500 ml-auto hidden sm:inline">Create or generate inbox</span>
            </div>
            <p className="text-xs text-slate-600">
              Creates a new private mailbox under the `@inlooklive.com` domain. You can supply an optional custom address or let the system auto-generate a random secure handle.
            </p>

            <div className="bg-slate-900 text-slate-200 p-4 rounded-xl font-mono text-xs overflow-x-auto">
              <div className="text-slate-500 mb-2"># Request Example (cURL)</div>
              <div>curl -X POST https://inlooklive.com/api/mailboxes \</div>
              <div>&nbsp;&nbsp;-H &quot;Content-Type: application/json&quot; \</div>
              <div>&nbsp;&nbsp;-H &quot;x-inlook-api-key: YOUR_INLOOK_API_KEY&quot; \</div>
              <div>&nbsp;&nbsp;-d &apos;&#123;&quot;address&quot;: &quot;bot-tester@inlooklive.com&quot;&#125;&apos;</div>
            </div>
          </div>

          {/* Endpoint 2: Intercept OTP Code */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-4">
            <div className="flex items-center gap-3">
              <span className="px-2.5 py-1 bg-blue-100 text-blue-800 font-mono font-bold text-xs rounded">GET</span>
              <code className="text-sm font-bold text-slate-900">/api/otp?mailbox=&#123;address&#125;</code>
              <span className="text-xs text-slate-500 ml-auto hidden sm:inline">Sub-100ms OTP Poller</span>
            </div>
            <p className="text-xs text-slate-600">
              Retrieves the latest auto-extracted verification code for the specified mailbox. Pass <code className="bg-slate-100 px-1 rounded">x-inlook-api-key</code> for authenticated bot access.
            </p>

            <div className="bg-slate-900 text-slate-200 p-4 rounded-xl font-mono text-xs overflow-x-auto">
              <div className="text-slate-500 mb-2"># Response Payload (200 OK)</div>
              <pre className="text-emerald-400">
{`{
  "success": true,
  "found": true,
  "mailbox": "official@inlooklive.com",
  "otp": "849201",
  "subject": "Security code: 849201 for Microsoft services",
  "sender": "account-security-noreply@accountprotection.microsoft.com",
  "receivedAt": "2026-11-28T09:20:00.000Z"
}`}
              </pre>
            </div>
          </div>

          {/* Endpoint 3: List Mailbox Emails */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-4">
            <div className="flex items-center gap-3">
              <span className="px-2.5 py-1 bg-blue-100 text-blue-800 font-mono font-bold text-xs rounded">GET</span>
              <code className="text-sm font-bold text-slate-900">/api/emails?mailbox=&#123;address&#125;</code>
              <span className="text-xs text-slate-500 ml-auto hidden sm:inline">Fetch full messages</span>
            </div>
            <p className="text-xs text-slate-600">
              Returns full email metadata including HTML body, preview, read state, and detected security verification tokens.
            </p>

            <div className="bg-slate-900 text-slate-200 p-4 rounded-xl font-mono text-xs overflow-x-auto">
              <div className="text-slate-500 mb-2"># Python Automation Snippet</div>
              <pre className="text-blue-300">
{`import requests, time

MAILBOX = "mybot@inlooklive.com"
HEADERS = {"x-inlook-api-key": "YOUR_INLOOK_API_KEY"}

# Poll for verification code with 2s interval
for _ in range(15):
    res = requests.get(
        f"https://inlooklive.com/api/otp?mailbox={MAILBOX}",
        headers=HEADERS,
    ).json()
    if res.get("otp"):
        print(f"Extracted OTP: {res['otp']}")
        break
    time.sleep(2)`}
              </pre>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 py-6 px-6 text-center text-xs text-slate-500">
        <div className="flex flex-wrap justify-center gap-6 mb-3">
          <Link href="/" className="hover:text-blue-600">Home</Link>
          <Link href="/privacy" className="hover:text-blue-600">Privacy Policy</Link>
          <Link href="/terms" className="hover:text-blue-600">Terms of Service</Link>
          <Link href="/security" className="hover:text-blue-600">Security Specs</Link>
          <Link href="/api-docs" className="text-blue-600 font-semibold">API Documentation</Link>
          <Link href="/status" className="hover:text-blue-600">System Status</Link>
        </div>
        <div>
          &copy; 2026 InlookLive.com &bull; Enterprise Developer API
        </div>
      </footer>
    </div>
  );
}
