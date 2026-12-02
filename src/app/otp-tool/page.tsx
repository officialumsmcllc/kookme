/* ==============================================================
 * Created & Owned by: officialum1
 * Suite: umiskills
 * Project: InlookLive.com (Public Live Auto-OTP & Token Tool)
 * ============================================================== */

"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import {
  Mail,
  Zap,
  Copy,
  Check,
  RefreshCw,
  Play,
  Square,
  AlertCircle,
  KeyRound,
  ExternalLink,
  ArrowRight,
  ShieldCheck,
} from "lucide-react";

export default function PublicOtpToolPage() {
  const [inputVal, setInputVal] = useState("");
  const [isWatching, setIsWatching] = useState(false);
  const [otpResult, setOtpResult] = useState<{
    otp?: string;
    subject?: string;
    sender?: string;
    mailbox?: string;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Device code generator state
  const [deviceStarting, setDeviceStarting] = useState(false);
  const [deviceData, setDeviceData] = useState<{
    deviceCode: string;
    userCode: string;
    verificationUri: string;
    interval: number;
  } | null>(null);
  const [generatedToken, setGeneratedToken] = useState<{
    email: string;
    refreshToken: string;
  } | null>(null);
  const devicePollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const stopWatcher = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setIsWatching(false);
  };

  const stopDevicePoll = () => {
    if (devicePollRef.current) {
      clearInterval(devicePollRef.current);
      devicePollRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      stopWatcher();
      stopDevicePoll();
    };
  }, []);

  const parseInput = (raw: string) => {
    const trimmed = raw.trim();
    if (trimmed.includes("|")) {
      const parts = trimmed.split("|").map((p) => p.trim());
      return {
        email: parts[0] || "",
        password: parts.length >= 3 ? parts[1] : "",
        token: parts.length >= 3 ? parts[2] : parts[1] || "",
      };
    }
    return { email: trimmed, password: "", token: "" };
  };

  const pollOnce = async (targetEmail: string, targetPass: string, targetToken: string) => {
    try {
      if (targetToken) {
        const syncRes = await fetch("/api/sync/hotmail", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email: targetEmail,
            password: targetPass,
            token: targetToken,
          }),
        });
        const syncData = await syncRes.json();
        if (!syncRes.ok || !syncData.success) {
          setError(syncData.error || "Token sync error");
          return;
        }
        if (syncData.latestOtp) {
          setOtpResult({
            otp: syncData.latestOtp,
            subject: syncData.latestSubject,
            sender: syncData.latestSender,
            mailbox: targetEmail,
          });
          setError(null);
          return;
        }
      }

      const res = await fetch(`/api/otp?mailbox=${encodeURIComponent(targetEmail)}`);
      const data = await res.json();
      if (data.success && data.found && data.otp) {
        setOtpResult({
          otp: data.otp,
          subject: data.subject,
          sender: data.sender,
          mailbox: data.mailbox,
        });
        setError(null);
      }
    } catch (err: any) {
      setError(err.message || "Polling failed");
    }
  };

  const handleToggleWatch = async () => {
    if (isWatching) {
      stopWatcher();
      return;
    }
    const { email, password, token } = parseInput(inputVal);
    if (!email) {
      setError("Enter an Outlook combo (email|password|token) or @inlooklive.com address");
      return;
    }
    setError(null);
    setOtpResult(null);
    setIsWatching(true);
    await pollOnce(email, password, token);
    timerRef.current = setInterval(() => {
      pollOnce(email, password, token);
    }, 3000);
  };

  const handleStartDeviceCode = async () => {
    stopDevicePoll();
    setDeviceStarting(true);
    setError(null);
    setDeviceData(null);
    setGeneratedToken(null);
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
        interval: Math.max(data.interval || 5, 4),
      };
      setDeviceData(info);

      devicePollRef.current = setInterval(async () => {
        try {
          const pRes = await fetch("/api/sync/hotmail/device-code", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ action: "poll", deviceCode: info.deviceCode }),
          });
          const pData = await pRes.json();
          if (pData.status === "authorized" && pData.refreshToken) {
            stopDevicePoll();
            setDeviceData(null);
            setGeneratedToken({ email: pData.email || "", refreshToken: pData.refreshToken });
            if (pData.email) {
              setInputVal(`${pData.email}|${pData.refreshToken}`);
            }
          } else if (pData.status === "failed") {
            stopDevicePoll();
            setDeviceData(null);
            setError(pData.error || "Authorization expired.");
          }
        } catch {
          // ignore
        }
      }, info.interval * 1000);
    } catch (err: any) {
      setError(err.message || "Error starting flow");
    } finally {
      setDeviceStarting(false);
    }
  };

  const handleCopy = (val: string, key: string) => {
    navigator.clipboard.writeText(val);
    setCopied(key);
    setTimeout(() => setCopied(null), 2000);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-white via-red-50/30 to-white text-slate-900 flex flex-col justify-between">
      {/* Header */}
      <header className="h-[64px] bg-white/95 backdrop-blur-md border-b border-slate-200/80 px-6 sm:px-10 flex items-center justify-between sticky top-0 z-30 shadow-xs">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-red-600 to-rose-600 flex items-center justify-center text-white font-bold shadow-md shadow-red-500/25">
            <Mail className="w-5 h-5 text-white" />
          </div>
          <div className="flex flex-col">
            <div className="flex items-center gap-1.5 leading-none">
              <span className="font-extrabold text-lg tracking-tight text-slate-900">InlookLive</span>
              <span className="text-[10px] bg-red-100 text-red-700 px-1.5 py-0.5 rounded font-mono font-bold">.com</span>
            </div>
            <span className="text-[9px] text-slate-400 font-medium">Public Auto-OTP Tool</span>
          </div>
        </Link>

        <nav className="hidden md:flex items-center gap-6 text-xs font-semibold text-slate-600">
          <Link href="/" className="hover:text-red-600 transition-colors">Home</Link>
          <Link href="/mail" className="hover:text-red-600 transition-colors">Webmail</Link>
          <Link href="/otp-tool" className="text-red-600 font-bold">Auto OTP Tool</Link>
          <Link href="/api-docs" className="hover:text-red-600 transition-colors">API Docs</Link>
        </nav>

        <div className="flex items-center gap-2">
          <Link href="/login" className="px-3.5 py-2 text-xs font-semibold text-slate-700 hover:text-red-600">
            Sign In
          </Link>
          <Link
            href="/signup"
            className="flex items-center gap-1 px-4 py-2 bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-700 hover:to-rose-700 text-white text-xs font-semibold rounded-xl shadow-md shadow-red-500/20"
          >
            <span>Get Started</span>
            <ArrowRight className="w-3 h-3" />
          </Link>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-3xl mx-auto w-full px-6 py-12 flex-1 space-y-8">
        <div className="text-center space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-red-50 border border-red-200 rounded-full text-xs font-semibold text-red-700">
            <Zap className="w-3.5 h-3.5 text-red-600 fill-red-600" />
            <span>No Login Required &bull; Instant Live OTP Reader</span>
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">
            Outlook &amp; InlookLive <span className="text-red-600">Auto-OTP Tool</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 max-w-xl mx-auto">
            Paste any Outlook combo (<code className="bg-red-50 px-1.5 py-0.5 rounded text-red-700 font-mono">email|password|token</code>) or <code className="bg-red-50 px-1.5 py-0.5 rounded text-red-700 font-mono">@inlooklive.com</code> inbox to watch incoming verification codes in real time.
          </p>
        </div>

        {/* Live OTP Card */}
        <div className="bg-white rounded-2xl border border-red-100 shadow-xl shadow-red-900/5 p-6 space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-800 mb-1.5">
              Outlook Combo (email|password|token) or InlookLive Mailbox
            </label>
            <input
              type="text"
              value={inputVal}
              onChange={(e) => setInputVal(e.target.value)}
              placeholder="user@outlook.com|password|M.C555_BAY... or alex.carter42@inlooklive.com"
              className="w-full px-4 py-3 border border-slate-300 rounded-xl font-mono text-xs focus:outline-none focus:border-red-600 focus:ring-2 focus:ring-red-500/15"
            />
          </div>

          <button
            type="button"
            onClick={handleToggleWatch}
            className={`w-full py-3 rounded-xl font-bold text-xs flex items-center justify-center gap-2 cursor-pointer transition-all ${
              isWatching
                ? "bg-slate-900 hover:bg-black text-white"
                : "bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-700 hover:to-rose-700 text-white shadow-lg shadow-red-600/20"
            }`}
          >
            {isWatching ? (
              <>
                <Square className="w-3.5 h-3.5 fill-white" />
                <span>Watching Live Every 3s (Click to Stop)</span>
                <RefreshCw className="w-3.5 h-3.5 animate-spin ml-1" />
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5 fill-white" />
                <span>Start Live OTP Auto-Fetch</span>
              </>
            )}
          </button>

          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {otpResult?.otp ? (
            <div className="p-5 bg-red-50 border border-red-200 rounded-xl flex items-center justify-between gap-4">
              <div className="min-w-0">
                <span className="text-[10px] font-bold uppercase tracking-wider text-red-700 block">
                  Latest Extracted OTP ({otpResult.mailbox})
                </span>
                <span className="text-4xl font-black font-mono tracking-widest text-red-600 block my-1">
                  {otpResult.otp}
                </span>
                <span className="text-xs text-slate-600 block truncate">
                  {otpResult.sender || "Sender"} &bull; {otpResult.subject || ""}
                </span>
              </div>
              <button
                onClick={() => handleCopy(otpResult.otp!, "otp")}
                className="px-4 py-3 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer shrink-0 shadow-sm"
              >
                {copied === "otp" ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                <span>{copied === "otp" ? "Copied!" : "Copy Code"}</span>
              </button>
            </div>
          ) : (
            isWatching && (
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl text-center text-xs text-slate-500">
                Polling <span className="font-mono text-slate-800">{parseInput(inputVal).email}</span> for incoming OTP...
              </div>
            )
          )}
        </div>

        {/* Optional Microsoft Token Generator */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4 shadow-xs">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <KeyRound className="w-4 h-4 text-red-600" />
                <span>Need a Microsoft Outlook Token?</span>
              </h2>
              <p className="text-[11px] text-slate-500">
                Generate a real OAuth2 Refresh Token directly with Microsoft login
              </p>
            </div>
            {!deviceData && (
              <button
                type="button"
                onClick={handleStartDeviceCode}
                disabled={deviceStarting}
                className="px-4 py-2 bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 rounded-lg text-xs font-bold cursor-pointer disabled:opacity-60"
              >
                {deviceStarting ? "Starting..." : "Generate Token"}
              </button>
            )}
          </div>

          {deviceData && (
            <div className="p-4 bg-red-50/70 border border-red-200 rounded-xl space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-slate-700">Copy code &amp; open Microsoft login:</span>
                <span className="text-red-600 font-mono flex items-center gap-1">
                  <RefreshCw className="w-3 h-3 animate-spin" /> Waiting...
                </span>
              </div>
              <div className="flex items-center justify-between bg-white border border-red-200 rounded-lg px-4 py-2.5">
                <span className="text-xl font-black font-mono tracking-widest text-red-700">{deviceData.userCode}</span>
                <button
                  onClick={() => handleCopy(deviceData.userCode, "dcode")}
                  className="px-3 py-1 bg-red-600 text-white rounded-md font-semibold cursor-pointer"
                >
                  {copied === "dcode" ? "Copied" : "Copy"}
                </button>
              </div>
              <a
                href={deviceData.verificationUri}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-2 bg-slate-900 hover:bg-black text-white rounded-lg font-semibold flex items-center justify-center gap-1.5"
              >
                <span>Open Microsoft Login</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          )}

          {generatedToken && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center justify-between text-xs">
              <span className="font-mono text-emerald-900 truncate mr-2">
                Token ready for {generatedToken.email} (auto-filled above!)
              </span>
              <button
                onClick={() => handleCopy(`${generatedToken.email}|${generatedToken.refreshToken}`, "gcombo")}
                className="px-3 py-1.5 bg-emerald-600 text-white rounded-lg font-semibold cursor-pointer shrink-0"
              >
                {copied === "gcombo" ? "Copied!" : "Copy Combo"}
              </button>
            </div>
          )}
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 py-5 px-6 text-center text-xs text-slate-500">
        <div className="flex items-center justify-center gap-2">
          <ShieldCheck className="w-3.5 h-3.5 text-red-600" />
          <span>&copy; 2026 InlookLive.com &bull; Public Auto-OTP Tool</span>
        </div>
      </footer>
    </div>
  );
}
