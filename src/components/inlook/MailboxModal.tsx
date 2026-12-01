/* ==============================================================
 * Created & Owned by: officialum1
 * Suite: umiskills
 * Project: InlookLive.com (Outlook-Style Webmail Platform)
 * ============================================================== */

"use client";

import React, { useState } from "react";
import {
  X,
  Mail,
  Copy,
  Check,
  Plus,
  Sparkles,
  Terminal,
  ShieldCheck,
  ArrowRight,
  Globe,
} from "lucide-react";
import { Mailbox } from "@/lib/types";

interface MailboxModalProps {
  isOpen: boolean;
  onClose: () => void;
  mailboxes: Mailbox[];
  currentMailbox: string;
  onSelectMailbox: (address: string) => void;
  onGenerateNew: () => void;
  onCreateCustom: (address: string) => void;
}

export const MailboxModal: React.FC<MailboxModalProps> = ({
  isOpen,
  onClose,
  mailboxes,
  currentMailbox,
  onSelectMailbox,
  onGenerateNew,
  onCreateCustom,
}) => {
  const [customInput, setCustomInput] = useState("");
  const [copiedAddress, setCopiedAddress] = useState(false);
  const [activeTab, setActiveTab] = useState<"switch" | "api">("switch");

  if (!isOpen) return null;

  const handleCopyCurrent = () => {
    navigator.clipboard.writeText(currentMailbox);
    setCopiedAddress(true);
    setTimeout(() => setCopiedAddress(false), 2000);
  };

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customInput.trim()) return;
    onCreateCustom(customInput.trim());
    setCustomInput("");
  };

  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center z-50 p-4 select-none">
      <div className="bg-white rounded-lg shadow-2xl border border-[#edebe9] w-full max-w-lg overflow-hidden flex flex-col text-xs">
        {/* Modal Header */}
        <div className="px-5 py-4 border-b border-[#edebe9] flex items-center justify-between bg-[#fbfbfb]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-[#eff6fc] text-[#0078d4] flex items-center justify-center font-bold">
              <Mail className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-[#201f1e]">Inlook Mailbox Manager</h2>
              <p className="text-[11px] text-[#605e5c]">
                Haromail-compatible private inboxes & automated OTP extraction
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 text-[#605e5c] hover:bg-[#edebe9] rounded transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-[#edebe9] px-5 bg-white">
          <button
            onClick={() => setActiveTab("switch")}
            className={`py-2.5 px-3 font-semibold text-xs border-b-2 transition-colors ${
              activeTab === "switch"
                ? "border-[#0078d4] text-[#0078d4]"
                : "border-transparent text-[#605e5c] hover:text-[#201f1e]"
            }`}
          >
            Switch & Create Inboxes
          </button>
          <button
            onClick={() => setActiveTab("api")}
            className={`py-2.5 px-3 font-semibold text-xs border-b-2 transition-colors flex items-center gap-1.5 ${
              activeTab === "api"
                ? "border-[#0078d4] text-[#0078d4]"
                : "border-transparent text-[#605e5c] hover:text-[#201f1e]"
            }`}
          >
            <Terminal className="w-3.5 h-3.5" />
            <span>Developer & Bot API</span>
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 max-h-[70vh] overflow-y-auto space-y-5">
          {activeTab === "switch" ? (
            <>
              {/* Active Mailbox Capsule */}
              <div className="p-3 bg-[#eff6fc] border border-[#c7e0f4] rounded-md flex items-center justify-between">
                <div>
                  <div className="text-[10px] uppercase font-bold text-[#0078d4] tracking-wider">
                    Current Active Inbox
                  </div>
                  <div className="font-mono text-sm font-semibold text-[#201f1e] mt-0.5">
                    {currentMailbox}
                  </div>
                </div>
                <button
                  onClick={handleCopyCurrent}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-[#0078d4] hover:bg-[#106ebe] text-white rounded text-xs font-medium transition-colors shadow-xs"
                >
                  {copiedAddress ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-green-200" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>

              {/* Action Buttons: 1-Click Generate or Custom */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  onClick={onGenerateNew}
                  className="flex items-center justify-center gap-2 p-3 border-2 border-dashed border-[#0078d4]/40 hover:border-[#0078d4] hover:bg-[#f0f8ff] rounded-md transition-all text-[#0078d4] font-semibold text-xs text-center"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Generate Random Inbox</span>
                </button>

                <form onSubmit={handleCustomSubmit} className="flex gap-1.5">
                  <input
                    type="text"
                    value={customInput}
                    onChange={(e) => setCustomInput(e.target.value)}
                    placeholder="custom@inlooklive.com"
                    className="flex-1 px-3 py-2 border border-[#edebe9] rounded-md focus:outline-none focus:border-[#0078d4] text-xs"
                  />
                  <button
                    type="submit"
                    className="px-3 py-2 bg-[#201f1e] hover:bg-black text-white rounded-md font-semibold text-xs transition-colors shrink-0"
                  >
                    Add
                  </button>
                </form>
              </div>

              {/* Available Inboxes List */}
              <div>
                <h3 className="text-xs font-bold text-[#605e5c] uppercase tracking-wider mb-2">
                  Saved Private Inboxes ({mailboxes.length})
                </h3>
                <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                  {mailboxes.map((box) => {
                    const isSelected = box.address.toLowerCase() === currentMailbox.toLowerCase();
                    return (
                      <div
                        key={box.address}
                        onClick={() => {
                          onSelectMailbox(box.address);
                          onClose();
                        }}
                        className={`flex items-center justify-between p-2.5 rounded border transition-all cursor-pointer ${
                          isSelected
                            ? "bg-[#edebe9] border-[#0078d4] font-semibold text-[#0078d4]"
                            : "bg-white hover:bg-[#f3f2f1] border-[#edebe9] text-[#201f1e]"
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <Globe className="w-3.5 h-3.5 text-[#0078d4]" />
                          <span className="font-mono text-xs">{box.address}</span>
                          {box.isLinked ? (
                            <span className="text-[10px] text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full font-medium flex items-center gap-1">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                              Connected Outlook
                            </span>
                          ) : box.syncStatus === "error" ? (
                            <span className="text-[10px] text-rose-700 bg-rose-50 border border-rose-200 px-2 py-0.5 rounded-full font-medium">
                              Reconnect Required
                            </span>
                          ) : box.syncStatus === "needs_token" ? (
                            <span className="text-[10px] text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full font-medium">
                              Token Needed
                            </span>
                          ) : box.label ? (
                            <span className="text-[10px] text-[#605e5c] bg-gray-100 px-1.5 py-0.5 rounded">
                              {box.label}
                            </span>
                          ) : null}
                        </div>
                        {isSelected ? (
                          <span className="text-[11px] text-[#0078d4] font-bold">Active</span>
                        ) : (
                          <span className="text-[11px] text-[#605e5c] hover:text-[#0078d4]">
                            Switch &rarr;
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          ) : (
            /* Developer & Automation Bot Tab */
            <div className="space-y-4">
              <div className="p-3 bg-amber-50 border border-amber-200 rounded text-amber-900 text-xs">
                <strong>🤖 Automation & Scripts Ready:</strong> Use these endpoints in Python, Node.js, Selenium, or Puppeteer to automatically retrieve OTP verification codes without browser interaction.
              </div>

              <div>
                <label className="font-semibold text-xs text-[#201f1e] block mb-1">
                  1. Get Latest OTP Code (JSON API):
                </label>
                <div className="bg-[#1e1e1e] text-green-400 p-3 rounded font-mono text-[11px] overflow-x-auto select-all">
                  curl -X GET &quot;https://inlooklive.com/api/otp?mailbox={currentMailbox}&quot; \<br />
                  &nbsp;&nbsp;-H &quot;x-inlook-api-key: YOUR_INLOOK_API_KEY&quot;
                </div>
              </div>

              <div>
                <label className="font-semibold text-xs text-[#201f1e] block mb-1">
                  2. Push Incoming Email (Webhook Endpoint):
                </label>
                <div className="bg-[#1e1e1e] text-green-400 p-3 rounded font-mono text-[11px] overflow-x-auto select-all">
                  curl -X POST &quot;https://inlooklive.com/api/emails&quot; \<br />
                  &nbsp;&nbsp;-H &quot;Content-Type: application/json&quot; \<br />
                  &nbsp;&nbsp;-d &apos;&#123;&quot;mailbox&quot;: &quot;{currentMailbox}&quot;, &quot;subject&quot;: &quot;Security OTP&quot;, &quot;bodyText&quot;: &quot;Your OTP is 849201&quot;&#125;&apos;
                </div>
              </div>

              <div className="text-[11px] text-[#605e5c] border-t border-[#edebe9] pt-3">
                Built &amp; Maintained by: <span className="font-semibold text-[#201f1e]">InlookLive Systems</span>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="px-5 py-3 border-t border-[#edebe9] bg-[#fbfbfb] flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-[#edebe9] hover:bg-[#e1dfdd] text-[#201f1e] rounded font-medium text-xs transition-colors"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
