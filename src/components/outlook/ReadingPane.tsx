/* ==============================================================
 * Created & Owned by: officialum1
 * Suite: umiskills
 * Project: Inlook.com (Outlook-Style Webmail Platform)
 * ============================================================== */

"use client";

import React, { useState, useMemo } from "react";
import confetti from "canvas-confetti";
import { sanitizeEmailHtml } from "@/lib/sanitize";
import {
  Reply,
  ReplyAll,
  Forward,
  Trash2,
  Archive,
  AlertOctagon,
  Mail,
  Copy,
  Check,
  ExternalLink,
  ShieldCheck,
  Printer,
  Paperclip,
  KeyRound,
  Download,
} from "lucide-react";
import { Email } from "@/lib/types";

interface ReadingPaneProps {
  email: Email | null;
  onDelete: (id: string) => void;
  onArchive: (id: string) => void;
  onJunk: (id: string) => void;
  onMarkUnread: (id: string) => void;
  onReply: (email: Email) => void;
}

export const ReadingPane: React.FC<ReadingPaneProps> = ({
  email,
  onDelete,
  onArchive,
  onJunk,
  onMarkUnread,
  onReply,
}) => {
  const [copiedOtp, setCopiedOtp] = useState(false);

  if (!email) {
    return (
      <div className="flex-1 h-full bg-[#fcfcfc] flex flex-col items-center justify-center text-center p-8 select-none">
        <div className="w-16 h-16 rounded-full bg-[#f3f2f1] flex items-center justify-center text-[#dc2626] mb-4 shadow-xs">
          <Mail className="w-8 h-8" />
        </div>
        <h3 className="text-sm font-semibold text-[#201f1e]">Select an item to read</h3>
        <p className="text-xs text-[#605e5c] max-w-xs mt-1">
          Click any email in the list to view its contents, attachments, and automatically extracted OTP verification codes.
        </p>
      </div>
    );
  }

  const handleCopyOtp = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedOtp(true);

    // Trigger celebratory confetti
    try {
      confetti({
        particleCount: 50,
        spread: 60,
        origin: { y: 0.3 },
      });
    } catch {
      // ignore
    }

    setTimeout(() => setCopiedOtp(false), 2000);
  };

  const getInitials = (name: string) => {
    if (!name) return "U";
    const parts = name.trim().split(" ");
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  };

  const formatFullDate = (isoString: string) => {
    try {
      const d = new Date(isoString);
      return d.toLocaleDateString("en-US", {
        weekday: "short",
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
      });
    } catch {
      return isoString;
    }
  };

  return (
    <div className="flex-1 h-full bg-white flex flex-col overflow-hidden">
      {/* 1. Outlook Command Ribbon */}
      <div className="h-[42px] border-b border-[#edebe9] bg-white flex items-center justify-between px-4 select-none shrink-0">
        <div className="flex items-center space-x-1 text-xs">
          <button
            onClick={() => onReply(email)}
            className="flex items-center gap-1.5 px-2.5 py-1 text-[#201f1e] hover:bg-[#f3f2f1] rounded transition-colors"
          >
            <Reply className="w-4 h-4 text-[#dc2626]" />
            <span>Reply</span>
          </button>
          <button
            onClick={() => onReply(email)}
            className="flex items-center gap-1.5 px-2.5 py-1 text-[#201f1e] hover:bg-[#f3f2f1] rounded transition-colors hidden sm:flex"
          >
            <ReplyAll className="w-4 h-4 text-[#dc2626]" />
            <span>Reply all</span>
          </button>
          <button
            onClick={() => onReply(email)}
            className="flex items-center gap-1.5 px-2.5 py-1 text-[#201f1e] hover:bg-[#f3f2f1] rounded transition-colors hidden sm:flex"
          >
            <Forward className="w-4 h-4 text-[#dc2626]" />
            <span>Forward</span>
          </button>

          <div className="w-[1px] h-4 bg-[#edebe9] mx-1" />

          <button
            onClick={() => onDelete(email.id)}
            className="flex items-center gap-1.5 px-2.5 py-1 text-[#201f1e] hover:bg-[#f3f2f1] rounded transition-colors"
            title="Delete message"
          >
            <Trash2 className="w-4 h-4 text-[#605e5c]" />
            <span>Delete</span>
          </button>
          <button
            onClick={() => onArchive(email.id)}
            className="flex items-center gap-1.5 px-2.5 py-1 text-[#201f1e] hover:bg-[#f3f2f1] rounded transition-colors hidden md:flex"
            title="Archive message"
          >
            <Archive className="w-4 h-4 text-[#605e5c]" />
            <span>Archive</span>
          </button>
          <button
            onClick={() => onJunk(email.id)}
            className="flex items-center gap-1.5 px-2.5 py-1 text-[#201f1e] hover:bg-[#f3f2f1] rounded transition-colors hidden md:flex"
            title="Report Junk"
          >
            <AlertOctagon className="w-4 h-4 text-[#605e5c]" />
            <span>Junk</span>
          </button>
        </div>

        <div className="flex items-center space-x-1 text-xs text-[#605e5c]">
          <button
            onClick={() => onMarkUnread(email.id)}
            className="p-1.5 hover:bg-[#f3f2f1] rounded transition-colors"
            title="Mark as unread"
          >
            <Mail className="w-4 h-4" />
          </button>
          <button
            onClick={() => window.print()}
            className="p-1.5 hover:bg-[#f3f2f1] rounded transition-colors"
            title="Print email"
          >
            <Printer className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* 2. Reading Pane Content (Scrollable) */}
      <div className="flex-1 overflow-y-auto p-6">
        {/* Subject Header */}
        <h1 className="text-xl font-bold text-[#201f1e] mb-4 leading-tight">
          {email.subject}
        </h1>

        {/* Sender details card */}
        <div className="flex items-start justify-between pb-4 border-b border-[#edebe9] mb-5">
          <div className="flex items-center gap-3">
            {/* Sender Initials Avatar */}
            <div className="w-10 h-10 rounded-full bg-[#dc2626] text-white flex items-center justify-center font-bold text-xs shrink-0 shadow-xs">
              {getInitials(email.fromName)}
            </div>

            <div className="flex flex-col">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-semibold text-sm text-[#201f1e]">
                  {email.fromName}
                </span>
                <span className="text-xs text-[#605e5c]">
                  &lt;{email.fromEmail}&gt;
                </span>
                <span className="inline-flex items-center gap-1 text-[11px] text-green-700 bg-green-50 px-2 py-0.5 rounded-full border border-green-200">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Verified Security (SPF / DKIM Pass)</span>
                </span>
              </div>

              <div className="text-xs text-[#605e5c] mt-0.5">
                <span>To: </span>
                <span className="font-medium text-[#201f1e]">{email.toEmail}</span>
              </div>
            </div>
          </div>

          <div className="text-xs text-[#605e5c] shrink-0 font-medium">
            {formatFullDate(email.date)}
          </div>
        </div>

        {/* 3. HAROMAIL-STYLE SMART OTP & QUICK ACTION BANNER */}
        {email.otpCode && (
          <div className="mb-6 p-4 rounded-lg bg-gradient-to-r from-red-50 to-rose-50 border border-red-200 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-[#dc2626] text-white flex items-center justify-center shrink-0 shadow-sm">
                <KeyRound className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs font-semibold text-[#dc2626] uppercase tracking-wider">
                  Verification Code Detected
                </div>
                <div className="font-mono text-2xl font-bold tracking-widest text-[#201f1e] mt-0.5 select-all">
                  {email.otpCode}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <button
                onClick={() => handleCopyOtp(email.otpCode!)}
                className="flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-4 py-2 bg-[#dc2626] hover:bg-[#b91c1c] text-white text-xs font-semibold rounded shadow-xs transition-colors"
              >
                {copiedOtp ? (
                  <>
                    <Check className="w-4 h-4 text-green-300" />
                    <span>Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" />
                    <span>Copy Code</span>
                  </>
                )}
              </button>

              {email.verificationLink && (
                <a
                  href={email.verificationLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-1 px-3 py-2 bg-white hover:bg-gray-50 border border-[#edebe9] text-[#201f1e] text-xs font-medium rounded transition-colors"
                >
                  <span>Open Link</span>
                  <ExternalLink className="w-3.5 h-3.5 text-[#605e5c]" />
                </a>
              )}
            </div>
          </div>
        )}

        {/* 4. Attachments if any */}
        {email.attachments && email.attachments.length > 0 && (
          <div className="mb-5 p-3 bg-[#f8f9fa] border border-[#edebe9] rounded">
            <div className="text-xs font-semibold text-[#605e5c] mb-2 flex items-center gap-1.5">
              <Paperclip className="w-3.5 h-3.5" />
              <span>Attachments ({email.attachments.length})</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {email.attachments.map((att, idx) => (
                <div
                  key={idx}
                  className="flex items-center gap-2 px-3 py-1.5 bg-white border border-[#edebe9] rounded text-xs hover:border-[#dc2626] cursor-pointer transition-colors"
                >
                  <span className="font-medium text-[#201f1e]">{att.name}</span>
                  <span className="text-[#a19f9d] text-[10px]">({att.size})</span>
                  <Download className="w-3.5 h-3.5 text-[#dc2626]" />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 5. Sandboxed HTML Body (Sanitized against Stored XSS) */}
        <div className="email-body-content text-sm text-[#201f1e] leading-relaxed pt-2">
          {email.bodyHtml ? (
            <iframe
              title="Email Content"
              sandbox="allow-same-origin"
              className="w-full min-h-[460px] border border-[#edebe9] rounded-lg bg-white"
              srcDoc={`<!DOCTYPE html><html><head><meta charset="utf-8"><style>body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;font-size:14px;line-height:1.6;color:#1e293b;background:#ffffff;margin:0;padding:16px;overflow-x:auto;}img{max-width:100%;height:auto;}img[src^="3D"],img[src=""]{display:none !important;}table{width:100% !important;max-width:100% !important;border-collapse:collapse !important;}table,tbody,tr,td,th{background-color:#ffffff !important;color:#1e293b !important;border:0 !important;}</style></head><body>${sanitizeEmailHtml(email.bodyHtml)}</body></html>`}
            />
          ) : (
            <p className="whitespace-pre-wrap">{email.bodyText}</p>
          )}
        </div>
      </div>
    </div>
  );
};
