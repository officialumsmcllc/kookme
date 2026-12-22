/* ==============================================================
 * Created & Owned by: officialum1
 * Suite: umiskills
 * Project: InlookLive.com (Compose Modal - Draft Preservation)
 * ============================================================== */

"use client";

import React, { useState } from "react";
import { X, Minus, Send, AlertTriangle } from "lucide-react";

interface ComposeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSend: (email: { to: string; subject: string; body: string }) => Promise<boolean>;
  currentMailbox: string;
  initialTo?: string;
  initialSubject?: string;
  initialBody?: string;
}

export const ComposeModal: React.FC<ComposeModalProps> = ({
  isOpen,
  onClose,
  onSend,
  currentMailbox,
  initialTo = "",
  initialSubject = "",
  initialBody = "",
}) => {
  const [to, setTo] = useState(initialTo);
  const [subject, setSubject] = useState(initialSubject);
  const [body, setBody] = useState(initialBody);
  const [minimized, setMinimized] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [prevKey, setPrevKey] = useState(`${isOpen}|${initialTo}|${initialSubject}|${initialBody}`);

  const nextKey = `${isOpen}|${initialTo}|${initialSubject}|${initialBody}`;
  if (nextKey !== prevKey) {
    setPrevKey(nextKey);
    if (isOpen) {
      setTo(initialTo);
      setSubject(initialSubject);
      setBody(initialBody);
      setErrorMsg(null);
    }
  }

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!to.trim()) {
      setErrorMsg("Please specify a recipient email address.");
      return;
    }
    setIsSending(true);
    try {
      const ok = await onSend({ to: to.trim(), subject: subject.trim(), body });
      if (ok) {
        setTo("");
        setSubject("");
        setBody("");
        onClose();
      } else {
        setErrorMsg(
          "Message was not sent because outbound delivery is unavailable. Your draft has been preserved."
        );
      }
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="fixed bottom-0 right-8 w-[580px] max-w-[calc(100vw-32px)] bg-white rounded-t-lg shadow-2xl border border-[#edebe9] z-50 flex flex-col overflow-hidden text-xs">
      <div className="h-[40px] bg-[#dc2626] text-white flex items-center justify-between px-3 select-none">
        <span className="font-semibold text-xs truncate">
          {subject ? subject : "New message"}
        </span>
        <div className="flex items-center space-x-1">
          <button
            type="button"
            onClick={() => setMinimized(!minimized)}
            className="p-1 hover:bg-[#b91c1c] rounded transition-colors cursor-pointer"
            title="Minimize"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onClose}
            className="p-1 hover:bg-[#b91c1c] rounded transition-colors cursor-pointer"
            title="Close"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {!minimized && (
        <form onSubmit={handleSubmit} className="flex flex-col h-[440px]">
          <div className="px-4 py-2 bg-amber-50 border-b border-amber-200 text-amber-900 flex items-center gap-2 text-[11px]">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-amber-600" />
            <span>
              Outbound SMTP transport is not configured on this server. Sending will fail and preserve your draft.
            </span>
          </div>

          {errorMsg && (
            <div className="px-4 py-2 bg-rose-50 border-b border-rose-200 text-rose-700 text-[11px]">
              {errorMsg}
            </div>
          )}

          <div className="flex items-center px-4 py-2 border-b border-[#edebe9] bg-[#fdfdfd] text-[#605e5c]">
            <span className="w-14 text-[#a19f9d]">From:</span>
            <span className="font-medium text-[#201f1e]">{currentMailbox}</span>
          </div>

          <div className="flex items-center px-4 py-2 border-b border-[#edebe9]">
            <span className="w-14 text-[#605e5c] font-semibold">To:</span>
            <input
              type="text"
              value={to}
              onChange={(e) => setTo(e.target.value)}
              placeholder="recipient@example.com"
              className="flex-1 bg-transparent text-[#201f1e] focus:outline-none"
              required
            />
          </div>

          <div className="flex items-center px-4 py-2 border-b border-[#edebe9]">
            <span className="w-14 text-[#605e5c] font-semibold">Subject:</span>
            <input
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Add a subject"
              className="flex-1 bg-transparent text-[#201f1e] font-medium focus:outline-none"
            />
          </div>

          <div className="flex-1 p-4 overflow-y-auto">
            <textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Compose your message here..."
              className="w-full h-full resize-none border-none focus:outline-none text-xs text-[#201f1e] leading-relaxed"
            />
          </div>

          <div className="p-3 bg-[#fdfdfd] border-t border-[#edebe9] flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <button
                type="submit"
                disabled={isSending}
                className="flex items-center gap-1.5 px-4 py-1.5 bg-[#dc2626] hover:bg-[#b91c1c] text-white font-semibold rounded text-xs transition-colors shadow-xs cursor-pointer disabled:opacity-60"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{isSending ? "Attempting..." : "Send"}</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                className="px-3 py-1.5 text-[#605e5c] hover:bg-[#edebe9] rounded transition-colors cursor-pointer"
              >
                Close
              </button>
            </div>
            <span className="text-[10px] text-slate-400">
              Plain-text composer (attachments disabled)
            </span>
          </div>
        </form>
      )}
    </div>
  );
};
