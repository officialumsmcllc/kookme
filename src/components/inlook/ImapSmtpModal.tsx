/* ==============================================================
 * Created & Owned by: officialum1
 * Suite: umiskills
 * Project: InlookLive.com (IMAP & SMTP Server Configuration Modal)
 * ============================================================== */

"use client";

import React, { useState } from "react";
import {
  Server,
  X,
  Copy,
  Check,
  Smartphone,
  Laptop,
  ShieldCheck,
  Mail,
  Send,
  HelpCircle,
  ExternalLink,
} from "lucide-react";

interface ImapSmtpModalProps {
  isOpen: boolean;
  onClose: () => void;
  userEmail?: string;
}

export const ImapSmtpModal: React.FC<ImapSmtpModalProps> = ({
  isOpen,
  onClose,
  userEmail = "you@inlooklive.com",
}) => {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleCopy = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="bg-gradient-to-r from-blue-600 via-blue-700 to-indigo-700 text-white p-5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center">
              <Server className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">IMAP &amp; SMTP Server Settings</h2>
              <p className="text-[11px] text-blue-100">
                Connect your InlookLive account to iPhone, Android, or Outlook Desktop
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg hover:bg-white/20 flex items-center justify-center text-white/80 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 space-y-5 overflow-y-auto text-xs text-slate-700">
          {/* User Account Capsule */}
          <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Mail className="w-4 h-4 text-blue-600" />
              <span className="text-slate-500 font-medium">Your Inlook Handle:</span>
              <strong className="text-slate-900 font-mono">{userEmail}</strong>
            </div>
            <span className="text-[10px] bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full font-bold">
              SSL / TLS Enabled
            </span>
          </div>

          {/* 1. IMAP Incoming Settings */}
          <div className="space-y-2 border border-slate-200 rounded-xl p-4 bg-white shadow-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-blue-600" />
                <h3 className="font-bold text-slate-900 text-xs uppercase tracking-wide">
                  Incoming Mail (IMAP)
                </h3>
              </div>
              <span className="text-[10px] font-mono text-slate-400">RFC 3501 Compliant</span>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase">Server Hostname</label>
                <div className="flex items-center justify-between bg-slate-50 p-2 rounded-lg border border-slate-200 mt-1 font-mono text-[11px]">
                  <span>imap.inlooklive.com</span>
                  <button
                    onClick={() => handleCopy("imap.inlooklive.com", "imap_host")}
                    className="text-slate-400 hover:text-blue-600 cursor-pointer"
                  >
                    {copiedKey === "imap_host" ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase">Port &amp; Security</label>
                <div className="flex items-center justify-between bg-slate-50 p-2 rounded-lg border border-slate-200 mt-1 font-mono text-[11px]">
                  <span>Port 993 (SSL/TLS)</span>
                  <button
                    onClick={() => handleCopy("993", "imap_port")}
                    className="text-slate-400 hover:text-blue-600 cursor-pointer"
                  >
                    {copiedKey === "imap_port" ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* 2. SMTP Outgoing Settings */}
          <div className="space-y-2 border border-slate-200 rounded-xl p-4 bg-white shadow-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-indigo-600" />
                <h3 className="font-bold text-slate-900 text-xs uppercase tracking-wide">
                  Outgoing Mail (SMTP)
                </h3>
              </div>
              <span className="text-[10px] font-mono text-slate-400">RFC 5321 Compliant</span>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase">Server Hostname</label>
                <div className="flex items-center justify-between bg-slate-50 p-2 rounded-lg border border-slate-200 mt-1 font-mono text-[11px]">
                  <span>smtp.inlooklive.com</span>
                  <button
                    onClick={() => handleCopy("smtp.inlooklive.com", "smtp_host")}
                    className="text-slate-400 hover:text-blue-600 cursor-pointer"
                  >
                    {copiedKey === "smtp_host" ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase">Port &amp; Security</label>
                <div className="flex items-center justify-between bg-slate-50 p-2 rounded-lg border border-slate-200 mt-1 font-mono text-[11px]">
                  <span>Port 587 (STARTTLS)</span>
                  <button
                    onClick={() => handleCopy("587", "smtp_port")}
                    className="text-slate-400 hover:text-blue-600 cursor-pointer"
                  >
                    {copiedKey === "smtp_port" ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* 3. Setup Steps for Mobile / Desktop */}
          <div className="bg-blue-50/60 rounded-xl p-4 border border-blue-100 space-y-2">
            <h4 className="font-bold text-blue-900 text-xs flex items-center gap-1.5">
              <Smartphone className="w-3.5 h-3.5 text-blue-600" />
              <span>How to add to iPhone / Android Mail Apps</span>
            </h4>
            <ol className="list-decimal pl-4 space-y-1 text-[11px] text-blue-900/80">
              <li>Open your phone&apos;s Settings &gt; Mail &gt; Accounts &gt; Add Account &gt; <strong>Other</strong>.</li>
              <li>Select <strong>Add Mail Account</strong> and enter your `@inlooklive.com` email and password.</li>
              <li>Enter Hostname: <code className="bg-white/80 px-1 rounded font-bold">imap.inlooklive.com</code> and SMTP: <code className="bg-white/80 px-1 rounded font-bold">smtp.inlooklive.com</code>.</li>
              <li>Save and enable Mail synchronization.</li>
            </ol>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-[11px] text-slate-500">
          <div>
            Powered by <strong>InlookLive Engine</strong>
          </div>
          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg transition-colors cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
