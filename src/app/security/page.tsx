/* ==============================================================
 * Created & Owned by: officialum1
 * Suite: umiskills
 * Project: InlookLive.com (Security Architecture)
 * ============================================================== */

import React from "react";
import Link from "next/link";
import {
  ShieldCheck,
  ArrowLeft,
  Mail,
  Lock,
  Cpu,
  Server,
  CheckCircle2,
  Database,
} from "lucide-react";

export const metadata = {
  title: "Security Architecture & Cryptography - InlookLive.com",
  description: "Enterprise security architecture, sub-100ms OTP Sentinel engine, TLS 1.3 transit encryption, and MySQL schema isolation at InlookLive.com.",
};

export default function SecurityPage() {
  const securityPillars = [
    {
      icon: <Lock className="w-5 h-5 text-red-600" />,
      title: "TLS 1.3 In-Transit Encryption",
      desc: "Every interaction across webmail, REST endpoints, and MX ingestion utilizes TLS 1.3 ciphers with HTTP Strict Transport Security (HSTS) preloaded.",
    },
    {
      icon: <Cpu className="w-5 h-5 text-rose-600" />,
      title: "Sentinel Sub-100ms OTP Engine",
      desc: "Proprietary algorithmic regex engine that intercepts 4-to-8 digit verification tokens directly on receipt without sending raw data to external AI models.",
    },
    {
      icon: <Database className="w-5 h-5 text-emerald-600" />,
      title: "Transactional Storage Layer",
      desc: "User accounts use per-user salted scrypt hashes. When MySQL is enabled, deletions run inside explicit transactions. Local-only development mode uses atomic JSON snapshots.",
    },
    {
      icon: <Server className="w-5 h-5 text-purple-600" />,
      title: "SPF, DKIM & DMARC Validation",
      desc: "Strict cryptographic validation on incoming mail payloads ensures spoofed senders and phishing attempts are rejected or isolated in real-time.",
    },
  ];

  return (
    <div className="min-h-screen bg-[#ffffff] text-slate-800 font-sans flex flex-col justify-between">
      {/* Top Header */}
      <header className="h-[60px] bg-white border-b border-slate-200 px-6 flex items-center justify-between sticky top-0 z-30 shadow-xs">
        <Link href="/" className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-red-600 to-rose-600 flex items-center justify-center text-white font-bold shadow-md shadow-red-500/20">
            <Mail className="w-4 h-4" />
          </div>
          <div className="flex flex-col">
            <div className="flex items-center gap-1.5 leading-none">
              <span className="font-bold text-base tracking-tight text-slate-900">InlookLive</span>
              <span className="text-[10px] bg-red-100 text-red-700 px-1.5 py-0.5 rounded font-mono font-medium">.com</span>
            </div>
            <span className="text-[9px] text-slate-400">Sentinel Security</span>
          </div>
        </Link>

        <div className="flex items-center gap-4 text-xs font-semibold">
          <Link href="/" className="text-slate-600 hover:text-red-600 flex items-center gap-1">
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Home</span>
          </Link>
          <Link href="/mail" className="px-3.5 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors shadow-xs">
            Open Webmail
          </Link>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto px-6 py-12 flex-1 w-full space-y-10">
        {/* Hero Section */}
        <div className="text-center max-w-2xl mx-auto space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-emerald-50 text-emerald-700 rounded-full text-xs font-semibold border border-emerald-200">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>Enterprise Security Whitepaper</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
            Built from Ground Up for High-Speed Security &amp; Privacy
          </h1>
          <p className="text-sm text-slate-600">
            InlookLive combines authentic enterprise webmail ergonomics with sub-100ms automated verification processing and zero data-mining.
          </p>
        </div>

        {/* 4 Pillars Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {securityPillars.map((p, idx) => (
            <div key={idx} className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow space-y-2">
              <div className="w-10 h-10 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-center">
                {p.icon}
              </div>
              <h3 className="font-bold text-slate-900 text-base">{p.title}</h3>
              <p className="text-xs text-slate-600 leading-relaxed">{p.desc}</p>
            </div>
          ))}
        </div>

        {/* Ingestion & Extraction Architecture */}
        <div className="bg-slate-900 text-white p-8 rounded-2xl border border-slate-800 shadow-xl space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-4">
            <div>
              <span className="text-[10px] font-mono uppercase tracking-widest text-red-400 font-bold">Architecture Protocol</span>
              <h2 className="text-lg font-bold text-white">How Inlook Sentinel Ingestion Works</h2>
            </div>
            <div className="flex items-center gap-2 text-xs font-mono text-emerald-400 bg-emerald-950/60 px-3 py-1 rounded-full border border-emerald-700/50">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
              <span>Real-Time Ingestion</span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs font-mono">
            <div className="p-4 bg-slate-800/80 rounded-xl border border-slate-700/80 space-y-2">
              <div className="text-red-400 font-bold">1. MX Ingestion</div>
              <p className="text-slate-300 text-[11px] leading-relaxed">
                Inbound mail lands on <code className="text-white">mail.inlooklive.com</code> via TLS-enforced port 25 relay.
              </p>
            </div>
            <div className="p-4 bg-slate-800/80 rounded-xl border border-slate-700/80 space-y-2">
              <div className="text-rose-400 font-bold">2. Local OTP Extract</div>
              <p className="text-slate-300 text-[11px] leading-relaxed">
                Sub-100ms algorithmic parser isolates security tokens without executing untrusted external scripts.
              </p>
            </div>
            <div className="p-4 bg-slate-800/80 rounded-xl border border-slate-700/80 space-y-2">
              <div className="text-emerald-400 font-bold">3. Database &amp; Delivery</div>
              <p className="text-slate-300 text-[11px] leading-relaxed">
                Persistent MySQL record committed. Authenticated webmail inbox receives instant live notification.
              </p>
            </div>
          </div>
        </div>

        {/* Security Checklist */}
        <div className="bg-white p-8 rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <h3 className="font-bold text-slate-900 text-base">Security Best Practices &amp; Hardening</h3>
          <ul className="space-y-2.5 text-xs text-slate-600">
            <li className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span><strong>No Plaintext Passwords:</strong> New and reset passwords are hashed with per-user salted <code>scrypt</code> before persistence.</span>
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span><strong>Admin Role Authorization:</strong> Administrative routes require an active HttpOnly server session belonging to an admin role account.</span>
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span><strong>Rate Limiting &amp; Anti-Bruteforce:</strong> Authentication endpoints enforce sliding-window IP throttles.</span>
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span><strong>No Third-Party Ad Trackers:</strong> Zero Google Analytics, Facebook Pixels, or external ad tracking beacons.</span>
            </li>
          </ul>
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 py-6 px-6 text-center text-xs text-slate-500">
        <div className="flex flex-wrap justify-center gap-6 mb-3">
          <Link href="/" className="hover:text-red-600">Home</Link>
          <Link href="/privacy" className="hover:text-red-600">Privacy Policy</Link>
          <Link href="/terms" className="hover:text-red-600">Terms of Service</Link>
          <Link href="/security" className="text-red-600 font-semibold">Security Specs</Link>
          <Link href="/api-docs" className="hover:text-red-600">API Documentation</Link>
          <Link href="/status" className="hover:text-red-600">System Status</Link>
        </div>
        <div>
          &copy; 2026 InlookLive.com &bull; Security &amp; Compliance
        </div>
      </footer>
    </div>
  );
}
