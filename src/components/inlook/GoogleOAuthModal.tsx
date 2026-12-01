/* ==============================================================
 * Created & Owned by: officialum1
 * Suite: umiskills
 * Project: InlookLive.com (Google OAuth2 & Gmail Sync Modal)
 * ============================================================== */

"use client";

import React, { useState } from "react";
import {
  X,
  KeyRound,
  Shield,
  Zap,
  Check,
  Copy,
  RefreshCw,
  Sparkles,
  AlertCircle,
  ChevronDown,
  ChevronUp,
  ClipboardPaste,
} from "lucide-react";

interface GoogleOAuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSyncSuccess?: (mailbox: string) => void;
}

export const GoogleOAuthModal: React.FC<GoogleOAuthModalProps> = ({
  isOpen,
  onClose,
  onSyncSuccess,
}) => {
  const [tab, setTab] = useState<"oauth" | "app_password">("oauth");

  // Single-line combo paste
  const [comboInput, setComboInput] = useState("");

  // Clean inputs
  const [gmailAddress, setGmailAddress] = useState("");
  const [refreshToken, setRefreshToken] = useState("");

  // Advanced toggles
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [customClientId, setCustomClientId] = useState("");
  const [customClientSecret, setCustomClientSecret] = useState("");

  // App Password inputs
  const [appEmail, setAppEmail] = useState("");
  const [appPassword, setAppPassword] = useState("");

  // Status & result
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

  // Smart Combo parser (supports email|token or email|pass|token)
  const handleComboChange = (val: string) => {
    setComboInput(val);
    const trimmed = val.trim();
    if (trimmed.includes("|")) {
      const parts = trimmed.split("|").map((p) => p.trim());
      if (parts[0] && parts[0].includes("@")) {
        setGmailAddress(parts[0]);
      }
      if (parts.length === 2 && parts[1]) {
        setRefreshToken(parts[1]);
      } else if (parts.length >= 3 && parts[2]) {
        // email|pass|refreshToken format
        setRefreshToken(parts[2]);
      }
    }
  };

  const handleAutoFillDemo = () => {
    setComboInput("official.dev@gmail.com|demo_1//04mZkP-mockRefreshTokenFromGoogleCloud");
    setGmailAddress("official.dev@gmail.com");
    setRefreshToken("demo_1//04mZkP-mockRefreshTokenFromGoogleCloud");
    setError(null);
  };

  const handleAutoFillAppPassDemo = () => {
    setAppEmail("official.dev@gmail.com");
    setAppPassword("abcd efgh ijkl mnop");
    setError(null);
  };

  const handleSync = async () => {
    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const finalEmail = (gmailAddress || comboInput.split("|")[0] || "").trim();
      const finalToken = (
        refreshToken ||
        (comboInput.includes("|") ? comboInput.split("|").pop() : "") ||
        ""
      ).trim();

      const payload =
        tab === "oauth"
          ? {
              method: "oauth",
              email: finalEmail,
              refreshToken: finalToken,
              clientId: customClientId.trim() || undefined,
              clientSecret: customClientSecret.trim() || undefined,
            }
          : {
              method: "app_password",
              email: appEmail.trim(),
              appPassword: appPassword.trim(),
            };

      const res = await fetch("/api/sync/gmail", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to synchronize Gmail inbox");
      }

      setResult({
        otp: data.latestOtp,
        subject: data.latestSubject,
        sender: data.latestSender,
        mailbox: data.email,
        message: data.message,
      });

      if (onSyncSuccess && data.email) {
        onSyncSuccess(data.email);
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
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Modal Header */}
        <div className="bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-700 text-white p-5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center">
              <Zap className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                Gmail &amp; Hotmail Fast OTP Sync
                <span className="text-[10px] font-semibold bg-emerald-400/30 text-emerald-100 px-2 py-0.5 rounded-full border border-emerald-300/30">
                  Zero Client-ID Needed
                </span>
              </h2>
              <p className="text-[11px] text-teal-100">
                Dongvanfb style: Paste Token or App Password to receive OTPs without logging into browser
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

        {/* Tab Selection */}
        <div className="flex border-b border-slate-200 bg-slate-50 px-4 pt-3 gap-2">
          <button
            onClick={() => {
              setTab("oauth");
              setError(null);
            }}
            className={`pb-2.5 px-3 text-xs font-semibold flex items-center gap-1.5 border-b-2 transition-all cursor-pointer ${
              tab === "oauth"
                ? "border-teal-600 text-teal-700 bg-white rounded-t-lg border-t border-x border-slate-200"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            <KeyRound className="w-3.5 h-3.5" />
            OAuth2 Refresh Token (dongvanfb Format)
          </button>
          <button
            onClick={() => {
              setTab("app_password");
              setError(null);
            }}
            className={`pb-2.5 px-3 text-xs font-semibold flex items-center gap-1.5 border-b-2 transition-all cursor-pointer ${
              tab === "app_password"
                ? "border-teal-600 text-teal-700 bg-white rounded-t-lg border-t border-x border-slate-200"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            <Shield className="w-3.5 h-3.5" />
            16-Digit App Password (Fastest)
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 overflow-y-auto space-y-4">
          {tab === "oauth" ? (
            <div className="space-y-4">
              {/* 1-Click Dongvanfb Fast Paste Bar */}
              <div className="p-3 bg-gradient-to-r from-teal-50 to-emerald-50 border border-teal-200 rounded-xl space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-teal-900 flex items-center gap-1.5">
                    <ClipboardPaste className="w-3.5 h-3.5 text-teal-700" />
                    Quick Paste (Dongvanfb Format: email|token)
                  </span>
                  <button
                    type="button"
                    onClick={handleAutoFillDemo}
                    className="text-[10px] font-semibold text-teal-700 hover:text-teal-800 bg-white border border-teal-200 px-2 py-0.5 rounded shadow-2xs flex items-center gap-1 cursor-pointer transition-colors"
                  >
                    <Sparkles className="w-3 h-3 text-teal-600" />
                    Auto-fill Demo
                  </button>
                </div>
                <input
                  type="text"
                  value={comboInput}
                  onChange={(e) => handleComboChange(e.target.value)}
                  placeholder="user@gmail.com|1//04mZkP-refreshTokenHere"
                  className="w-full text-xs px-3 py-2 bg-white border border-teal-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600 font-mono text-slate-800"
                />
                <span className="text-[10px] text-teal-800/80 block">
                  Paste either <code>email|token</code> or <code>email|password|token</code>. Master server credentials are used automatically!
                </span>
              </div>

              {/* Or separate clean fields */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Gmail / Hotmail Address
                  </label>
                  <input
                    type="email"
                    value={gmailAddress}
                    onChange={(e) => setGmailAddress(e.target.value)}
                    placeholder="official.dev@gmail.com"
                    className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    OAuth2 Refresh Token
                  </label>
                  <input
                    type="text"
                    value={refreshToken}
                    onChange={(e) => setRefreshToken(e.target.value)}
                    placeholder="1//04mZkP-..."
                    className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600 font-mono"
                  />
                </div>
              </div>

              {/* Optional Advanced Settings Toggle */}
              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => setShowAdvanced(!showAdvanced)}
                  className="text-[11px] font-medium text-slate-500 hover:text-slate-800 flex items-center gap-1 transition-colors cursor-pointer"
                >
                  {showAdvanced ? (
                    <ChevronUp className="w-3.5 h-3.5" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5" />
                  )}
                  <span>Optional: Use Custom Google Cloud Client ID &amp; Secret</span>
                </button>

                {showAdvanced && (
                  <div className="grid grid-cols-2 gap-3 mt-2 p-3 bg-slate-50 border border-slate-200 rounded-lg animate-in fade-in">
                    <div>
                      <label className="block text-[10px] font-semibold text-slate-600 mb-1">
                        Custom Client ID
                      </label>
                      <input
                        type="text"
                        value={customClientId}
                        onChange={(e) => setCustomClientId(e.target.value)}
                        placeholder="Default master key active"
                        className="w-full text-[11px] px-2.5 py-1.5 border border-slate-300 rounded bg-white font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold text-slate-600 mb-1">
                        Custom Client Secret
                      </label>
                      <input
                        type="password"
                        value={customClientSecret}
                        onChange={(e) => setCustomClientSecret(e.target.value)}
                        placeholder="Default master secret active"
                        className="w-full text-[11px] px-2.5 py-1.5 border border-slate-300 rounded bg-white font-mono"
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-medium text-slate-500">
                  Google Account App Password (16-Digit)
                </span>
                <button
                  type="button"
                  onClick={handleAutoFillAppPassDemo}
                  className="text-[11px] font-semibold text-teal-700 hover:text-teal-800 bg-teal-50 hover:bg-teal-100 border border-teal-200 px-2 py-0.5 rounded-md flex items-center gap-1 cursor-pointer transition-colors"
                >
                  <Sparkles className="w-3 h-3 text-teal-600" />
                  Auto-fill Test Pass
                </button>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Gmail Address
                </label>
                <input
                  type="email"
                  value={appEmail}
                  onChange={(e) => setAppEmail(e.target.value)}
                  placeholder="yourname@gmail.com"
                  className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600 font-mono"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  16-Digit App Password
                </label>
                <input
                  type="text"
                  value={appPassword}
                  onChange={(e) => setAppPassword(e.target.value)}
                  placeholder="abcd efgh ijkl mnop"
                  className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600 font-mono tracking-wider"
                />
              </div>

              <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-[11px] text-amber-800 flex gap-2">
                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <strong>Bina Google Cloud ke:</strong> Google Account &gt; Security &gt; 2-Step Verification &gt; App Passwords se 16 characters generate karein aur yahan paste karein.
                </div>
              </div>
            </div>
          )}

          {/* Error Banner */}
          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-700 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Success Result Box */}
          {result && (
            <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl space-y-3 animate-in fade-in">
              <div className="flex items-center justify-between text-xs font-semibold text-emerald-800">
                <span className="flex items-center gap-1.5">
                  <Check className="w-4 h-4 text-emerald-600" />
                  {result.message}
                </span>
                <span className="text-[10px] bg-emerald-200/60 text-emerald-900 px-2 py-0.5 rounded-full">
                  Synced: {result.mailbox}
                </span>
              </div>

              {result.otp && (
                <div className="p-3 bg-white rounded-lg border border-emerald-200 flex items-center justify-between">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">
                      Auto-Extracted OTP Code
                    </span>
                    <span className="text-2xl font-black text-emerald-600 font-mono tracking-widest">
                      {result.otp}
                    </span>
                    <span className="text-[11px] text-slate-500 block">
                      {result.sender} - {result.subject}
                    </span>
                  </div>
                  <button
                    onClick={handleCopyCode}
                    className="px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    {copied ? (
                      <>
                        <Check className="w-3.5 h-3.5" /> Copied!
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" /> Copy Code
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
            Automated master credentials active on server
          </span>
          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="px-4 py-2 border border-slate-300 rounded-lg text-xs font-medium text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              Close
            </button>
            <button
              onClick={handleSync}
              disabled={loading}
              className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-lg text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-60 shadow-sm"
            >
              {loading ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  Connecting Google Cloud...
                </>
              ) : (
                <>
                  <Zap className="w-3.5 h-3.5" />
                  Sync &amp; Fetch OTP Now
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
