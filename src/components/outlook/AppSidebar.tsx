/* ==============================================================
 * Created & Owned by: officialum1
 * Suite: umiskills
 * Project: InlookLive.com (Outlook-Style Webmail Platform)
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
import { EmailFolder, Mailbox } from "@/lib/types";

interface AppSidebarProps {
  currentFolder: EmailFolder;
  onSelectFolder: (folder: EmailFolder) => void;
  unreadCount: number;
  onCompose: () => void;
  currentMailbox: string;
  mailboxes?: Mailbox[];
  onSelectMailbox?: (address: string) => void;
}

export const AppSidebar: React.FC<AppSidebarProps> = ({
  currentFolder,
  onSelectFolder,
  unreadCount,
  onCompose,
  currentMailbox,
  mailboxes = [],
  onSelectMailbox,
}) => {
  const [foldersOpen, setFoldersOpen] = React.useState(true);
  const [favoritesOpen, setFavoritesOpen] = React.useState(true);

  let isAdminUser = false;
  try {
    const raw = typeof window !== "undefined" ? localStorage.getItem("inlook_user") : null;
    if (raw) {
      const parsed = JSON.parse(raw);
      isAdminUser = parsed?.role === "admin" || parsed?.email?.toLowerCase() === "admin@inlooklive.com";
    }
  } catch {
    isAdminUser = false;
  }

  const linkedAccounts = isAdminUser
    ? mailboxes.filter(
        (b) =>
          b.isLinked ||
          b.provider === "microsoft" ||
          b.address.toLowerCase().includes("@outlook.") ||
          b.address.toLowerCase().includes("@hotmail.")
      )
    : [];
  const activeCount = linkedAccounts.filter((b) => b.isLinked).length;

  return (
    <div className="w-[220px] flex flex-col justify-between py-3 px-3 bg-white text-xs select-none border-r border-[#edebe9] shrink-0">
      <div>
        {/* New Mail Button */}
        <button
          onClick={onCompose}
          className="w-full h-[38px] bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-700 hover:to-rose-700 text-white font-semibold text-xs rounded-lg flex items-center justify-center gap-2 shadow-xs transition-all mb-3.5"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" />
          <span>New mail</span>
        </button>

        {/* Section: Connected Outlook Accounts */}
        {linkedAccounts.length > 0 && (
          <div className="mb-3.5 p-2 bg-[#fef2f2] border border-[#fecaca] rounded-lg">
            <div className="flex items-center justify-between text-[10px] font-bold text-[#991b1b] mb-1.5 uppercase tracking-wider">
              <span className="flex items-center gap-1.5">
                <span className={`w-2 h-2 rounded-full ${activeCount > 0 ? "bg-emerald-500 animate-pulse" : "bg-amber-500"}`} />
                Outlook Sync
              </span>
              <span className="text-[9px] bg-red-200/70 text-red-900 px-1.5 py-0.2 rounded-full font-mono">
                {activeCount}/{linkedAccounts.length}
              </span>
            </div>
            <div className="space-y-1 max-h-48 overflow-y-auto pr-0.5">
              {linkedAccounts.map((box) => {
                const isCurrent = box.address.toLowerCase() === currentMailbox.toLowerCase();
                return (
                  <button
                    key={box.address}
                    onClick={() => onSelectMailbox?.(box.address)}
                    className={`w-full text-left px-2 py-1.5 rounded text-xs flex items-center justify-between transition-colors cursor-pointer ${
                      isCurrent
                        ? "bg-[#dc2626] text-white font-semibold shadow-xs"
                        : "text-[#0f172a] hover:bg-red-100/70"
                    }`}
                    title={box.lastError || `Outlook: ${box.address} (${box.isLinked ? "Connected" : "Token Required"})`}
                  >
                    <span className="truncate font-mono text-[11px]">{box.address}</span>
                    {box.isLinked ? (
                      <span className={`text-[9px] uppercase font-bold px-1 rounded ml-1 shrink-0 ${isCurrent ? "bg-white/20 text-white" : "bg-emerald-100 text-emerald-700"}`}>
                        Live
                      </span>
                    ) : (
                      <span className={`text-[9px] uppercase font-bold px-1 rounded ml-1 shrink-0 ${isCurrent ? "bg-amber-400/30 text-white" : "bg-amber-100 text-amber-700"}`}>
                        Auth
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}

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
                      ? "bg-[#fef2f2] text-[#dc2626] font-semibold"
                      : "text-[#201f1e] hover:bg-[#f3f2f1]"
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <Inbox className="w-4 h-4" />
                    <span>Inbox</span>
                  </div>
                  {unreadCount > 0 && (
                    <span className="bg-[#dc2626] text-white text-[10px] font-bold px-1.5 py-0.2 rounded-full">
                      {unreadCount}
                    </span>
                  )}
                </button>

                <button
                  onClick={() => onSelectFolder("sent")}
                  className={`w-full flex items-center gap-2.5 px-3 py-1.5 rounded text-xs transition-colors ${
                    currentFolder === "sent"
                      ? "bg-[#fef2f2] text-[#dc2626] font-semibold"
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
                      ? "bg-[#fef2f2] text-[#dc2626] font-semibold"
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
                      ? "bg-[#fef2f2] text-[#dc2626] font-semibold"
                      : "text-[#201f1e] hover:bg-[#f3f2f1]"
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <Inbox className="w-4 h-4" />
                    <span>Inbox</span>
                  </div>
                  {unreadCount > 0 && (
                    <span className="text-[#dc2626] text-[11px] font-bold">
                      {unreadCount}
                    </span>
                  )}
                </button>

                <button
                  onClick={() => onSelectFolder("junk")}
                  className={`w-full flex items-center gap-2.5 px-3 py-1.5 rounded text-xs transition-colors ${
                    currentFolder === "junk"
                      ? "bg-[#fef2f2] text-[#dc2626] font-semibold"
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
                      ? "bg-[#fef2f2] text-[#dc2626] font-semibold"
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
                      ? "bg-[#fef2f2] text-[#dc2626] font-semibold"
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
                      ? "bg-[#fef2f2] text-[#dc2626] font-semibold"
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
                      ? "bg-[#fef2f2] text-[#dc2626] font-semibold"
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
                      ? "bg-[#fef2f2] text-[#dc2626] font-semibold"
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
            <span className="font-semibold text-[#dc2626]">Active</span>
          </div>
          <div className="w-full bg-[#f3f2f1] h-1.5 rounded-full overflow-hidden">
            <div className="bg-[#dc2626] h-full w-[12%]" />
          </div>
          <div className="text-[10px] text-[#a19f9d] pt-1">
            InlookLive &bull; Enterprise Webmail
          </div>
        </div>
      </div>
  );
};
