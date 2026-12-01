/* ==============================================================
 * Created & Owned by: officialum1
 * Suite: umiskills
 * Project: Inlook.com (Outlook-Style Webmail Platform)
 * ============================================================== */

"use client";

import React, { useState } from "react";
import {
  X,
  Minus,
  Maximize2,
  Paperclip,
  Trash2,
  Send,
  Bold,
  Italic,
  Underline,
  List,
} from "lucide-react";

interface ComposeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSend: (email: { to: string; subject: string; body: string }) => void;
  currentMailbox: string;
  initialTo?: string;
  initialSubject?: string;
}

export const ComposeModal: React.FC<ComposeModalProps> = ({
  isOpen,
  onClose,
  onSend,
  currentMailbox,
  initialTo = "",
  initialSubject = "",
}) => {
  const [to, setTo] = useState(initialTo);
  const [subject, setSubject] = useState(initialSubject);
  const [body, setBody] = useState("");
  const [minimized, setMinimized] = useState(false);

  React.useEffect(() => {
    if (initialTo) setTo(initialTo);
    if (initialSubject) setSubject(initialSubject);
  }, [initialTo, initialSubject]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!to.trim()) {
      alert("Please specify a recipient email address.");
      return;
    }
    onSend({ to, subject, body });
    setTo("");
    setSubject("");
    setBody("");
    onClose();
  };

  return (
    <div className="fixed bottom-0 right-8 w-[580px] max-w-[calc(100vw-32px)] bg-white rounded-t-lg shadow-2xl border border-[#edebe9] z-50 flex flex-col overflow-hidden text-xs">
      {/* Header Bar */}
      <div className="h-[40px] bg-[#dc2626] text-white flex items-center justify-between px-3 select-none">
        <span className="font-semibold text-xs truncate">
          {subject ? subject : "New message"}
        </span>
        <div className="flex items-center space-x-1">
          <button
            onClick={() => setMinimized(!minimized)}
            className="p-1 hover:bg-[#b91c1c] rounded transition-colors"
            title="Minimize"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={onClose}
            className="p-1 hover:bg-[#b91c1c] rounded transition-colors"
            title="Close"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {!minimized && (
        <form onSubmit={handleSubmit} className="flex flex-col h-[420px]">
          {/* Top Info: From */}
          <div className="flex items-center px-4 py-2 border-b border-[#edebe9] bg-[#fdfdfd] text-[#605e5c]">
            <span className="w-12 text-[#a19f9d]">From:</span>
            <span className="font-medium text-[#201f1e]">{currentMailbox}</span>
          </div>

          {/* Recipient Field */}
          <div className="flex items-center px-4 py-2 border-b border-[#edebe9]">
            <span className="w-12 text-[#605e5c] font-semibold">To:</span>
            <input
              type="email"
              value={to}
              onChange={(e) => setTo(e.target.value)}
              placeholder="Enter recipient email address..."
              className="flex-1 bg-transparent text-[#201f1e] focus:outline-none"
              required
            />
          </div>

          {/* Subject Field */}
          <div className="flex items-center px-4 py-2 border-b border-[#edebe9]">
            <span className="w-12 text-[#605e5c] font-semibold">Subject:</span>
            <input
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Add a subject"
              className="flex-1 bg-transparent text-[#201f1e] font-medium focus:outline-none"
            />
          </div>

          {/* Body Area */}
          <div className="flex-1 p-4 overflow-y-auto">
            <textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Compose your message here..."
              className="w-full h-full resize-none border-none focus:outline-none text-xs text-[#201f1e] leading-relaxed"
            />
          </div>

          {/* Formatting & Action Footer */}
          <div className="p-3 bg-[#fdfdfd] border-t border-[#edebe9] flex items-center justify-between">
            <div className="flex items-center space-x-1">
              <button
                type="submit"
                className="flex items-center gap-1.5 px-4 py-1.5 bg-[#dc2626] hover:bg-[#b91c1c] text-white font-semibold rounded text-xs transition-colors shadow-xs"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Send</span>
              </button>

              <button
                type="button"
                onClick={onClose}
                className="px-3 py-1.5 text-[#605e5c] hover:bg-[#edebe9] rounded transition-colors"
              >
                Discard
              </button>
            </div>

            {/* Quick formatting icons */}
            <div className="flex items-center space-x-1 text-[#605e5c]">
              <button
                type="button"
                className="p-1.5 hover:bg-[#edebe9] rounded"
                title="Attach file"
              >
                <Paperclip className="w-4 h-4" />
              </button>
              <button
                type="button"
                className="p-1.5 hover:bg-[#edebe9] rounded"
                title="Bold"
              >
                <Bold className="w-4 h-4" />
              </button>
              <button
                type="button"
                className="p-1.5 hover:bg-[#edebe9] rounded"
                title="Italic"
              >
                <Italic className="w-4 h-4" />
              </button>
              <button
                type="button"
                className="p-1.5 hover:bg-[#edebe9] rounded"
                title="Underline"
              >
                <Underline className="w-4 h-4" />
              </button>
              <button
                type="button"
                className="p-1.5 hover:bg-[#edebe9] rounded"
                title="List"
              >
                <List className="w-4 h-4" />
              </button>
            </div>
          </div>
        </form>
      )}
    </div>
  );
};
