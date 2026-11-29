/* ==============================================================
 * Created & Owned by: officialum1
 * Suite: umiskills
 * Project: Inlook.com (Outlook-Style Webmail Platform)
 * ============================================================== */

"use client";

import React, { useState } from "react";
import {
  Filter,
  Check,
  Pin,
  Star,
  Trash2,
  Mail,
  MailOpen,
  KeyRound,
  Shield,
  ArrowUpDown,
} from "lucide-react";
import { Email, EmailCategory } from "@/lib/types";

interface MailListPaneProps {
  emails: Email[];
  selectedEmailId: string | null;
  onSelectEmail: (email: Email) => void;
  activeCategory: EmailCategory;
  onCategoryChange: (category: EmailCategory) => void;
  onDeleteEmail: (id: string, e: React.MouseEvent) => void;
  onToggleRead: (id: string, currentUnread: boolean, e: React.MouseEvent) => void;
  onToggleFlag: (id: string, e: React.MouseEvent) => void;
  onTogglePin: (id: string, e: React.MouseEvent) => void;
  filterUnreadOnly: boolean;
  onToggleFilterUnread: () => void;
}

export const MailListPane: React.FC<MailListPaneProps> = ({
  emails,
  selectedEmailId,
  onSelectEmail,
  activeCategory,
  onCategoryChange,
  onDeleteEmail,
  onToggleRead,
  onToggleFlag,
  onTogglePin,
  filterUnreadOnly,
  onToggleFilterUnread,
}) => {
  const [filterDropdownOpen, setFilterDropdownOpen] = useState(false);

  const formatEmailDate = (isoDate: string) => {
    try {
      const d = new Date(isoDate);
      const now = new Date();
      const isToday = d.toDateString() === now.toDateString();
      if (isToday) {
        return d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
      }
      return d.toLocaleDateString([], { month: "short", day: "numeric" });
    } catch {
      return "";
    }
  };

  const displayedEmails = filterUnreadOnly
    ? emails.filter((e) => e.unread)
    : emails;

  return (
    <div className="w-[340px] md:w-[380px] h-full bg-white border-r border-[#edebe9] flex flex-col select-none">
      {/* 1. Focused vs Other Outlook Tabs */}
      <div className="flex items-center justify-between px-3 h-[42px] border-b border-[#edebe9] bg-white">
        <div className="flex items-center space-x-5 text-xs">
          <button
            onClick={() => onCategoryChange("focused")}
            className={`h-[41px] flex items-center font-semibold transition-colors cursor-pointer ${
              activeCategory === "focused"
                ? "text-[#0078d4] border-b-2 border-[#0078d4]"
                : "text-[#605e5c] hover:text-[#201f1e]"
            }`}
          >
            Focused
          </button>
          <button
            onClick={() => onCategoryChange("other")}
            className={`h-[41px] flex items-center font-semibold transition-colors cursor-pointer ${
              activeCategory === "other"
                ? "text-[#0078d4] border-b-2 border-[#0078d4]"
                : "text-[#605e5c] hover:text-[#201f1e]"
            }`}
          >
            Other
          </button>
        </div>

        {/* Filter dropdown */}
        <div className="relative">
          <button
            onClick={() => setFilterDropdownOpen(!filterDropdownOpen)}
            className={`flex items-center gap-1 px-2 py-1 rounded text-xs transition-colors ${
              filterUnreadOnly
                ? "bg-[#eff6fc] text-[#0078d4] font-medium"
                : "text-[#605e5c] hover:bg-[#f3f2f1]"
            }`}
            title="Filter messages"
          >
            <Filter className="w-3.5 h-3.5" />
            <span className="text-[11px]">{filterUnreadOnly ? "Unread" : "Filter"}</span>
          </button>

          {filterDropdownOpen && (
            <div className="absolute right-0 top-full mt-1 w-36 bg-white border border-[#edebe9] shadow-lg rounded py-1 z-30 text-xs">
              <button
                onClick={() => {
                  if (filterUnreadOnly) onToggleFilterUnread();
                  setFilterDropdownOpen(false);
                }}
                className={`w-full text-left px-3 py-1.5 hover:bg-[#f3f2f1] flex items-center justify-between ${
                  !filterUnreadOnly ? "font-semibold text-[#0078d4]" : "text-[#201f1e]"
                }`}
              >
                <span>All mail</span>
                {!filterUnreadOnly && <Check className="w-3.5 h-3.5" />}
              </button>
              <button
                onClick={() => {
                  if (!filterUnreadOnly) onToggleFilterUnread();
                  setFilterDropdownOpen(false);
                }}
                className={`w-full text-left px-3 py-1.5 hover:bg-[#f3f2f1] flex items-center justify-between ${
                  filterUnreadOnly ? "font-semibold text-[#0078d4]" : "text-[#201f1e]"
                }`}
              >
                <span>Unread only</span>
                {filterUnreadOnly && <Check className="w-3.5 h-3.5" />}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* 2. Email List */}
      <div className="flex-1 overflow-y-auto divide-y divide-[#f3f2f1]">
        {displayedEmails.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-48 p-4 text-center text-[#605e5c]">
            <div className="w-10 h-10 rounded-full bg-[#f3f2f1] flex items-center justify-center text-[#a19f9d] mb-2">
              <Mail className="w-5 h-5" />
            </div>
            <p className="text-xs font-semibold text-[#201f1e]">Nothing in this view</p>
            <p className="text-[11px] text-[#a19f9d] mt-1">
              Your inbox is clean or no matching messages found.
            </p>
          </div>
        ) : (
          displayedEmails.map((email) => {
            const isSelected = selectedEmailId === email.id;

            return (
              <div
                key={email.id}
                onClick={() => onSelectEmail(email)}
                className={`group relative p-3 cursor-pointer transition-colors border-l-[3px] ${
                  isSelected
                    ? "bg-[#edebe9] border-l-[#0078d4]"
                    : email.unread
                    ? "bg-white hover:bg-[#f9f9f9] border-l-[#0078d4]"
                    : "bg-white hover:bg-[#f3f2f1] border-l-transparent"
                }`}
              >
                {/* Header Row: Sender + Date */}
                <div className="flex items-center justify-between mb-1">
                  <div className="flex items-center gap-1.5 min-w-0 pr-2">
                    {/* Unread Blue Dot */}
                    {email.unread && (
                      <span className="w-2 h-2 rounded-full bg-[#0078d4] shrink-0" />
                    )}
                    {email.pinned && (
                      <Pin className="w-3 h-3 text-[#0078d4] fill-[#0078d4] shrink-0" />
                    )}
                    <span
                      className={`text-xs truncate ${
                        email.unread
                          ? "font-bold text-[#201f1e]"
                          : "font-semibold text-[#323130]"
                      }`}
                    >
                      {email.fromName}
                    </span>
                  </div>

                  <span
                    className={`text-[11px] shrink-0 ${
                      email.unread ? "font-bold text-[#0078d4]" : "text-[#605e5c]"
                    }`}
                  >
                    {formatEmailDate(email.date)}
                  </span>
                </div>

                {/* Subject Row */}
                <div
                  className={`text-xs truncate mb-1 ${
                    email.unread ? "font-semibold text-[#201f1e]" : "text-[#323130]"
                  }`}
                >
                  {email.subject}
                </div>

                {/* Preview Snippet */}
                <div className="text-[11px] text-[#605e5c] line-clamp-1 mb-1.5 leading-relaxed">
                  {email.preview}
                </div>

                {/* Badges: OTP or Security */}
                <div className="flex items-center gap-1.5">
                  {email.otpCode && (
                    <span className="inline-flex items-center gap-1 bg-[#eff6fc] text-[#0078d4] text-[10px] font-bold px-1.5 py-0.5 rounded border border-[#0078d4]/20">
                      <KeyRound className="w-3 h-3" />
                      <span>OTP: {email.otpCode}</span>
                    </span>
                  )}
                  {email.fromEmail.includes("microsoft") && (
                    <span className="inline-flex items-center gap-0.5 text-[10px] text-green-700 bg-green-50 px-1 rounded">
                      <Shield className="w-2.5 h-2.5" />
                      <span>Verified</span>
                    </span>
                  )}
                </div>

                {/* Quick Action Icons on Hover */}
                <div className="absolute right-2 top-3 hidden group-hover:flex items-center gap-1 bg-white/90 backdrop-blur-xs px-1 py-0.5 rounded shadow-xs border border-[#edebe9]">
                  <button
                    onClick={(e) => onTogglePin(email.id, e)}
                    className="p-1 hover:bg-[#edebe9] text-[#605e5c] hover:text-[#0078d4] rounded"
                    title={email.pinned ? "Unpin message" : "Pin to top"}
                  >
                    <Pin
                      className={`w-3.5 h-3.5 ${
                        email.pinned ? "fill-[#0078d4] text-[#0078d4]" : ""
                      }`}
                    />
                  </button>

                  <button
                    onClick={(e) => onToggleRead(email.id, email.unread, e)}
                    className="p-1 hover:bg-[#edebe9] text-[#605e5c] hover:text-[#0078d4] rounded"
                    title={email.unread ? "Mark as read" : "Mark as unread"}
                  >
                    {email.unread ? (
                      <MailOpen className="w-3.5 h-3.5" />
                    ) : (
                      <Mail className="w-3.5 h-3.5" />
                    )}
                  </button>

                  <button
                    onClick={(e) => onToggleFlag(email.id, e)}
                    className="p-1 hover:bg-[#edebe9] text-[#605e5c] hover:text-amber-500 rounded"
                    title={email.flagged ? "Unflag" : "Flag"}
                  >
                    <Star
                      className={`w-3.5 h-3.5 ${
                        email.flagged ? "text-amber-500 fill-amber-500" : ""
                      }`}
                    />
                  </button>

                  <button
                    onClick={(e) => onDeleteEmail(email.id, e)}
                    className="p-1 hover:bg-red-50 text-[#605e5c] hover:text-red-600 rounded"
                    title="Delete"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
