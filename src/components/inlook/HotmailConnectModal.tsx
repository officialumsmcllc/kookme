/* ==============================================================
 * Created & Owned by: officialum1
 * Suite: umiskills
 * Project: InlookLive.com (Official Microsoft OAuth Consent Modal)
 * ============================================================== */

"use client";

import React, { useState } from "react";
import { X, Mail, ShieldCheck, ExternalLink, AlertTriangle } from "lucide-react";

interface HotmailConnectModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialEmail?: string;
  onConnectSuccess?: (email: string) => void;
}

export const HotmailConnectModal: React.FC<HotmailConnectModalProps> = ({
  isOpen,
  onClose,
}) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleStartConsent = async () => {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/sync/hotmail", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ method: "oauth_consent" }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success || typeof data.authorizationUrl !== "string") {
        setError(
          data.error ||
            "Official Microsoft OAuth consent is not configured on this server. External linking is disabled."
        );
        return;
      }

      const parsed = new URL(data.authorizationUrl);
      if (parsed.protocol !== "https:" || parsed.hostname !== "login.microsoftonline.com") {
        setError("Refused unexpected OAuth redirect destination.");
        return;
      }

      window.location.assign(parsed.toString());
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to initiate Microsoft OAuth consent.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center z-50 p-4 select-none">
      <div className="bg-white rounded-xl shadow-2xl border border-slate-200 w-full max-w-md overflow-hidden text-xs">
        <div className="bg-gradient-to-r from-red-600 to-rose-600 text-white px-5 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Mail className="w-4 h-4" />
            <h2 className="font-bold text-sm">Connect Microsoft / Outlook (Official OAuth)</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 hover:bg-white/20 rounded cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-900 flex items-start gap-2">
            <ShieldCheck className="w-4 h-4 shrink-0 text-emerald-600 mt-0.5" />
            <p className="leading-relaxed">
              Only official Microsoft PKCE consent is supported. Password/combo inputs, bulk token generators, and device-code token dumping have been permanently removed.
            </p>
          </div>

          {error && (
            <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-amber-900 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="button"
            disabled={loading}
            onClick={handleStartConsent}
            className="w-full py-2.5 bg-slate-900 hover:bg-black text-white font-semibold rounded-lg flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
          >
            <ExternalLink className="w-4 h-4" />
            <span>{loading ? "Starting Official Consent..." : "Continue with Microsoft OAuth"}</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="w-full py-2 border border-slate-200 text-slate-600 hover:bg-slate-50 rounded-lg font-medium cursor-pointer"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
};
