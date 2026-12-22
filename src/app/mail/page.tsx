/* ==============================================================
 * Created & Owned by: officialum1
 * Suite: umiskills
 * Project: InlookLive.com (Webmail Client - Hardened)
 * ============================================================== */

"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import { TopHeader } from "@/components/outlook/TopHeader";
import { AppSidebar } from "@/components/outlook/AppSidebar";
import { MailListPane } from "@/components/outlook/MailListPane";
import { ReadingPane, ReplyMode } from "@/components/outlook/ReadingPane";
import { ComposeModal } from "@/components/outlook/ComposeModal";
import { MailboxModal } from "@/components/inlook/MailboxModal";
import { ImapSmtpModal } from "@/components/inlook/ImapSmtpModal";
import { HotmailConnectModal } from "@/components/inlook/HotmailConnectModal";
import { GoogleOAuthModal } from "@/components/inlook/GoogleOAuthModal";
import { LiveOtpToolModal } from "@/components/inlook/LiveOtpToolModal";
import { Email, Mailbox, EmailFolder, EmailCategory, User } from "@/lib/types";
import { Mail } from "lucide-react";

function playEmailChime() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const playTone = (freq: number, start: number, duration: number) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.12, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + duration);
    };
    const now = ctx.currentTime;
    playTone(587.33, now, 0.15);
    playTone(880.0, now + 0.1, 0.35);
  } catch {
    // Audio context may require user interaction
  }
}

