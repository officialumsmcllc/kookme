/* ==============================================================
 * Created & Owned by: officialum1
 * Suite: umiskills
 * Project: InlookLive.com (OTP Automation Notice - Disabled)
 * ============================================================== */

"use client";

import React from "react";
import { X, ShieldAlert } from "lucide-react";

interface LiveOtpToolModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultMailbox?: string;
}

export const LiveOtpToolModal: React.FC<LiveOtpToolModalProps> = ({
  isOpen,
  onClose,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center z-50 p-4 select-none">
      <div className="bg-white rounded-xl shadow-2xl border border-slate-200 w-full max-w-md overflow-hidden text-xs">
        <div className="bg-slate-900 text-white px-5 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-amber-400" />
            <h2 className="font-bold text-sm">OTP Automation Disabled</h2>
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
          <p className="text-slate-600 leading-relaxed">
            Automated external OTP harvesting, credential/combo polling, and device-code token generation are disabled for security.
            Verification codes for your own authenticated <strong>@inlooklive.com</strong> mailbox appear directly in your Reading Pane when an email arrives.
          </p>
          <button
            type="button"
            onClick={onClose}
            className="w-full py-2 bg-slate-900 hover:bg-black text-white rounded-lg font-semibold cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
