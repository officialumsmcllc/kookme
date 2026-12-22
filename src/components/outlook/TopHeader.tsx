/* ==============================================================
 * Created & Owned by: officialum1
 * Suite: umiskills
 * Project: InlookMail.com (Outlook-Style Webmail Platform)
 * ============================================================== */

"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Search,
  Copy,
  Check,
  RefreshCw,
  Bell,
  BellOff,
  Zap,
  SlidersHorizontal,
  Mail,
  LogOut,
  User,
  Server,
  KeyRound,
} from "lucide-react";

interface TopHeaderProps {
  currentMailbox: string;
  onSelectMailbox: (address: string) => void;
  onOpenMailboxModal: () => void;
  onOpenImapModal?: () => void;
  onOpenHotmailModal?: () => void;
  onOpenGoogleOAuthModal?: () => void;
  onOpenCredentialsModal?: () => void;
  onOpenLiveOtpModal?: () => void;
  onRefresh: () => void;
  onSimulateIncoming: () => void;
  isRefreshing: boolean;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onSearchChange: (query: string) => void;
  searchQuery: string;
  currentUser?: { name: string; email: string; role: string } | null;
  onSignOut?: () => void;
  isCurrentLinked?: boolean;
}

export const TopHeader: React.FC<TopHeaderProps> = ({
  currentMailbox,
  onOpenMailboxModal,
  onOpenImapModal,
  onOpenHotmailModal,
  onOpenGoogleOAuthModal,
  onRefresh,
  isRefreshing,
  soundEnabled,
  onToggleSound,
  onSearchChange,
  searchQuery,
  currentUser,
  onSignOut,
  isCurrentLinked,
  onOpenCredentialsModal,
  onOpenLiveOtpModal,
}) => {
  const [copied, setCopied] = useState(false);
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);

  const handleCopyEmail = () => {
    navigator.clipboard.writeText(currentMailbox);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <header className="h-[48px] bg-gradient-to-r from-red-600 via-red-700 to-rose-700 text-white flex items-center justify-between px-3 select-none z-30 shadow-md">
      {/* Left: App Brand & Custom Emblem */}
      <div className="flex items-center gap-3">
        {/* Brand */}
        <Link href="/" className="flex items-center gap-2 cursor-pointer">
          <div className="w-7 h-7 bg-white rounded-lg flex items-center justify-center text-red-600 font-bold text-xs shadow-md">
            <Mail className="w-4 h-4 text-red-600" />
          </div>
          <div className="flex flex-col">
            <div className="flex items-center gap-1.5 leading-none">
              <span className="font-bold text-base tracking-tight text-white">InlookLive</span>
              <span className="text-[10px] bg-white/20 px-1.5 py-0.5 rounded font-mono text-white font-medium">
                .com
              </span>
            </div>
            <span className="text-[9px] text-white/80 leading-none mt-0.5">
              Webmail Suite
            </span>
          </div>
        </Link>
      </div>

      {/* Middle: Outlook Search Bar & Mailbox Fast Bar */}
      <div className="flex items-center gap-3 flex-1 max-w-2xl mx-4">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            placeholder="Search mail, sender, or OTP (Ctrl + E)"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            className="w-full h-[32px] pl-9 pr-8 bg-white text-[#201f1e] text-xs rounded-sm placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-white/40 shadow-inner"
          />
          {searchQuery && (
            <button
              onClick={() => onSearchChange("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700 text-xs"
            >
              ✕
            </button>
          )}
        </div>

        {/* Current Active Mailbox Capsule */}
        <div className="flex items-center bg-white/15 text-white rounded-lg px-2.5 py-1 text-xs border border-white/20 shadow-xs backdrop-blur-xs">
          {(currentMailbox.toLowerCase().includes("@outlook.") || currentMailbox.toLowerCase().includes("@hotmail.")) && (
            isCurrentLinked ? (
              <span className="flex items-center gap-1 bg-emerald-500/25 border border-emerald-300/40 text-emerald-200 text-[10px] px-1.5 py-0.5 rounded mr-2 font-medium">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                Connected
              </span>
            ) : (
              <button
                onClick={onOpenHotmailModal}
                className="flex items-center gap-1 bg-amber-500/25 border border-amber-300/50 text-amber-100 text-[10px] px-1.5 py-0.5 rounded mr-2 font-medium hover:bg-amber-500/40 transition-colors cursor-pointer"
                title="Click to connect or refresh Microsoft OAuth token"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-amber-300" />
                Token Needed
              </button>
            )
          )}
          <span className="font-mono text-[11px] font-medium mr-2 max-w-[170px] truncate" title={currentMailbox}>
            {currentMailbox}
          </span>
          <button
            onClick={handleCopyEmail}
            className="p-1 hover:bg-white/20 rounded transition-all text-white flex items-center gap-1"
            title="Copy email address"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-green-300" />
                <span className="text-[10px] text-green-200">Copied</span>
              </>
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
          </button>
          <div className="w-[1px] h-3 bg-white/30 mx-1.5" />
          <button
            onClick={onOpenMailboxModal}
            className="hover:bg-white/20 p-1 rounded transition-colors"
            title="Switch or create private inboxes"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Right Tools & Actions */}
      <div className="flex items-center gap-1.5">
        {/* Live Auto-OTP Tool */}
        <button
          onClick={onOpenLiveOtpModal}
          className="flex items-center gap-1.5 px-3 py-1 bg-white text-red-700 hover:bg-red-50 font-bold text-xs rounded-lg transition-all shadow-xs cursor-pointer"
          title="Auto-fetch OTP from any mailbox or Outlook token"
        >
          <Zap className="w-3.5 h-3.5 text-red-600 fill-red-600" />
          <span className="hidden sm:inline text-[11px]">Auto OTP</span>
        </button>

        {/* Microsoft Hotmail & Outlook Fast Connector */}
        <button
          onClick={onOpenHotmailModal}
          className="flex items-center gap-1.5 px-3 py-1 bg-white/15 hover:bg-white/25 text-white font-semibold text-xs rounded-lg transition-all shadow-xs cursor-pointer border border-white/30"
          title="Connect your Microsoft account"
        >
          <Mail className="w-3.5 h-3.5 text-white" />
          <span className="hidden sm:inline text-[11px]">Connect Hotmail / Outlook</span>
        </button>

        {/* Manual Refresh */}
        <button
          onClick={onRefresh}
          className="p-2 hover:bg-[#b91c1c] rounded transition-colors text-white"
          title="Refresh Inbox"
        >
          <RefreshCw className={`w-4 h-4 ${isRefreshing ? "animate-spin text-white" : ""}`} />
        </button>

        {/* Sound Alert Toggle */}
        <button
          onClick={onToggleSound}
          className="p-2 hover:bg-[#b91c1c] rounded transition-colors text-white"
          title={soundEnabled ? "Notification sound enabled" : "Notification sound muted"}
        >
          {soundEnabled ? (
            <Bell className="w-4 h-4 text-white" />
          ) : (
            <BellOff className="w-4 h-4 text-white/60" />
          )}
        </button>

        {/* User Profile Avatar with Dropdown */}
        <div className="relative">
          <div
            onClick={() => setProfileDropdownOpen(!profileDropdownOpen)}
            className="ml-1 w-8 h-8 rounded-full bg-[#b91c1c] border-2 border-white/60 flex items-center justify-center text-xs font-bold cursor-pointer hover:border-white transition-all shadow-xs"
            title={currentUser?.name || "Inlook User"}
          >
            <span>{currentUser?.name ? currentUser.name.slice(0, 2).toUpperCase() : "UM"}</span>
          </div>

          {profileDropdownOpen && (
            <div className="absolute right-0 top-full mt-2 w-56 bg-white text-[#201f1e] rounded shadow-xl border border-[#edebe9] py-2 z-50 text-xs">
              <div className="px-4 py-2 border-b border-[#edebe9]">
                <div className="font-bold text-sm text-[#201f1e]">
                  {currentUser?.name || "Inlook User"}
                </div>
                <div className="text-[11px] text-[#605e5c] font-mono truncate">
                  {currentUser?.email || currentMailbox}
                </div>
              </div>

              <div className="py-1">
                <button
                  type="button"
                  onClick={() => {
                    setProfileDropdownOpen(false);
                    onOpenCredentialsModal?.();
                  }}
                  className="w-full text-left flex items-center gap-2 px-4 py-2 hover:bg-red-50 text-red-700 font-semibold cursor-pointer"
                >
                  <KeyRound className="w-4 h-4 text-red-600" />
                  <span>Account Credentials (Copy / Save)</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setProfileDropdownOpen(false);
                    onOpenImapModal?.();
                  }}
                  className="w-full text-left flex items-center gap-2 px-4 py-2 hover:bg-[#f3f2f1] text-[#201f1e] cursor-pointer"
                >
                  <Server className="w-4 h-4 text-red-600" />
                  <span>IMAP &amp; SMTP Settings</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setProfileDropdownOpen(false);
                    onOpenHotmailModal?.();
                  }}
                  className="w-full text-left flex items-center gap-2 px-4 py-2 hover:bg-[#f3f2f1] text-[#201f1e] cursor-pointer"
                >
                  <Mail className="w-4 h-4 text-red-600" />
                  <span>Connect Hotmail &amp; Outlook</span>
                </button>
                {onOpenGoogleOAuthModal && (
                  <button
                    type="button"
                    onClick={() => {
                      setProfileDropdownOpen(false);
                      onOpenGoogleOAuthModal();
                    }}
                    className="w-full text-left flex items-center gap-2 px-4 py-2 hover:bg-[#f3f2f1] text-[#201f1e] cursor-pointer"
                  >
                    <Mail className="w-4 h-4 text-red-600" />
                    <span>Connect Gmail</span>
                  </button>
                )}
                <Link
                  href="/login?switch=1"
                  className="flex items-center gap-2 px-4 py-2 hover:bg-[#f3f2f1] text-[#201f1e]"
                  onClick={() => setProfileDropdownOpen(false)}
                >
                  <User className="w-4 h-4 text-[#605e5c]" />
                  <span>Switch Account / Sign In</span>
                </Link>
                <Link
                  href="/signup?switch=1"
                  className="flex items-center gap-2 px-4 py-2 hover:bg-[#f3f2f1] text-[#201f1e]"
                  onClick={() => setProfileDropdownOpen(false)}
                >
                  <span>Create new Inlook account</span>
                </Link>
              </div>

              {onSignOut && (
                <div className="pt-1 border-t border-[#edebe9]">
                  <button
                    onClick={() => {
                      setProfileDropdownOpen(false);
                      onSignOut();
                    }}
                    className="w-full text-left flex items-center gap-2 px-4 py-2 hover:bg-red-50 text-red-600 font-medium"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Sign out</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
