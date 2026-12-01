/* ==============================================================
 * Created & Owned by: officialum1
 * Suite: umiskills
 * Project: InlookLive.com (Privacy Policy)
 * ============================================================== */

import React from "react";
import Link from "next/link";
import { Shield, ArrowLeft, Mail, Lock, CheckCircle2, EyeOff, Server, FileText } from "lucide-react";

export const metadata = {
  title: "Privacy Policy - InlookLive.com",
  description: "Official Privacy Policy for InlookLive.com. Learn how we safeguard your email data, OTP verification codes, and personal information.",
};

export default function PrivacyPolicyPage() {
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
            <span className="text-[9px] text-slate-400">Privacy &amp; Security</span>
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
      <main className="max-w-4xl mx-auto px-6 py-12 flex-1 w-full">
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-8 sm:p-12">
          {/* Title Header */}
          <div className="border-b border-slate-100 pb-8 mb-8">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-blue-50 text-blue-700 rounded-full text-xs font-semibold mb-3 border border-blue-200/60">
              <Shield className="w-3.5 h-3.5" />
              <span>Official Privacy Guarantee</span>
            </div>
            <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">Privacy Policy</h1>
            <p className="text-xs text-slate-400 mt-2">
              Effective Date: November 28, 2026 &bull; Last Revised: Today &bull; Governed by InlookLive Security Protocols
            </p>
          </div>

          <div className="space-y-8 text-sm leading-relaxed text-slate-600">
            {/* Highlights Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 bg-slate-50 rounded-xl border border-slate-200/60 text-slate-700">
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-semibold text-xs text-slate-900">Zero Ad Profiling</h4>
                  <p className="text-[11px] text-slate-500 mt-0.5">We never scan your private emails to sell targeted advertising.</p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <Lock className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-semibold text-xs text-slate-900">End-to-End TLS 1.3</h4>
                  <p className="text-[11px] text-slate-500 mt-0.5">All data in transit is encrypted using modern cryptographic ciphers.</p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <EyeOff className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-semibold text-xs text-slate-900">Local OTP Extraction</h4>
                  <p className="text-[11px] text-slate-500 mt-0.5">Verification codes are parsed locally without sharing with third parties.</p>
                </div>
              </div>
            </div>

            {/* Section 1 */}
            <section className="space-y-3">
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <span>1. Commitment to Privacy</span>
              </h2>
              <p>
                At <strong>InlookLive.com</strong>, we believe privacy is a fundamental human right. Unlike commercial webmail providers who monetize your personal correspondence, InlookLive operates as a private, high-integrity communication and verification platform.
              </p>
            </section>

            {/* Section 2 */}
            <section className="space-y-3">
              <h2 className="text-lg font-bold text-slate-900">2. Information We Collect</h2>
              <p>We collect only the bare minimum information necessary to provide reliable email delivery and account security:</p>
              <ul className="list-disc pl-5 space-y-1.5 text-slate-600">
                <li><strong>Account Credentials:</strong> Your username (`@inlooklive.com`), secure password hash (salted and hashed via bcrypt/argon2), and account creation timestamp.</li>
                <li><strong>Email Communications:</strong> Inbound and outbound message payloads (subject, sender, recipient, body text/HTML, attachments) required for display in your personal webmail inbox.</li>
                <li><strong>Technical Telemetry:</strong> Anonymized server logs including request timestamps, IP routing coordinates (for DDoS defense and rate limiting), and MX delivery status codes.</li>
              </ul>
            </section>

            {/* Section 3 */}
            <section className="space-y-3">
              <h2 className="text-lg font-bold text-slate-900">3. How Verification Codes &amp; OTPs Are Processed</h2>
              <p>
                InlookLive includes the proprietary <strong>Sentinel OTP Extraction Engine</strong>. When an email contains a single-use verification code (from services such as Microsoft, OpenAI, Discord, banks, or social media):
              </p>
              <ul className="list-disc pl-5 space-y-1.5 text-slate-600">
                <li>The code is recognized using real-time algorithmic pattern matching.</li>
                <li>The extraction takes place on isolated ingestion nodes without external API dependencies.</li>
                <li>The verification token is visible only to you within your authenticated session.</li>
              </ul>
            </section>

            {/* Section 4 */}
            <section className="space-y-3">
              <h2 className="text-lg font-bold text-slate-900">4. Data Retention &amp; Permanent Inboxes</h2>
              <p>
                InlookLive is a <strong>permanent webmail platform</strong> (not a disposable temp mail). Your mailboxes, folders, flagged messages, and inbox state are retained in your private account until you explicitly choose to delete them. You maintain full sovereignty over your mailbox lifecycle.
              </p>
            </section>

            {/* Section 5 */}
            <section className="space-y-3">
              <h2 className="text-lg font-bold text-slate-900">5. Data Sharing &amp; Third Parties</h2>
              <p>
                We do <strong>not</strong> sell, rent, trade, or transfer your personal data or email contents to data brokers, advertising networks, or unauthorized third parties under any circumstances. Data is only processed by essential operational infrastructure (such as authoritative DNS routing and certified MX relays).
              </p>
            </section>

            {/* Section 6 */}
            <section className="space-y-3">
              <h2 className="text-lg font-bold text-slate-900">6. User Rights &amp; Account Deletion</h2>
              <p>
                You have the right to purge individual emails, empty your Deleted Items folder, or request complete account termination at any time. When an account is terminated, associated mailbox records and stored emails are permanently deleted from database clusters during scheduled maintenance cycles.
              </p>
            </section>

            {/* Section 7 */}
            <section className="space-y-3 border-t border-slate-100 pt-6">
              <h2 className="text-lg font-bold text-slate-900">7. Contact Security Team</h2>
              <p>
                For privacy inquiries, audit verification requests, or security notices, reach our administrative team at:
              </p>
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 text-xs font-mono space-y-1 text-slate-700">
                <div><strong>Platform:</strong> InlookLive.com Enterprise</div>
                <div><strong>Security Desk:</strong> security@inlooklive.com</div>
                <div><strong>Architecture:</strong> Enterprise Private Sentinel</div>
              </div>
            </section>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 py-6 px-6 text-center text-xs text-slate-500">
        <div className="flex flex-wrap justify-center gap-6 mb-3">
          <Link href="/" className="hover:text-blue-600">Home</Link>
          <Link href="/privacy" className="text-blue-600 font-semibold">Privacy Policy</Link>
          <Link href="/terms" className="hover:text-blue-600">Terms of Service</Link>
          <Link href="/security" className="hover:text-blue-600">Security Specs</Link>
          <Link href="/api-docs" className="hover:text-blue-600">API Documentation</Link>
          <Link href="/status" className="hover:text-blue-600">System Status</Link>
        </div>
        <div>
          &copy; 2026 InlookLive.com &bull; Enterprise Privacy Policy
        </div>
      </footer>
    </div>
  );
}
