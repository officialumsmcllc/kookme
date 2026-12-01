/* ==============================================================
 * Created & Owned by: officialum1
 * Suite: umiskills
 * Project: InlookLive.com (Terms of Service)
 * ============================================================== */

import React from "react";
import Link from "next/link";
import { Scale, ArrowLeft, Mail, AlertTriangle, ShieldCheck, CheckCircle2 } from "lucide-react";

export const metadata = {
  title: "Terms of Service - InlookLive.com",
  description: "Terms and Conditions governing the use of InlookLive.com private webmail and API services.",
};

export default function TermsOfServicePage() {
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
            <span className="text-[9px] text-slate-400">Terms of Service</span>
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
          <div className="border-b border-slate-100 pb-8 mb-8">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-indigo-50 text-indigo-700 rounded-full text-xs font-semibold mb-3 border border-indigo-200/60">
              <Scale className="w-3.5 h-3.5" />
              <span>Platform Legal Agreement</span>
            </div>
            <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">Terms of Service</h1>
            <p className="text-xs text-slate-400 mt-2">
              Last Updated: November 28, 2026 &bull; Standard Commercial Terms &bull; InlookLive Enterprise
            </p>
          </div>

          <div className="space-y-8 text-sm leading-relaxed text-slate-600">
            <section className="space-y-3">
              <h2 className="text-lg font-bold text-slate-900">1. Acceptance of Terms</h2>
              <p>
                By creating an account, accessing the webmail client, or using the InlookLive automation API, you agree to be bound by these Terms of Service. If you do not agree to these terms, you must refrain from using the platform.
              </p>
            </section>

            <section className="space-y-3">
              <h2 className="text-lg font-bold text-slate-900">2. Account Eligibility &amp; Security</h2>
              <p>
                When registering for an `@inlooklive.com` account, you are responsible for maintaining the confidentiality of your credentials. You agree to:
              </p>
              <ul className="list-disc pl-5 space-y-1.5 text-slate-600">
                <li>Provide accurate credentials upon signup.</li>
                <li>Never share master administrative tokens or passwords.</li>
                <li>Immediately report any unauthorized access or security breaches.</li>
              </ul>
            </section>

            <section className="space-y-3">
              <h2 className="text-lg font-bold text-slate-900">3. Acceptable Use Policy (Anti-Abuse)</h2>
              <div className="p-4 bg-amber-50 rounded-xl border border-amber-200 text-amber-900 space-y-2">
                <div className="flex items-center gap-2 font-bold text-xs uppercase tracking-wide">
                  <AlertTriangle className="w-4 h-4 text-amber-600" />
                  <span>Strict Prohibitions</span>
                </div>
                <p className="text-xs">
                  InlookLive enforces strict zero-tolerance policies against malicious activity. You agree NOT to use InlookLive services to:
                </p>
                <ul className="list-disc pl-5 space-y-1 text-xs text-amber-800">
                  <li>Distribute unsolicited bulk email (spam) or commercial marketing campaigns without recipient consent.</li>
                  <li>Conduct phishing, identity spoofing, fraud, or credential harvesting operations.</li>
                  <li>Transmit malware, spyware, ransomware, or malicious payload links.</li>
                  <li>Interfere with or overload the MX ingestion clusters, API nodes, or database infrastructure.</li>
                </ul>
              </div>
            </section>

            <section className="space-y-3">
              <h2 className="text-lg font-bold text-slate-900">4. Service Availability &amp; SLA</h2>
              <p>
                We strive to maintain a 99.99% service availability uptime for inbound email delivery and verification code interception. However, occasional scheduled maintenance windows, network upgrades, or unforeseen upstream DNS incidents may cause brief interruptions.
              </p>
            </section>

            <section className="space-y-3">
              <h2 className="text-lg font-bold text-slate-900">5. Intellectual Property &amp; Branding</h2>
              <p>
                The InlookLive platform, Sentinel OTP engine, user interface designs, custom SVGs, and automated tooling are the exclusive proprietary property of InlookLive.com. Unauthorized copying, reverse engineering, or redistributing the source code without permission is strictly prohibited.
              </p>
            </section>

            <section className="space-y-3">
              <h2 className="text-lg font-bold text-slate-900">6. Termination of Service</h2>
              <p>
                We reserve the right to suspend or terminate accounts that violate the Acceptable Use Policy or generate abuse complaints from upstream mail providers, without prior notice.
              </p>
            </section>

            <section className="space-y-3 border-t border-slate-100 pt-6">
              <h2 className="text-lg font-bold text-slate-900">7. Inquiries &amp; Legal Notices</h2>
              <p>
                For legal correspondence, abuse reporting, or copyright notifications, please reach:
              </p>
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 text-xs font-mono text-slate-700">
                support@inlooklive.com &bull; legal@inlooklive.com
              </div>
            </section>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 py-6 px-6 text-center text-xs text-slate-500">
        <div className="flex flex-wrap justify-center gap-6 mb-3">
          <Link href="/" className="hover:text-blue-600">Home</Link>
          <Link href="/privacy" className="hover:text-blue-600">Privacy Policy</Link>
          <Link href="/terms" className="text-blue-600 font-semibold">Terms of Service</Link>
          <Link href="/security" className="hover:text-blue-600">Security Specs</Link>
          <Link href="/api-docs" className="hover:text-blue-600">API Documentation</Link>
          <Link href="/status" className="hover:text-blue-600">System Status</Link>
        </div>
        <div>
          &copy; 2026 InlookLive.com &bull; All rights reserved.
        </div>
      </footer>
    </div>
  );
}
