/* ==============================================================
 * Created & Owned by: officialum1
 * Suite: umiskills
 * Project: InlookLive.com (Header Auto-OTP Watcher Tool)
 * ============================================================== */

"use client";

import React, { useState, useEffect, useRef } from "react";
import { X, Zap, Copy, Check, RefreshCw, Play, Square, AlertCircle } from "lucide-react";

interface LiveOtpToolModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultMailbox: string;
}

export const LiveOtpToolModal: React.FC<LiveOtpToolModalProps> = ({
  isOpen,
  onClose,
  defaultMailbox,
}) => {
  const [inputVal, setInputVal] = useState(defaultMailbox);
  const [isWatching, setIsWatching] = useState(false);
  const [otpResult, setOtpResult] = useState<{
    otp?: string;
    subject?: string;
    sender?: string;
    mailbox?: string;
    receivedAt?: string;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const stopWatcher = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setIsWatching(false);
  };

  useEffect(() => {
    if (isOpen && !isWatching) {
      setInputVal(defaultMailbox);
    }
    if (!isOpen) {
      stopWatcher();
    }
    return () => stopWatcher();
  }, [isOpen, defaultMailbox]);

  if (!isOpen) return null;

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
          receivedAt: data.receivedAt,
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
      setError("Enter a mailbox address or email|password|token");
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

  const handleCopy = () => {
    if (otpResult?.otp) {
      navigator.clipboard.writeText(otpResult.otp);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-2xl shadow-2xl border border-red-100 w-full max-w-md overflow-hidden">
        <div className="bg-gradient-to-r from-red-600 to-rose-600 text-white px-5 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-white/20 flex items-center justify-center">
              <Zap className="w-4 h-4 text-white" />
            </div>
            <div>
              <h2 className="text-sm font-bold">Live Auto-OTP Watcher</h2>
              <p className="text-[11px] text-red-100">
                Paste any mailbox or email|pass|token to auto-fetch OTP every 3s
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              stopWatcher();
              onClose();
            }}
            className="p-1 hover:bg-white/20 rounded-lg cursor-pointer"
          >
            <X className="w-4 h-4 text-white" />
          </button>
        </div>

        <div className="p-5 space-y-4 text-xs">
          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-1.5">
              Mailbox or Combo (email|password|token)
            </label>
            <input
              type="text"
              value={inputVal}
              onChange={(e) => setInputVal(e.target.value)}
              placeholder="alex.carter42@inlooklive.com or user@outlook.com|pass|token"
              className="w-full px-3 py-2.5 border border-slate-300 rounded-xl font-mono text-xs focus:outline-none focus:border-red-600 focus:ring-2 focus:ring-red-500/15"
            />
          </div>

          <button
            type="button"
            onClick={handleToggleWatch}
            className={`w-full py-2.5 rounded-xl font-bold text-xs flex items-center justify-center gap-2 cursor-pointer transition-all ${
              isWatching
                ? "bg-slate-900 hover:bg-black text-white"
                : "bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-700 hover:to-rose-700 text-white shadow-md shadow-red-600/20"
            }`}
          >
            {isWatching ? (
              <>
                <Square className="w-3.5 h-3.5 fill-white" />
                <span>Watching Live (Click to Stop)</span>
                <RefreshCw className="w-3.5 h-3.5 animate-spin ml-1" />
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5 fill-white" />
                <span>Start Auto-Fetch OTP</span>
              </>
            )}
          </button>

          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {otpResult?.otp ? (
            <div className="p-4 bg-red-50 border border-red-200 rounded-xl flex items-center justify-between gap-3">
              <div className="min-w-0">
                <span className="text-[10px] font-bold uppercase tracking-wider text-red-700 block">
                  Latest Extracted OTP
                </span>
                <span className="text-3xl font-black font-mono tracking-widest text-red-600 block my-0.5">
                  {otpResult.otp}
                </span>
                <span className="text-[11px] text-slate-600 block truncate">
                  {otpResult.sender || "Sender"} &bull; {otpResult.subject || ""}
                </span>
              </div>
              <button
                onClick={handleCopy}
                className="px-3.5 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-lg font-semibold flex items-center gap-1.5 cursor-pointer shrink-0"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? "Copied!" : "Copy"}</span>
              </button>
            </div>
          ) : (
            isWatching && (
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl text-center text-slate-500">
                Waiting for incoming OTP email on <span className="font-mono text-slate-800">{parseInput(inputVal).email}</span>...
              </div>
            )
          )}
        </div>
      </div>
    </div>
  );
};
