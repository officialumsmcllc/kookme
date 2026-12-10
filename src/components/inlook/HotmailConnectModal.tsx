/* ==============================================================
 * Created & Owned by: officialum1
 * Suite: umiskills
 * Project: InlookLive.com (Hotmail & Outlook 1-Second Connection Modal)
 * ============================================================== */

"use client";

import React, { useState, useEffect, useRef } from "react";
import {
  X,
  Mail,
  Lock,
  Zap,
  Check,
  Copy,
  RefreshCw,
  AlertCircle,
  ExternalLink,
  ShieldCheck,
  ClipboardPaste,
  KeyRound,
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
  const [activeTab, setActiveTab] = useState<"generate" | "paste">("generate");

  // Paste tab fields
  const [comboInput, setComboInput] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [token, setToken] = useState("");

  // Device Code Generator states
  const [deviceStarting, setDeviceStarting] = useState(false);
  const [deviceData, setDeviceData] = useState<{
    deviceCode: string;
    userCode: string;
    verificationUri: string;
    interval: number;
  } | null>(null);
  const [generatedCreds, setGeneratedCreds] = useState<{
    email: string;
    refreshToken: string;
    latestOtp?: string;
    message?: string;
  } | null>(null);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const pollTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Shared states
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

  const stopPolling = () => {
    if (pollTimerRef.current) {
      clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }
  };

  useEffect(() => {
    if (
      isOpen &&
      initialEmail &&
      (initialEmail.toLowerCase().includes("@outlook.") ||
        initialEmail.toLowerCase().includes("@hotmail."))
    ) {
      setEmail(initialEmail);
      setError(null);
      setResult(null);
    }
    if (!isOpen) {
      stopPolling();
    }
    return () => stopPolling();
  }, [isOpen, initialEmail]);

  if (!isOpen) return null;

  const copyText = (val: string, field: string) => {
    navigator.clipboard.writeText(val);
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const handleStartDeviceFlow = async () => {
    stopPolling();
    setDeviceStarting(true);
    setError(null);
    setDeviceData(null);
    setGeneratedCreds(null);

    try {
      const res = await fetch("/api/sync/hotmail/device-code", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "start" }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to start Microsoft Token Flow");
      }

      const info = {
        deviceCode: data.deviceCode,
        userCode: data.userCode,
        verificationUri: data.verificationUri,
        verificationUriComplete: data.verificationUriComplete || data.verificationUri,
        interval: 2,
      };
      setDeviceData(info);
      try {
        navigator.clipboard?.writeText(data.userCode).catch(() => {});
        setCopiedField("userCode");
        setTimeout(() => setCopiedField(null), 3000);
      } catch {
        // ignore clipboard permission errors
      }

      // Poll Microsoft OAuth until user completes login
      pollTimerRef.current = setInterval(async () => {
        try {
          const pollRes = await fetch("/api/sync/hotmail/device-code", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              action: "poll",
              deviceCode: info.deviceCode,
              email: email.trim() || undefined,
            }),
          });
          const pollData = await pollRes.json();

          if (pollData.status === "authorized" && pollData.refreshToken) {
            stopPolling();
            setDeviceData(null);
            setGeneratedCreds({
              email: pollData.email || email.trim(),
              refreshToken: pollData.refreshToken,
              latestOtp: pollData.latestOtp,
              message: pollData.message || "Token generated & Outlook connected!",
            });
            if (pollData.email && onConnectSuccess) {
              onConnectSuccess(pollData.email);
            }
          } else if (pollData.status === "failed") {
            stopPolling();
            setDeviceData(null);
            setError(pollData.error || "Authorization expired or cancelled.");
          }
        } catch {
          // ignore transient poll errors
        }
      }, info.interval * 1000);
    } catch (err: any) {
      setError(err.message || "Could not start Microsoft Token Flow");
    } finally {
      setDeviceStarting(false);
    }
  };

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
      const finalEmail = (email || (comboInput || "").split("|")[0] || "").trim();
      const finalPass = (
        password ||
        ((comboInput || "").includes("|") ? (comboInput || "").split("|")[1] : "") ||
        ""
      ).trim();
      const finalToken = (
        token ||
        ((comboInput || "").split("|").length > 2 ? (comboInput || "").split("|")[2] : "") ||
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
        {/* Modal Header (Red & White) */}
        <div className="bg-gradient-to-r from-red-600 via-red-700 to-rose-700 text-white p-5 flex items-center justify-between">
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
              <p className="text-[11px] text-red-100">
                Generate a Microsoft OAuth token or paste an existing combo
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

        {/* Tab Switcher */}
        <div className="flex border-b border-slate-200 bg-slate-50 text-xs font-semibold px-4 pt-1">
          <button
            type="button"
            onClick={() => {
              setActiveTab("generate");
              setError(null);
            }}
            className={`py-2.5 px-3 border-b-2 transition-colors flex items-center gap-1.5 cursor-pointer ${
              activeTab === "generate"
                ? "border-red-600 text-red-600"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            <KeyRound className="w-3.5 h-3.5" />
            <span>Generate Token (Microsoft Login)</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab("paste");
              setError(null);
            }}
            className={`py-2.5 px-3 border-b-2 transition-colors flex items-center gap-1.5 cursor-pointer ${
              activeTab === "paste"
                ? "border-red-600 text-red-600"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            <ClipboardPaste className="w-3.5 h-3.5" />
            <span>Paste Token / Combo</span>
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 overflow-y-auto space-y-4">
          {activeTab === "generate" ? (
            <div className="space-y-4">
              <div className="p-3.5 bg-red-50/70 border border-red-200 rounded-xl text-xs text-slate-700 space-y-1.5">
                <div className="font-bold text-red-900 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-red-600" />
                  <span>Direct Microsoft Token Generator</span>
                </div>
                <p className="text-[11px] text-slate-600 leading-relaxed">
                  Click below to get a one-time Microsoft code, sign in with your Outlook/Hotmail account on Microsoft&apos;s official page, and InlookLive will automatically capture &amp; link your permanent Refresh Token.
                </p>
              </div>

              {!deviceData && !generatedCreds && (
                <button
                  type="button"
                  onClick={handleStartDeviceFlow}
                  disabled={deviceStarting}
                  className="w-full py-3 bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-700 hover:to-rose-700 text-white font-bold rounded-xl text-xs shadow-md shadow-red-600/20 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  {deviceStarting ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>Generating Microsoft Code...</span>
                    </>
                  ) : (
                    <>
                      <KeyRound className="w-4 h-4" />
                      <span>Start Microsoft Token Flow</span>
                    </>
                  )}
                </button>
              )}

              {deviceData && (
                <div className="p-4 bg-white border-2 border-red-200 rounded-xl space-y-3 shadow-xs">
                  <div className="flex items-center justify-between text-[11px] font-semibold text-slate-600">
                    <span>Step 1: Copy this code</span>
                    <span className="flex items-center gap-1 text-red-600 font-mono">
                      <RefreshCw className="w-3 h-3 animate-spin" />
                      Waiting for sign-in...
                    </span>
                  </div>

                  <div className="flex items-center justify-between bg-red-50 border border-red-200 rounded-lg px-4 py-3">
                    <span className="text-2xl font-black font-mono tracking-widest text-red-700">
                      {deviceData.userCode}
                    </span>
                    <button
                      type="button"
                      onClick={() => copyText(deviceData.userCode, "userCode")}
                      className="px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                    >
                      {copiedField === "userCode" ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copy Code</span>
                        </>
                      )}
                    </button>
                  </div>

                  <div className="text-[11px] text-slate-600">
                    Code auto-copied! Click below to open Microsoft Login (pre-filled or press Ctrl+V):
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      copyText(deviceData.userCode, "userCode");
                      window.open(
                        (deviceData as any).verificationUriComplete || deviceData.verificationUri,
                        "_blank",
                        "noopener,noreferrer"
                      );
                    }}
                    className="w-full py-2.5 bg-slate-900 hover:bg-black text-white font-semibold rounded-lg text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <span>Copy Code &amp; Open Microsoft Login</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {generatedCreds && (
                <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl space-y-3">
                  <div className="flex items-center justify-between text-xs font-bold text-emerald-800">
                    <span className="flex items-center gap-1.5">
                      <Check className="w-4 h-4 text-emerald-600" />
                      {generatedCreds.message}
                    </span>
                  </div>

                  {generatedCreds.email && (
                    <div className="text-xs font-mono bg-white border border-emerald-200 rounded-lg px-3 py-2 text-slate-800">
                      {generatedCreds.email}
                    </div>
                  )}

                  <div className="space-y-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 block">
                      Generated Microsoft Refresh Token
                    </span>
                    <textarea
                      readOnly
                      rows={3}
                      value={generatedCreds.refreshToken}
                      className="w-full text-[11px] font-mono bg-white border border-emerald-200 rounded-lg p-2.5 text-slate-800 focus:outline-none select-all"
                    />
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => copyText(generatedCreds.refreshToken, "genToken")}
                      className="flex-1 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      {copiedField === "genToken" ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedField === "genToken" ? "Token Copied!" : "Copy Refresh Token"}</span>
                    </button>

                    {generatedCreds.email && (
                      <button
                        type="button"
                        onClick={() =>
                          copyText(
                            `${generatedCreds.email}|${generatedCreds.refreshToken}`,
                            "genCombo"
                          )
                        }
                        className="px-3 py-2 bg-white hover:bg-emerald-100 text-emerald-800 border border-emerald-300 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                      >
                        {copiedField === "genCombo" ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{copiedField === "genCombo" ? "Copied!" : "Copy Combo"}</span>
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <>
              {/* Quick Paste Bar */}
              <div className="p-3 bg-red-50/70 border border-red-200 rounded-xl space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-red-900 flex items-center gap-1.5">
                    <ClipboardPaste className="w-3.5 h-3.5 text-red-700" />
                    Quick Combo Paste (email|password|token)
                  </span>
                  <button
                    type="button"
                    onClick={handleClearFields}
                    className="text-[10px] font-semibold text-red-700 hover:text-red-800 bg-white border border-red-200 px-2 py-0.5 rounded shadow-2xs flex items-center gap-1 cursor-pointer transition-colors"
                  >
                    Clear Fields
                  </button>
                </div>
                <input
                  type="text"
                  value={comboInput}
                  onChange={(e) => handleComboChange(e.target.value)}
                  placeholder="user@outlook.com|password|M.C555_BAY..."
                  className="w-full text-xs px-3 py-2 bg-white border border-red-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-600 font-mono text-slate-800"
                />
                <span className="text-[10px] text-red-800/80 block">
                  Standard format: <code>user@outlook.com|password|refresh_token</code>
                </span>
              </div>

              {/* Normal Input Fields */}
              <div className="space-y-3 pt-1">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1 flex items-center gap-1.5">
                    <Mail className="w-3.5 h-3.5 text-red-600" />
                    Hotmail / Outlook Email Address
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="official@hotmail.com or @outlook.com"
                    className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-600 font-mono"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1 flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5 text-red-600" />
                    Account Password (Optional if using Token)
                  </label>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password"
                    className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-600 font-mono"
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
                    className="w-full text-xs px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-600 font-mono"
                  />
                </div>
              </div>
            </>
          )}

          {/* Error Banner */}
          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-700 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Live Result Box (Paste tab) */}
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
                    <span className="text-3xl font-black text-red-600 font-mono tracking-widest block my-0.5">
                      {result.otp}
                    </span>
                    <span className="text-[11px] text-slate-500 block truncate max-w-[260px]">
                      {result.sender} &bull; {result.subject}
                    </span>
                  </div>
                  <button
                    onClick={handleCopyCode}
                    className="px-3.5 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer shadow-sm"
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
            {activeTab === "paste" && (
              <button
                onClick={handleConnect}
                disabled={loading}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-60 shadow-sm"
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
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