export default function InlookWebmailApp() {
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isAuthChecking, setIsAuthChecking] = useState<boolean>(true);
  const [broadcast, setBroadcast] = useState<{ active: boolean; message: string; type: string } | null>(null);
  const [currentMailbox, setCurrentMailbox] = useState<string>("");
  const [mailboxes, setMailboxes] = useState<Mailbox[]>([]);
  const [currentFolder, setCurrentFolder] = useState<EmailFolder>("inbox");
  const [activeCategory, setActiveCategory] = useState<EmailCategory>("focused");
  const [emails, setEmails] = useState<Email[]>([]);
  const [totalEmails, setTotalEmails] = useState(0);
  const [pageOffset, setPageOffset] = useState(0);
  const PAGE_SIZE = 50;
  const [selectedEmail, setSelectedEmail] = useState<Email | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterUnreadOnly, setFilterUnreadOnly] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [isComposeOpen, setIsComposeOpen] = useState(false);
  const [composeInitialTo, setComposeInitialTo] = useState("");
  const [composeInitialSubject, setComposeInitialSubject] = useState("");
  const [composeInitialBody, setComposeInitialBody] = useState("");
  const [isMailboxModalOpen, setIsMailboxModalOpen] = useState(false);
  const [isImapModalOpen, setIsImapModalOpen] = useState(false);
  const [isHotmailModalOpen, setIsHotmailModalOpen] = useState(false);
  const [isGoogleOpen, setIsGoogleOpen] = useState(false);
  const [mobileTab, setMobileTab] = useState<"sidebar" | "list" | "reading">("list");
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isLiveOtpModalOpen, setIsLiveOtpModalOpen] = useState(false);

  const seenEmailIdsRef = useRef<Set<string>>(new Set());
  const abortRef = useRef<AbortController | null>(null);
  const initialLoadDoneRef = useRef<boolean>(false);

  const triggerToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  }, []);

  // Verify authoritative server session before fetching any mailbox data
  useEffect(() => {
    let active = true;
    fetch("/api/auth", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active) return;
        if (!data?.authenticated || !data.user?.email) {
          localStorage.removeItem("inlook_user");
          localStorage.removeItem("inlook_saved_creds");
          router.replace("/login");
          return;
        }
        setCurrentUser(data.user);
        setCurrentMailbox(data.user.email);
        localStorage.setItem("inlook_user", JSON.stringify(data.user));
        setIsAuthChecking(false);
      })
      .catch(() => {
        if (active) router.replace("/login");
      });

    fetch("/api/admin?type=broadcast")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (active && data?.success && data.broadcast) {
          setBroadcast(data.broadcast);
        }
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [router]);

  const handleSignOut = async () => {
    try {
      await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "logout" }),
      });
    } catch {
      // ignore
    }
    localStorage.removeItem("inlook_user");
    localStorage.removeItem("inlook_saved_creds");
    sessionStorage.removeItem("inlook_admin_auth");
    sessionStorage.removeItem("inlook_admin_token");
    setCurrentUser(null);
    router.push("/login?switch=1");
  };

  const fetchMailboxes = useCallback(async () => {
    if (!currentUser?.email) return;
    try {
      const res = await fetch("/api/mailboxes", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      if (data.success && Array.isArray(data.mailboxes)) {
        setMailboxes(data.mailboxes);
      }
    } catch {
      // ignore transient network errors
    }
  }, [currentUser?.email]);

  const fetchEmails = useCallback(
    async (showLoading: boolean = false) => {
      if (!currentUser?.email || !currentMailbox) return;
      if (abortRef.current) abortRef.current.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      if (showLoading) setIsRefreshing(true);
      try {
        const params = new URLSearchParams({
          mailbox: currentMailbox,
          folder: currentFolder,
          includeBody: "false",
          limit: String(PAGE_SIZE),
          offset: String(pageOffset),
        });
        if (currentFolder === "inbox") {
          params.append("category", activeCategory);
        }

        const res = await fetch(`/api/emails?${params.toString()}`, {
          signal: controller.signal,
          cache: "no-store",
        });
        if (res.status === 401) {
          router.replace("/login");
          return;
        }
        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          if (showLoading) triggerToast(err.error || "Failed to load messages.");
          return;
        }
        const data = await res.json();
        if (controller.signal.aborted) return;

        if (data.success && Array.isArray(data.emails)) {
          const incoming: Email[] = data.emails;
          if (initialLoadDoneRef.current) {
            const newItem = incoming.find((e) => !seenEmailIdsRef.current.has(e.id));
            if (newItem && currentFolder === "inbox") {
              if (soundEnabled) playEmailChime();
              triggerToast(`New Email: ${newItem.subject} (From: ${newItem.fromName})`);
            }
          }
          for (const item of incoming) {
            seenEmailIdsRef.current.add(item.id);
          }
          initialLoadDoneRef.current = true;
          const nextTotal = typeof data.total === "number" ? data.total : incoming.length;
          const maxValidOffset =
            nextTotal > 0 ? Math.floor((nextTotal - 1) / PAGE_SIZE) * PAGE_SIZE : 0;
          setTotalEmails(nextTotal);
          if (pageOffset > maxValidOffset) {
            setPageOffset(maxValidOffset);
            return;
          }
          setEmails(incoming);

          if (incoming.length === 0) {
            setSelectedEmail(null);
          }
        }
      } catch (err) {
        if ((err as Error)?.name === "AbortError") return;
      } finally {
        if (showLoading && !controller.signal.aborted) {
          setTimeout(() => setIsRefreshing(false), 200);
        }
      }
    },
    [currentUser?.email, currentMailbox, currentFolder, activeCategory, pageOffset, soundEnabled, router, triggerToast]
  );

  useEffect(() => {
    if (currentUser?.email) {
      const id = setTimeout(() => {
        void fetchMailboxes();
      }, 0);
      return () => clearTimeout(id);
    }
  }, [currentUser?.email, fetchMailboxes]);

  // Fetch when mailbox, folder, category, or page changes
  useEffect(() => {
    if (!currentUser?.email || !currentMailbox) return;
    seenEmailIdsRef.current = new Set();
    initialLoadDoneRef.current = false;
    const id = setTimeout(() => {
      void fetchEmails(true);
    }, 0);
    return () => {
      clearTimeout(id);
      if (abortRef.current) abortRef.current.abort();
    };
  }, [currentUser?.email, currentMailbox, currentFolder, activeCategory, pageOffset, fetchEmails]);

  useEffect(() => {
    if (!currentUser?.email || !currentMailbox) return;
    const timer = setInterval(() => {
      void fetchEmails(false);
    }, 5000);
    return () => clearInterval(timer);
  }, [currentUser?.email, currentMailbox, fetchEmails]);

  const filteredEmails = emails.filter((email) => {
    if (filterUnreadOnly && !email.unread) return false;
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      email.subject.toLowerCase().includes(q) ||
      email.fromName.toLowerCase().includes(q) ||
      email.fromEmail.toLowerCase().includes(q) ||
      (email.otpCode && email.otpCode.toLowerCase().includes(q)) ||
      email.preview.toLowerCase().includes(q)
    );
  });

  const unreadCount = emails.filter((e) => e.unread).length;

  const handleSelectEmail = async (email: Email) => {
    setSelectedEmail(email);
    try {
      const detailRes = await fetch(`/api/emails/${encodeURIComponent(email.id)}`, {
        cache: "no-store",
      });
      if (detailRes.ok) {
        const detail = await detailRes.json();
        if (detail.success && detail.email) {
          setSelectedEmail(detail.email);
        }
      } else {
        triggerToast("Could not load full message body.");
      }

      if (email.unread) {
        const patchRes = await fetch(`/api/emails/${encodeURIComponent(email.id)}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ unread: false }),
        });
        if (patchRes.ok) {
          setEmails((prev) =>
            prev.map((e) => (e.id === email.id ? { ...e, unread: false } : e))
          );
          setSelectedEmail((prev) => (prev && prev.id === email.id ? { ...prev, unread: false } : prev));
        } else {
          triggerToast("Failed to mark message as read.");
        }
      }
    } catch {
      triggerToast("Network error while opening message.");
    }
  };

  const handleDeleteEmail = async (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const snapshot = emails;
    setEmails((prev) => prev.filter((item) => item.id !== id));
    try {
      const res = await fetch(`/api/emails/${encodeURIComponent(id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ folder: "trash" }),
      });
      if (!res.ok) {
        setEmails(snapshot);
        triggerToast("Failed to move message to Trash.");
        return;
      }
      if (selectedEmail?.id === id) setSelectedEmail(null);
      const nextTotal = Math.max(0, totalEmails - 1);
      setTotalEmails(nextTotal);
      const maxOffset = nextTotal > 0 ? Math.floor((nextTotal - 1) / PAGE_SIZE) * PAGE_SIZE : 0;
      if (pageOffset > maxOffset) {
        setPageOffset(maxOffset);
      }
      triggerToast("Item moved to Deleted Items.");
    } catch {
      setEmails(snapshot);
      triggerToast("Network error moving message to Trash.");
    }
  };

  const handleToggleRead = async (
    id: string,
    currentUnread: boolean,
    e?: React.MouseEvent
  ) => {
    if (e) e.stopPropagation();
    try {
      const res = await fetch(`/api/emails/${encodeURIComponent(id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ unread: !currentUnread }),
      });
      if (!res.ok) {
        triggerToast("Failed to update read status.");
        return;
      }
      setEmails((prev) =>
        prev.map((item) => (item.id === id ? { ...item, unread: !currentUnread } : item))
      );
      if (selectedEmail?.id === id) {
        setSelectedEmail((prev) => (prev ? { ...prev, unread: !currentUnread } : null));
      }
    } catch {
      triggerToast("Network error updating read status.");
    }
  };

  const handleToggleFlag = async (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    try {
      const res = await fetch(`/api/emails/${encodeURIComponent(id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ toggleFlag: true }),
      });
      if (!res.ok) {
        triggerToast("Failed to update flag status.");
        return;
      }
      const data = await res.json();
      setEmails((prev) =>
        prev.map((item) =>
          item.id === id ? { ...item, flagged: data.email?.flagged ?? !item.flagged } : item
        )
      );
    } catch {
      triggerToast("Network error updating flag.");
    }
  };

  const handleTogglePin = async (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    try {
      const res = await fetch(`/api/emails/${encodeURIComponent(id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ togglePin: true }),
      });
      if (!res.ok) {
        triggerToast("Failed to update pin status.");
        return;
      }
      const data = await res.json();
      setEmails((prev) =>
        prev.map((item) =>
          item.id === id ? { ...item, pinned: data.email?.pinned ?? !item.pinned } : item
        )
      );
    } catch {
      triggerToast("Network error updating pin.");
    }
  };

  const handleArchive = async (id: string) => {
    const snapshot = emails;
    setEmails((prev) => prev.filter((item) => item.id !== id));
    try {
      const res = await fetch(`/api/emails/${encodeURIComponent(id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ folder: "archive" }),
      });
      if (!res.ok) {
        setEmails(snapshot);
        triggerToast("Failed to archive message.");
        return;
      }
      if (selectedEmail?.id === id) setSelectedEmail(null);
      const nextTotal = Math.max(0, totalEmails - 1);
      setTotalEmails(nextTotal);
      const maxOffset = nextTotal > 0 ? Math.floor((nextTotal - 1) / PAGE_SIZE) * PAGE_SIZE : 0;
      if (pageOffset > maxOffset) {
        setPageOffset(maxOffset);
      }
      triggerToast("Message archived.");
    } catch {
      setEmails(snapshot);
      triggerToast("Network error archiving message.");
    }
  };

  const handleJunk = async (id: string) => {
    const snapshot = emails;
    setEmails((prev) => prev.filter((item) => item.id !== id));
    try {
      const res = await fetch(`/api/emails/${encodeURIComponent(id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ folder: "junk" }),
      });
      if (!res.ok) {
        setEmails(snapshot);
        triggerToast("Failed to report junk.");
        return;
      }
      if (selectedEmail?.id === id) setSelectedEmail(null);
      const nextTotal = Math.max(0, totalEmails - 1);
      setTotalEmails(nextTotal);
      const maxOffset = nextTotal > 0 ? Math.floor((nextTotal - 1) / PAGE_SIZE) * PAGE_SIZE : 0;
      if (pageOffset > maxOffset) {
        setPageOffset(maxOffset);
      }
      triggerToast("Reported as Junk.");
    } catch {
      setEmails(snapshot);
      triggerToast("Network error reporting junk.");
    }
  };

  const handleGenerateNewMailbox = async () => {
    try {
      const res = await fetch("/api/mailboxes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success || !data.mailbox) {
        triggerToast(data.error || "Failed to create mailbox.");
        return;
      }
      setMailboxes((prev) => [data.mailbox, ...prev]);
      setCurrentMailbox(data.mailbox.address);
      setIsMailboxModalOpen(false);
      triggerToast(`Switched to new inbox: ${data.mailbox.address}`);
    } catch {
      triggerToast("Network error creating mailbox.");
    }
  };

  const handleCreateCustomMailbox = async (address: string) => {
    try {
      const res = await fetch("/api/mailboxes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ address }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success || !data.mailbox) {
        triggerToast(data.error || "Failed to create custom mailbox.");
        return;
      }
      setMailboxes((prev) => [data.mailbox, ...prev]);
      setCurrentMailbox(data.mailbox.address);
      setIsMailboxModalOpen(false);
      triggerToast(`Active inbox: ${data.mailbox.address}`);
    } catch {
      triggerToast("Network error creating custom mailbox.");
    }
  };

  const handleReplyAction = (email: Email, mode: ReplyMode) => {
    const quoted = `\n\n--- On ${email.date}, ${email.fromName} <${email.fromEmail}> wrote: ---\n${email.bodyText || ""}`;
    if (mode === "forward") {
      setComposeInitialTo("");
      setComposeInitialSubject(email.subject.startsWith("Fwd:") ? email.subject : `Fwd: ${email.subject}`);
      setComposeInitialBody(quoted);
    } else if (mode === "reply_all") {
      setComposeInitialTo(email.fromEmail);
      setComposeInitialSubject(email.subject.startsWith("Re:") ? email.subject : `Re: ${email.subject}`);
      setComposeInitialBody(quoted);
    } else {
      setComposeInitialTo(email.fromEmail);
      setComposeInitialSubject(email.subject.startsWith("Re:") ? email.subject : `Re: ${email.subject}`);
      setComposeInitialBody(quoted);
    }
    setIsComposeOpen(true);
  };

  const handleSendEmail = async (draft: {
    to: string;
    subject: string;
    body: string;
  }): Promise<boolean> => {
    try {
      const res = await fetch("/api/emails", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mailbox: currentMailbox,
          toEmail: draft.to,
          subject: draft.subject,
          bodyText: draft.body,
          folder: "sent",
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        triggerToast(data.error || "Outbound email delivery is not configured. Draft preserved.");
        return false;
      }
      triggerToast("Message sent.");
      return true;
    } catch {
      triggerToast("Network error sending email. Draft preserved.");
      return false;
    }
  };

  if (isAuthChecking || !currentUser) {
    return (
      <div className="h-screen w-screen flex flex-col items-center justify-center bg-[#ffffff] text-slate-700 select-none">
        <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-red-600 to-rose-600 text-white flex items-center justify-center shadow-lg shadow-red-500/20 animate-pulse mb-3">
          <Mail className="w-6 h-6" />
        </div>
        <div className="text-xs font-semibold text-slate-500">
          Verifying InlookLive session...
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen w-screen overflow-hidden bg-white select-none">
      <TopHeader
        currentMailbox={currentMailbox}
        onSelectMailbox={setCurrentMailbox}
        onOpenMailboxModal={() => setIsMailboxModalOpen(true)}
        onOpenImapModal={() => setIsImapModalOpen(true)}
        onOpenHotmailModal={() => setIsHotmailModalOpen(true)}
        onOpenGoogleOAuthModal={() => setIsGoogleOpen(true)}
        onRefresh={() => void fetchEmails(true)}
        onSimulateIncoming={() => triggerToast("Simulated email injection is disabled.")}
        isRefreshing={isRefreshing}
        soundEnabled={soundEnabled}
        onToggleSound={() => setSoundEnabled(!soundEnabled)}
        onSearchChange={setSearchQuery}
        searchQuery={searchQuery}
        currentUser={currentUser}
        onSignOut={handleSignOut}
        isCurrentLinked={false}
        onOpenCredentialsModal={() => triggerToast("Plaintext password storage in browser has been disabled for security.")}
        onOpenLiveOtpModal={() => setIsLiveOtpModalOpen(true)}
      />

      {broadcast && broadcast.active && broadcast.message && (
        <div
          className={`px-4 py-2 text-xs flex items-center justify-between border-b z-20 shadow-xs transition-all ${
            broadcast.type === "warning"
              ? "bg-amber-50 text-amber-900 border-amber-200"
              : broadcast.type === "success"
              ? "bg-emerald-50 text-emerald-900 border-emerald-200"
              : "bg-red-50 text-red-900 border-red-200"
          }`}
        >
          <div className="flex items-center gap-2">
            <span className="font-bold uppercase tracking-wider text-[10px] bg-white/70 px-1.5 py-0.5 rounded border border-current">
              Announcement
            </span>
            <span className="font-medium">{broadcast.message}</span>
          </div>
          <button
            onClick={() => setBroadcast({ ...broadcast, active: false })}
            className="text-xs hover:opacity-75 p-0.5 cursor-pointer"
            title="Dismiss"
          >
            ✕
          </button>
        </div>
      )}

      <div className="flex md:hidden items-center justify-between px-3 py-2 bg-slate-100 border-b border-slate-200 text-xs shrink-0 select-none">
        <button
          onClick={() => setMobileTab("sidebar")}
          className={`px-3 py-1 rounded font-semibold transition-colors cursor-pointer ${
            mobileTab === "sidebar" ? "bg-red-600 text-white shadow-xs" : "bg-white text-slate-700"
          }`}
        >
          Folders
        </button>
        <button
          onClick={() => setMobileTab("list")}
          className={`px-3 py-1 rounded font-semibold transition-colors cursor-pointer ${
            mobileTab === "list" ? "bg-red-600 text-white shadow-xs" : "bg-white text-slate-700"
          }`}
        >
          Inbox ({filteredEmails.length})
        </button>
        <button
          onClick={() => setMobileTab("reading")}
          className={`px-3 py-1 rounded font-semibold transition-colors cursor-pointer ${
            mobileTab === "reading" ? "bg-red-600 text-white shadow-xs" : "bg-white text-slate-700"
          }`}
        >
          Message
        </button>
      </div>

      <div className="flex flex-1 overflow-hidden relative">
        <div className={`${mobileTab === "sidebar" ? "w-full flex" : "hidden"} md:flex shrink-0`}>
          <AppSidebar
            currentFolder={currentFolder}
            onSelectFolder={(folder) => {
              setSelectedEmail(null);
              setPageOffset(0);
              setCurrentFolder(folder);
              setMobileTab("list");
            }}
            unreadCount={unreadCount}
            onCompose={() => {
              setComposeInitialTo("");
              setComposeInitialSubject("");
              setComposeInitialBody("");
              setIsComposeOpen(true);
            }}
            currentMailbox={currentMailbox}
            mailboxes={mailboxes}
            onSelectMailbox={(box) => {
              setSelectedEmail(null);
              setPageOffset(0);
              setCurrentMailbox(box);
              setMobileTab("list");
              triggerToast(`Switched to: ${box}`);
            }}
          />
        </div>

        <div className={`${mobileTab === "list" ? "w-full flex" : "hidden"} md:flex md:w-[360px] flex-col shrink-0`}>
          <MailListPane
            emails={filteredEmails}
            selectedEmailId={selectedEmail?.id || null}
            onSelectEmail={(email) => {
              void handleSelectEmail(email);
              setMobileTab("reading");
            }}
            activeCategory={activeCategory}
            onCategoryChange={(cat) => {
              setSelectedEmail(null);
              setPageOffset(0);
              setActiveCategory(cat);
            }}
            onDeleteEmail={handleDeleteEmail}
            onToggleRead={handleToggleRead}
            onToggleFlag={handleToggleFlag}
            onTogglePin={handleTogglePin}
            filterUnreadOnly={filterUnreadOnly}
            onToggleFilterUnread={() => setFilterUnreadOnly(!filterUnreadOnly)}
          />
          {totalEmails > PAGE_SIZE && (
            <div className="h-[38px] px-3 bg-slate-50 border-t border-r border-[#edebe9] flex items-center justify-between text-[11px] text-slate-600 shrink-0">
              <span>
                {pageOffset + 1}&ndash;{Math.min(pageOffset + emails.length, totalEmails)} of {totalEmails}
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={pageOffset === 0}
                  onClick={() => setPageOffset((p) => Math.max(0, p - PAGE_SIZE))}
                  className="px-2 py-0.5 border border-slate-300 rounded bg-white disabled:opacity-40 cursor-pointer"
                >
                  Prev
                </button>
                <button
                  type="button"
                  disabled={pageOffset + PAGE_SIZE >= totalEmails}
                  onClick={() => setPageOffset((p) => p + PAGE_SIZE)}
                  className="px-2 py-0.5 border border-slate-300 rounded bg-white disabled:opacity-40 cursor-pointer"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>

        <div className={`${mobileTab === "reading" ? "w-full flex" : "hidden"} md:flex flex-1 overflow-hidden`}>
          <ReadingPane
            email={selectedEmail}
            onDelete={(id) => {
              void handleDeleteEmail(id);
              setMobileTab("list");
            }}
            onArchive={(id) => {
              void handleArchive(id);
              setMobileTab("list");
            }}
            onJunk={(id) => {
              void handleJunk(id);
              setMobileTab("list");
            }}
            onMarkUnread={(id) => void handleToggleRead(id, false)}
            onReply={handleReplyAction}
          />
        </div>
      </div>

      {toastMessage && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 bg-[#201f1e] text-white px-4 py-2.5 rounded-lg shadow-xl text-xs flex items-center gap-2 z-50">
          <span className="w-2 h-2 rounded-full bg-[#dc2626]" />
          <span>{toastMessage}</span>
        </div>
      )}

      <ComposeModal
        isOpen={isComposeOpen}
        onClose={() => setIsComposeOpen(false)}
        onSend={handleSendEmail}
        currentMailbox={currentMailbox}
        initialTo={composeInitialTo}
        initialSubject={composeInitialSubject}
        initialBody={composeInitialBody}
      />

      <MailboxModal
        isOpen={isMailboxModalOpen}
        onClose={() => setIsMailboxModalOpen(false)}
        mailboxes={mailboxes}
        currentMailbox={currentMailbox}
        onSelectMailbox={setCurrentMailbox}
        onGenerateNew={handleGenerateNewMailbox}
        onCreateCustom={handleCreateCustomMailbox}
      />

      <ImapSmtpModal
        isOpen={isImapModalOpen}
        onClose={() => setIsImapModalOpen(false)}
        userEmail={currentMailbox}
      />

      <GoogleOAuthModal isOpen={isGoogleOpen} onClose={() => setIsGoogleOpen(false)} />
      <HotmailConnectModal
        isOpen={isHotmailModalOpen}
        onClose={() => setIsHotmailModalOpen(false)}
        initialEmail={currentMailbox}
        onConnectSuccess={(syncedMail) => {
          setCurrentMailbox(syncedMail);
          void fetchMailboxes();
          void fetchEmails(true);
        }}
      />

      <LiveOtpToolModal
        isOpen={isLiveOtpModalOpen}
        onClose={() => setIsLiveOtpModalOpen(false)}
        defaultMailbox={currentMailbox}
      />
    </div>
  );
}
