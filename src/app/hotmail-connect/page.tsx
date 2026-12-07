/* ==============================================================
 * Created & Owned by: officialum1
 * Suite: umiskills
 * Project: InlookLive.com (Outlook-Style Webmail Platform)
 * ============================================================== */

"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowLeft, KeyRound, Mail, ShieldCheck } from "lucide-react";
import { HotmailConnectModal } from "@/components/inlook/HotmailConnectModal";

export default function HotmailConnectPage() {
  const [open, setOpen] = useState(true);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      <header className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-red-600 text-white flex items-center justify-center font-black shadow-xs">
            <Mail className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-base font-bold text-slate-900">Hotmail &amp; Outlook Token Studio</h1>
            <p className="text-xs text-slate-500">InlookLive.com • Direct Microsoft OAuth2 Connector</p>
          </div>
        </div>
        <Link
          href="/mail"
          className="px-4 py-2 bg-slate-900 hover:bg-black text-white rounded-lg text-xs font-semibold flex items-center gap-2 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Webmail</span>
        </Link>
      </header>

      <main className="flex-1 max-w-3xl w-full mx-auto px-6 py-12 space-y-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-8 shadow-xs space-y-4 text-center">
          <div className="w-12 h-12 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center mx-auto">
            <KeyRound className="w-6 h-6" />
          </div>
          <h2 className="text-xl font-bold text-slate-900">Generate &amp; Link Microsoft Refresh Token</h2>
          <p className="text-sm text-slate-600 max-w-lg mx-auto">
            Authenticate with your Outlook or Hotmail account in 1 click, capture your permanent OAuth2 refresh token, and sync emails directly into your InlookLive inbox.
          </p>
          <div className="pt-2 flex items-center justify-center gap-3">
            <button
              onClick={() => setOpen(true)}
              className="px-6 py-3 bg-red-600 hover:bg-red-700 text-white rounded-xl text-sm font-bold shadow-md shadow-red-600/20 cursor-pointer"
            >
              Launch Token Generator
            </button>
            <Link
              href="/otp-tool"
              className="px-5 py-3 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-sm font-semibold"
            >
              Open Live OTP Tool
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div className="bg-white p-4 rounded-xl border border-slate-200">
            <div className="font-bold text-slate-900 flex items-center gap-1.5 mb-1">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>MySQL Persisted</span>
            </div>
            <p className="text-slate-500">All connected tokens are securely saved in MySQL and never lost on deploy.</p>
          </div>
          <div className="bg-white p-4 rounded-xl border border-slate-200">
            <div className="font-bold text-slate-900 mb-1">2-Second Sync</div>
            <p className="text-slate-500">Real-time polling delivers verification codes and emails in seconds.</p>
          </div>
          <div className="bg-white p-4 rounded-xl border border-slate-200">
            <div className="font-bold text-slate-900 mb-1">1-Click Copy</div>
            <p className="text-slate-500">Copy your Refresh Token or full Email|Pass|Token combo instantly.</p>
          </div>
        </div>
      </main>

      <HotmailConnectModal
        isOpen={open}
        onClose={() => setOpen(false)}
      />
    </div>
  );
}
