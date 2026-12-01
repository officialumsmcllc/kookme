/* ==============================================================
 * Created & Owned by: officialum1
 * Suite: umiskills
 * Project: InlookLive.com (Hotmail & Outlook 1-Second Connection Modal)
 * ============================================================== */

"use client";

import React, { useState, useEffect } from "react";
import {
  X,
  Mail,
  Lock,
  Zap,
  Check,
  Copy,
  RefreshCw,
  Sparkles,
  AlertCircle,
  ExternalLink,
  ShieldCheck,
  ClipboardPaste,
} from "lucide-react";

interface HotmailConnectModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConnectSuccess?: (mailbox: string) => void;
  initialEmail?: string;
}

export const HotmailConnectModal: React.FC<HotmailConnectModalProps> = ({
  isOpen,
  onClose,
  onConnectSuccess,
  initialEmail,
}) => {
  // Input fields
  const [comboInput, setComboInput] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [token, setToken] = useState("");

  useEffect(() => {
    if (isOpen && initialEmail && (initialEmail.toLowerCase().includes("@outlook.") || initialEmail.toLowerCase().includes("@hotmail."))) {
      setEmail(initialEmail);
      setError(null);
      setResult(null);
    }
  }, [isOpen, initialEmail]);

  // States
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{
    otp?: string;
    subject?: string;
    sender?: string;
    mailbox?: string;
    message?: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const handleClearFields = () => {
    setComboInput("");
    setEmail("");
    setPassword("");
    setToken("");
    setError(null);
    setResult(null);
  };

  const handleComboChange = (val: string) => {
    setComboInput(val);
    if (val.includes("|")) {
      const parts = val.split("|").map((p) => p.trim());
      if (parts[0]) setEmail(parts[0]);
      if (parts[1]) setPassword(parts[1]);
      if (parts[2]) setToken(parts[2]);
    }
  };

  const handleConnect = async () => {
    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const finalEmail = (email || comboInput.split("|")[0] || "").trim();
      const finalPass = (
        password ||
        (comboInput.includes("|") ? comboInput.split("|")[1] : "") ||
        ""
      ).trim();
      const finalToken = (
        token ||
        (comboInput.split("|").length > 2 ? comboInput.split("|")[2] : "") ||
        ""
      ).trim();

      if (!finalEmail) {
        throw new Error("Please enter your Hotmail or Outlook email address");
      }

      const res = await fetch("/api/sync/hotmail", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: finalEmail,
          password: finalPass,
          token: finalToken,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to connect Hotmail account");
      }

      setResult({
        otp: data.latestOtp,
        subject: data.latestSubject,
        sender: data.latestSender,
        mailbox: data.email,
        message: data.message,
      });

      if (onConnectSuccess && data.email) {
        onConnectSuccess(data.email);
      }
    } catch (err: any) {
      setError(err.message || "An unexpected error occurred");
    } finally {
      setLoading(false);
    }
  };

  const handleCopyCode = () => {
    if (result?.otp) {
      navigator.clipboard.writeText(result.otp);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-lg overflow-hidden flex flex-col max-h-[92vh]">
        {/* Modal Header (Microsoft Outlook Blue) */}
        <div className="bg-gradient-to-r from-[#0078d4] via-[#106ebe] to-[#005a9e] text-white p-5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center shadow-inner">
              <Mail className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                Connect Hotmail / Outlook
                <span className="text-[10px] font-semibold bg-white/20 text-white px-2 py-0.5 rounded-full border border-white/30">
                  ⚡ 1-Sec Delivery
                </span>
              </h2>
              <p className="text-[11px] text-blue-100">
                Link any @hotmail.com or @outlook.com to receive live OTPs inside InlookLive
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 overflow-y-auto space-y-4">
          {/* Quick Paste Bar */}
          <div className="p-3 bg-blue-50/70 border border-blue-200 rounded-xl space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-blue-900 flex items-center gap-1.5">
                <ClipboardPaste className="w-3.5 h-3.5 text-blue-700" />
                Quick Combo Paste (email|password|token)
              </span>
              <button
                type="button"
                onClick={handleClearFields}
                className="text-[10px] font-semibold text-blue-700 hover:text-blue-800 bg-white border border-blue-200 px-2 py-0.5 rounded shadow-2xs flex items-center gap-1 cursor-pointer transition-colors"
              >
                Clear Fields
              </button>
            </div>
            <input
              type="text"
              value={comboInput}
              onChange={(e) => handleComboChange(e.target.value)}
              placeholder="user@outlook.com|password|M.C555_BAY..."
              className="w-full text-xs px-3 py-2 bg-white border border-blue-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 font-mono text-slate-800"
            />
            <span className="text-[10px] text-blue-800/80 block">
              Standard format: <code>user@outlook.com|password|refresh_token</code>
            </span>
          </div>

          {/* Normal Input Fields */}
          <div className="space-y-3 pt-1">
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1 flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5 text-blue-600" />
                Hotmail / Outlook Email Address
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="official@hotmail.com or @outlook.com"
                className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 font-mono"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1 flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-blue-600" />
                Account Password (Optional if using Token)
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 font-mono"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1 flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                Microsoft OAuth2 Refresh Token (Recommended)
              </label>
              <input
                type="text"
                value={token}
                onChange={(e) => setToken(e.target.value)}
                placeholder="M.C555_BAY.0.U..."
                className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 font-mono"
              />
            </div>
          </div>

          {/* Feature Highlights */}
          <div className="grid grid-cols-2 gap-2 p-3 bg-slate-50 border border-slate-200 rounded-xl text-[11px] text-slate-600">
            <div className="flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>Zero Browser Login</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5 text-amber-500 shrink-0" />
              <span>1-Second OTP Detection</span>
            </div>
          </div>

          {/* Error Banner */}
          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-700 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Live Result Box */}
          {result && (
            <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl space-y-3 animate-in fade-in">
              <div className="flex items-center justify-between text-xs font-semibold text-emerald-800">
                <span className="flex items-center gap-1.5">
                  <Check className="w-4 h-4 text-emerald-600" />
                  {result.message}
                </span>
                <span className="text-[10px] bg-emerald-200/60 text-emerald-900 px-2 py-0.5 rounded-full font-mono">
                  {result.mailbox}
                </span>
              </div>

              {result.otp && (
                <div className="p-3 bg-white rounded-lg border border-emerald-200 flex items-center justify-between shadow-xs">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">
                      Auto-Detected Verification Code
                    </span>
                    <span className="text-3xl font-black text-blue-600 font-mono tracking-widest block my-0.5">
                      {result.otp}
                    </span>
                    <span className="text-[11px] text-slate-500 block truncate max-w-[260px]">
                      {result.sender} &bull; {result.subject}
                    </span>
                  </div>
                  <button
                    onClick={handleCopyCode}
                    className="px-3.5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer shadow-sm"
                  >
                    {copied ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-white" /> Copied!
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5 text-white" /> Copy Code
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between">
          <span className="text-[11px] text-slate-500">
            Auto-syncs into InlookLive Inbox
          </span>
          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="px-4 py-2 border border-slate-300 rounded-lg text-xs font-medium text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              Close
            </button>
            <button
              onClick={handleConnect}
              disabled={loading}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-60 shadow-sm"
            >
              {loading ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  Connecting Hotmail...
                </>
              ) : (
                <>
                  <Zap className="w-3.5 h-3.5" />
                  Connect &amp; Get OTP
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
