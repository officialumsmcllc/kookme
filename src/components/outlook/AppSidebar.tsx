/* ==============================================================
 * Created & Owned by: officialum1
 * Suite: umiskills
 * Project: Inlook.com (Outlook-Style Webmail Platform)
 * ============================================================== */

"use client";

import React from "react";
import {
  ChevronDown,
  ChevronRight,
  Inbox,
  AlertOctagon,
  FileText,
  Send,
  Trash2,
  Archive,
  Star,
  Plus,
  FolderOpen,
} from "lucide-react";
import { EmailFolder } from "@/lib/types";

interface AppSidebarProps {
  currentFolder: EmailFolder;
  onSelectFolder: (folder: EmailFolder) => void;
  unreadCount: number;
  onCompose: () => void;
  currentMailbox: string;
}

export const AppSidebar: React.FC<AppSidebarProps> = ({
  currentFolder,
  onSelectFolder,
  unreadCount,
  onCompose,
  currentMailbox,
}) => {
  const [foldersOpen, setFoldersOpen] = React.useState(true);
  const [favoritesOpen, setFavoritesOpen] = React.useState(true);

  return (
    <div className="w-[220px] flex flex-col justify-between py-3 px-3 bg-white text-xs select-none border-r border-[#edebe9] shrink-0">
      <div>
        {/* New Mail Button */}
        <button
          onClick={onCompose}
          className="w-full h-[38px] bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-semibold text-xs rounded-lg flex items-center justify-center gap-2 shadow-xs transition-all mb-3.5"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" />
          <span>New mail</span>
        </button>

          {/* Section: Favorites */}
          <div className="mb-2">
            <button
              onClick={() => setFavoritesOpen(!favoritesOpen)}
              className="w-full flex items-center gap-1.5 px-2 py-1 text-[11px] font-semibold text-[#605e5c] hover:text-[#201f1e] uppercase tracking-wider"
            >
              {favoritesOpen ? (
                <ChevronDown className="w-3.5 h-3.5 text-[#605e5c]" />
              ) : (
                <ChevronRight className="w-3.5 h-3.5 text-[#605e5c]" />
              )}
              <span>Favorites</span>
            </button>

            {favoritesOpen && (
              <div className="mt-0.5 space-y-0.5">
                <button
                  onClick={() => onSelectFolder("inbox")}
                  className={`w-full flex items-center justify-between px-3 py-1.5 rounded text-xs transition-colors ${
                    currentFolder === "inbox"
                      ? "bg-[#eff6fc] text-[#0078d4] font-semibold"
                      : "text-[#201f1e] hover:bg-[#f3f2f1]"
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <Inbox className="w-4 h-4" />
                    <span>Inbox</span>
                  </div>
                  {unreadCount > 0 && (
                    <span className="bg-[#0078d4] text-white text-[10px] font-bold px-1.5 py-0.2 rounded-full">
                      {unreadCount}
                    </span>
                  )}
                </button>

                <button
                  onClick={() => onSelectFolder("sent")}
                  className={`w-full flex items-center gap-2.5 px-3 py-1.5 rounded text-xs transition-colors ${
                    currentFolder === "sent"
                      ? "bg-[#eff6fc] text-[#0078d4] font-semibold"
                      : "text-[#201f1e] hover:bg-[#f3f2f1]"
                  }`}
                >
                  <Send className="w-4 h-4" />
                  <span>Sent Items</span>
                </button>

                <button
                  onClick={() => onSelectFolder("trash")}
                  className={`w-full flex items-center gap-2.5 px-3 py-1.5 rounded text-xs transition-colors ${
                    currentFolder === "trash"
                      ? "bg-[#eff6fc] text-[#0078d4] font-semibold"
                      : "text-[#201f1e] hover:bg-[#f3f2f1]"
                  }`}
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Deleted Items</span>
                </button>
              </div>
            )}
          </div>

          {/* Section: Folders */}
          <div>
            <button
              onClick={() => setFoldersOpen(!foldersOpen)}
              className="w-full flex items-center gap-1.5 px-2 py-1 text-[11px] font-semibold text-[#605e5c] hover:text-[#201f1e] uppercase tracking-wider"
            >
              {foldersOpen ? (
                <ChevronDown className="w-3.5 h-3.5 text-[#605e5c]" />
              ) : (
                <ChevronRight className="w-3.5 h-3.5 text-[#605e5c]" />
              )}
              <span>Folders</span>
            </button>

            {foldersOpen && (
              <div className="mt-0.5 space-y-0.5">
                <button
                  onClick={() => onSelectFolder("inbox")}
                  className={`w-full flex items-center justify-between px-3 py-1.5 rounded text-xs transition-colors ${
                    currentFolder === "inbox"
                      ? "bg-[#eff6fc] text-[#0078d4] font-semibold"
                      : "text-[#201f1e] hover:bg-[#f3f2f1]"
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <Inbox className="w-4 h-4" />
                    <span>Inbox</span>
                  </div>
                  {unreadCount > 0 && (
                    <span className="text-[#0078d4] text-[11px] font-bold">
                      {unreadCount}
                    </span>
                  )}
                </button>

                <button
                  onClick={() => onSelectFolder("junk")}
                  className={`w-full flex items-center gap-2.5 px-3 py-1.5 rounded text-xs transition-colors ${
                    currentFolder === "junk"
                      ? "bg-[#eff6fc] text-[#0078d4] font-semibold"
                      : "text-[#201f1e] hover:bg-[#f3f2f1]"
                  }`}
                >
                  <AlertOctagon className="w-4 h-4 text-amber-600" />
                  <span>Junk Email</span>
                </button>

                <button
                  onClick={() => onSelectFolder("drafts")}
                  className={`w-full flex items-center gap-2.5 px-3 py-1.5 rounded text-xs transition-colors ${
                    currentFolder === "drafts"
                      ? "bg-[#eff6fc] text-[#0078d4] font-semibold"
                      : "text-[#201f1e] hover:bg-[#f3f2f1]"
                  }`}
                >
                  <FileText className="w-4 h-4" />
                  <span>Drafts</span>
                </button>

                <button
                  onClick={() => onSelectFolder("sent")}
                  className={`w-full flex items-center gap-2.5 px-3 py-1.5 rounded text-xs transition-colors ${
                    currentFolder === "sent"
                      ? "bg-[#eff6fc] text-[#0078d4] font-semibold"
                      : "text-[#201f1e] hover:bg-[#f3f2f1]"
                  }`}
                >
                  <Send className="w-4 h-4" />
                  <span>Sent Items</span>
                </button>

                <button
                  onClick={() => onSelectFolder("trash")}
                  className={`w-full flex items-center gap-2.5 px-3 py-1.5 rounded text-xs transition-colors ${
                    currentFolder === "trash"
                      ? "bg-[#eff6fc] text-[#0078d4] font-semibold"
                      : "text-[#201f1e] hover:bg-[#f3f2f1]"
                  }`}
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Deleted Items</span>
                </button>

                <button
                  onClick={() => onSelectFolder("archive")}
                  className={`w-full flex items-center gap-2.5 px-3 py-1.5 rounded text-xs transition-colors ${
                    currentFolder === "archive"
                      ? "bg-[#eff6fc] text-[#0078d4] font-semibold"
                      : "text-[#201f1e] hover:bg-[#f3f2f1]"
                  }`}
                >
                  <Archive className="w-4 h-4" />
                  <span>Archive</span>
                </button>

                <button
                  onClick={() => onSelectFolder("flagged")}
                  className={`w-full flex items-center gap-2.5 px-3 py-1.5 rounded text-xs transition-colors ${
                    currentFolder === "flagged"
                      ? "bg-[#eff6fc] text-[#0078d4] font-semibold"
                      : "text-[#201f1e] hover:bg-[#f3f2f1]"
                  }`}
                >
                  <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
                  <span>Flagged</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Footer info: storage indicator & version */}
        <div className="pt-3 border-t border-[#edebe9] text-[11px] text-[#605e5c] space-y-1 px-1">
          <div className="flex justify-between items-center text-[10px]">
            <span>Storage (Unlimited)</span>
            <span className="font-semibold text-[#0078d4]">Active</span>
          </div>
          <div className="w-full bg-[#f3f2f1] h-1.5 rounded-full overflow-hidden">
            <div className="bg-[#0078d4] h-full w-[12%]" />
          </div>
          <div className="text-[10px] text-[#a19f9d] pt-1">
            InlookMail &bull; Enterprise Webmail
          </div>
        </div>
      </div>
  );
};
