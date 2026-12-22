/* ==============================================================
 * Created & Owned by: officialum1
 * Suite: umiskills
 * Project: InlookLive.com (OTP Automation Page - Disabled)
 * ============================================================== */

import React from "react";
import Link from "next/link";
import { ShieldAlert, ArrowLeft } from "lucide-react";

export default function OtpToolPage() {
  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
      <div className="max-w-lg w-full bg-white rounded-2xl border border-slate-200 shadow-sm p-8 space-y-4 text-center">
        <div className="w-12 h-12 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center mx-auto">
          <ShieldAlert className="w-6 h-6" />
        </div>
        <h1 className="text-xl font-bold text-slate-900">Automated OTP Harvesting Disabled</h1>
        <p className="text-xs text-slate-600 leading-relaxed">
          Unauthenticated OTP lookup, combo/password/token inputs, and Microsoft Device Code token generation have been permanently disabled.
          Sign in to your verified <strong>@inlooklive.com</strong> account to view your own emails.
        </p>
        <div className="pt-2 flex justify-center gap-3">
          <Link
            href="/mail"
            className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs font-semibold"
          >
            Open Webmail
          </Link>
          <Link
            href="/"
            className="px-4 py-2 border border-slate-200 text-slate-700 hover:bg-slate-50 rounded-lg text-xs font-semibold inline-flex items-center gap-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Home</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
