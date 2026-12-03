/* ==============================================================
 * Created & Owned by: officialum1
 * Suite: umiskills
 * Project: InlookLive.com (Outlook-Style Webmail Platform)
 * ============================================================== */

"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import { TopHeader } from "@/components/outlook/TopHeader";
import { AppSidebar } from "@/components/outlook/AppSidebar";
import { MailListPane } from "@/components/outlook/MailListPane";
import { ReadingPane } from "@/components/outlook/ReadingPane";
import { ComposeModal } from "@/components/outlook/ComposeModal";
import { MailboxModal } from "@/components/inlook/MailboxModal";
import { ImapSmtpModal } from "@/components/inlook/ImapSmtpModal";
import { HotmailConnectModal } from "@/components/inlook/HotmailConnectModal";
import { LiveOtpToolModal } from "@/components/inlook/LiveOtpToolModal";
import { Email, Mailbox, EmailFolder, EmailCategory, User } from "@/lib/types";
import { Mail, KeyRound, Copy, Check, Download, X } from "lucide-react";

function playEmailChime() {
  try {
    const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContext) return;
    const ctx = new AudioContext();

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
    playTone(587.33, now, 0.15); // D5
    playTone(880.0, now + 0.1, 0.35); // A5
  } catch {
    // Audio context may require user interaction
  }
}

export default function InlookWebmailApp() {
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isAuthChecking, setIsAuthChecking] = useState<boolean>(true);
  const [broadcast, setBroadcast] = useState<{ active: boolean; message: string; type: string } | null>(null);
  const [currentMailbox, setCurrentMailbox] = useState<string>("official@inlooklive.com");
  const [mailboxes, setMailboxes] = useState<Mailbox[]>([]);
  const [currentFolder, setCurrentFolder] = useState<EmailFolder>("inbox");
  const [activeCategory, setActiveCategory] = useState<EmailCategory>("focused");
  const [emails, setEmails] = useState<Email[]>([]);
  const [selectedEmail, setSelectedEmail] = useState<Email | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterUnreadOnly, setFilterUnreadOnly] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [isComposeOpen, setIsComposeOpen] = useState(false);
  const [isMailboxModalOpen, setIsMailboxModalOpen] = useState(false);
  const [isImapModalOpen, setIsImapModalOpen] = useState(false);
  const [isHotmailModalOpen, setIsHotmailModalOpen] = useState(false);
  const [mobileTab, setMobileTab] = useState<"sidebar" | "list" | "reading">("list");
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [syncWarning, setSyncWarning] = useState<string | null>(null);
  const [savedCreds, setSavedCreds] = useState<{ email: string; password: string } | null>(null);
  const [isCredsModalOpen, setIsCredsModalOpen] = useState(false);
  const [isLiveOtpModalOpen, setIsLiveOtpModalOpen] = useState(false);
  const [copiedCredField, setCopiedCredField] = useState<string | null>(null);

  const prevEmailCountRef = useRef<number>(0);

  // Strictly enforce login requirement: redirect to /login if no active session
  useEffect(() => {
    try {
      const stored = localStorage.getItem("inlook_user");
      if (!stored) {
        router.push("/login");
        return;
      }
      const parsed = JSON.parse(stored);
      if (!parsed || !parsed.email) {
        router.push("/login");
        return;
      }
      setCurrentUser(parsed);
      setCurrentMailbox(parsed.email);
      setIsAuthChecking(false);

      const credsRaw = localStorage.getItem("inlook_saved_creds");
      if (credsRaw) {
        const credsParsed = JSON.parse(credsRaw);
        if (credsParsed?.email) {
          setSavedCreds({ email: credsParsed.email, password: credsParsed.password || "" });
          if (credsParsed.isNew) {
            setIsCredsModalOpen(true);
          }
        }
      } else {
        setSavedCreds({ email: parsed.email, password: "" });
      }
    } catch {
      router.push("/login");
      return;
    }

    fetch("/api/admin?type=broadcast")
      .then((r) => r.json())
      .then((data) => {
        if (data.success && data.broadcast) {
          setBroadcast(data.broadcast);
        }
      })
      .catch(() => {});
  }, [router]);

  const handleSignOut = () => {
    localStorage.removeItem("inlook_user");
    localStorage.removeItem("inlook_saved_creds");
    setCurrentUser(null);
    router.push("/login");
  };

  const handleCloseCredsModal = () => {
    setIsCredsModalOpen(false);
    if (savedCreds) {
      try {
        localStorage.setItem(
          "inlook_saved_creds",
          JSON.stringify({ email: savedCreds.email, password: savedCreds.password, isNew: false })
        );
      } catch {
        // ignore
      }
    }
  };

  const handleCopyCred = (val: string, field: string) => {
    navigator.clipboard.writeText(val);
    setCopiedCredField(field);
    setTimeout(() => setCopiedCredField(null), 2000);
  };

  const handleDownloadCreds = () => {
    if (!savedCreds) return;
    const content = `# Generated by: officialum1 | umiskills Suite\n# InlookLive Account Credentials\n\nEmail: ${savedCreds.email}\nPassword: ${savedCreds.password || "(hidden)"}\nCombo: ${savedCreds.email}:${savedCreds.password || ""}\n`;
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `inlooklive_${savedCreds.email.split("@")[0]}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const triggerToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const fetchMailboxes = useCallback(async (userEmailOverride?: string) => {
    try {
      const targetUser = userEmailOverride || currentUser?.email || "";
      const query = targetUser ? `?user=${encodeURIComponent(targetUser)}` : "";
      const res = await fetch(`/api/mailboxes${query}`);
      const data = await res.json();
      if (data.success && data.mailboxes) {
        setMailboxes(data.mailboxes);
      }
    } catch {
      // ignore
    }
  }, [currentUser?.email]);

  const fetchEmails = useCallback(
    async (showLoading: boolean = false) => {
      if (showLoading) setIsRefreshing(true);
      try {
        const params = new URLSearchParams({
          mailbox: currentMailbox,
          folder: currentFolder,
        });
        if (currentFolder === "inbox") {
          params.append("category", activeCategory);
        }

        const res = await fetch(`/api/emails?${params.toString()}`);
        const data = await res.json();
        setSyncWarning(data.syncWarning || null);
        if (data.success && data.emails) {
          const newEmails: Email[] = data.emails;

          if (
            prevEmailCountRef.current > 0 &&
            newEmails.length > prevEmailCountRef.current
          ) {
            if (soundEnabled) playEmailChime();
            const newest = newEmails[0];
            triggerToast(`New Email: ${newest.subject} (From: ${newest.fromName})`);
          }
          prevEmailCountRef.current = newEmails.length;

          setEmails(newEmails);

          if (newEmails.length === 0) {
            setSelectedEmail(null);
          } else if (selectedEmail) {
            const found = newEmails.find((e) => e.id === selectedEmail.id);
            setSelectedEmail(found || newEmails[0]);
          } else {
            setSelectedEmail(newEmails[0]);
          }
        }
      } catch {
        // ignore
      } finally {
        if (showLoading) {
          setTimeout(() => setIsRefreshing(false), 300);
        }
      }
    },
    [currentMailbox, currentFolder, activeCategory, soundEnabled, selectedEmail]
  );

  useEffect(() => {
    if (currentUser?.email) {
      fetchMailboxes(currentUser.email);
    }
  }, [currentUser?.email, fetchMailboxes]);

  useEffect(() => {
    fetchEmails(true);
  }, [currentMailbox, currentFolder, activeCategory]);

  useEffect(() => {
    const timer = setInterval(() => {
      fetchEmails(false);
    }, 2000);
    return () => clearInterval(timer);
  }, [fetchEmails]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "e") {
        e.preventDefault();
        const searchInput = document.querySelector('input[type="text"]') as HTMLInputElement;
        if (searchInput) searchInput.focus();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const filteredEmails = emails.filter((email) => {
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
    if (email.unread) {
      try {
        await fetch(`/api/emails/${email.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ unread: false }),
        });
        setEmails((prev) =>
          prev.map((e) => (e.id === email.id ? { ...e, unread: false } : e))
        );
      } catch {
        // ignore
      }
    }
  };

  const handleDeleteEmail = async (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    try {
      await fetch(`/api/emails/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ folder: "trash" }),
      });
      setEmails((prev) => prev.filter((item) => item.id !== id));
      if (selectedEmail?.id === id) {
        const remaining = emails.filter((item) => item.id !== id);
        setSelectedEmail(remaining.length > 0 ? remaining[0] : null);
      }
      triggerToast("Item moved to Deleted Items");
    } catch {
      // ignore
    }
  };

  const handleToggleRead = async (
    id: string,
    currentUnread: boolean,
    e?: React.MouseEvent
  ) => {
    if (e) e.stopPropagation();
    try {
      await fetch(`/api/emails/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ unread: !currentUnread }),
      });
      setEmails((prev) =>
        prev.map((item) =>
          item.id === id ? { ...item, unread: !currentUnread } : item
        )
      );
      if (selectedEmail?.id === id) {
        setSelectedEmail((prev) => (prev ? { ...prev, unread: !currentUnread } : null));
      }
    } catch {
      // ignore
    }
  };

  const handleToggleFlag = async (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    try {
      await fetch(`/api/emails/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ toggleFlag: true }),
      });
      setEmails((prev) =>
        prev.map((item) =>
          item.id === id ? { ...item, flagged: !item.flagged } : item
        )
      );
    } catch {
      // ignore
    }
  };

  const handleTogglePin = async (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    try {
      await fetch(`/api/emails/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ togglePin: true }),
      });
      setEmails((prev) =>
        prev.map((item) =>
          item.id === id ? { ...item, pinned: !item.pinned } : item
        )
      );
    } catch {
      // ignore
    }
  };

  const handleArchive = async (id: string) => {
    try {
      await fetch(`/api/emails/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ folder: "archive" }),
      });
      setEmails((prev) => prev.filter((item) => item.id !== id));
      triggerToast("Message archived");
    } catch {
      // ignore
    }
  };

  const handleJunk = async (id: string) => {
    try {
      await fetch(`/api/emails/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ folder: "junk" }),
      });
      setEmails((prev) => prev.filter((item) => item.id !== id));
      triggerToast("Reported as Junk");
    } catch {
      // ignore
    }
  };

  const handleGenerateNewMailbox = async () => {
    try {
      const res = await fetch("/api/mailboxes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ownerEmail: currentUser?.email }),
      });
      const data = await res.json();
      if (data.success && data.mailbox) {
        setMailboxes((prev) => [data.mailbox, ...prev]);
        setCurrentMailbox(data.mailbox.address);
        setIsMailboxModalOpen(false);
        triggerToast(`Switched to new inbox: ${data.mailbox.address}`);
      }
    } catch {
      // ignore
    }
  };

  const handleCreateCustomMailbox = async (address: string) => {
    try {
      const res = await fetch("/api/mailboxes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ address, ownerEmail: currentUser?.email }),
      });
      const data = await res.json();
      if (data.success && data.mailbox) {
        setMailboxes((prev) => [data.mailbox, ...prev]);
        setCurrentMailbox(data.mailbox.address);
        setIsMailboxModalOpen(false);
        triggerToast(`Active inbox: ${data.mailbox.address}`);
      }
    } catch {
      // ignore
    }
  };

  const handleSimulateIncoming = async () => {
    const testSenders = [
      {
        name: "Netflix Security",
        email: "info@mailer.netflix.com",
        subject: "Your Netflix sign-in code: ",
        code: Math.floor(100000 + Math.random() * 900000).toString(),
      },
      {
        name: "Uber Verification",
        email: "support@uber.com",
        subject: "Your Uber login code is ",
        code: Math.floor(1000 + Math.random() * 9000).toString(),
      },
      {
        name: "Telegram Login",
        email: "login@telegram.org",
        subject: "Login code for Telegram: ",
        code: Math.floor(10000 + Math.random() * 90000).toString(),
      },
    ];

    const pick = testSenders[Math.floor(Math.random() * testSenders.length)];

    try {
      await fetch("/api/emails", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mailbox: currentMailbox,
          fromName: pick.name,
          fromEmail: pick.email,
          subject: `${pick.subject}${pick.code}`,
          bodyText: `Your single-use verification code is ${pick.code}. It will expire in 10 minutes.`,
          bodyHtml: `
            <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; padding: 20px; background: #ffffff;">
              <h2 style="color: #dc2626; margin-bottom: 12px;">${pick.name}</h2>
              <p style="font-size: 15px; color: #201f1e;">Here is your verification code to access your account:</p>
              <div style="margin: 20px 0; padding: 16px; background-color: #f3f2f1; border-left: 4px solid #dc2626; font-family: monospace; font-size: 28px; font-weight: bold; color: #dc2626;">
                ${pick.code}
              </div>
              <p style="font-size: 13px; color: #605e5c;">Received via InlookLive.com platform.</p>
            </div>
          `,
          otpCode: pick.code,
        }),
      });
      fetchEmails(false);
    } catch {
      // ignore
    }
  };

  const handleSendEmail = async (draft: {
    to: string;
    subject: string;
    body: string;
  }) => {
    try {
      await fetch("/api/emails", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mailbox: currentMailbox,
          fromName: currentUser?.name || "InlookLive User",
          fromEmail: currentMailbox,
          toEmail: draft.to,
          subject: draft.subject,
          bodyText: draft.body,
          folder: "sent",
          unread: false,
        }),
      });
      triggerToast("Message sent successfully!");
    } catch {
      // ignore
    }
  };

  if (isAuthChecking || !currentUser) {
    return (
      <div className="h-screen w-screen flex flex-col items-center justify-center bg-[#ffffff] text-slate-700 select-none">
        <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-red-600 to-rose-600 text-white flex items-center justify-center shadow-lg shadow-red-500/20 animate-pulse mb-3">
          <Mail className="w-6 h-6" />
        </div>
        <div className="text-xs font-semibold text-slate-500">
          Verifying InlookLive session &amp; redirecting...
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen w-screen overflow-hidden bg-white select-none">
      {/* 1. Outlook Top Header Bar */}
      <TopHeader
        currentMailbox={currentMailbox}
        onSelectMailbox={setCurrentMailbox}
        onOpenMailboxModal={() => setIsMailboxModalOpen(true)}
        onOpenImapModal={() => setIsImapModalOpen(true)}
        onOpenHotmailModal={() => setIsHotmailModalOpen(true)}
        onRefresh={() => fetchEmails(true)}
        onSimulateIncoming={handleSimulateIncoming}
        isRefreshing={isRefreshing}
        soundEnabled={soundEnabled}
        onToggleSound={() => setSoundEnabled(!soundEnabled)}
        onSearchChange={setSearchQuery}
        searchQuery={searchQuery}
        currentUser={currentUser}
        onSignOut={handleSignOut}
        isCurrentLinked={mailboxes.find((m) => m.address.toLowerCase() === currentMailbox.toLowerCase())?.isLinked}
        onOpenCredentialsModal={() => setIsCredsModalOpen(true)}
        onOpenLiveOtpModal={() => setIsLiveOtpModalOpen(true)}
      />

      {syncWarning && (
        <div className="px-4 py-2 text-xs flex items-center justify-between border-b bg-amber-50 text-amber-900 border-amber-200 z-20">
          <div className="flex items-center gap-2">
            <span className="font-bold uppercase tracking-wider text-[10px] bg-amber-200/70 px-1.5 py-0.5 rounded">
              Outlook Sync Alert
            </span>
            <span>{syncWarning}</span>
          </div>
          <button
            onClick={() => setIsHotmailModalOpen(true)}
            className="px-2.5 py-1 bg-amber-600 hover:bg-amber-700 text-white rounded text-[11px] font-semibold cursor-pointer shrink-0"
          >
            Connect / Refresh Token
          </button>
        </div>
      )}

      {/* Global System Announcement Banner */}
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
            className="text-xs hover:opacity-75 p-0.5"
            title="Dismiss"
          >
            ✕
          </button>
        </div>
      )}

      {/* Mobile Navigation Header (Shown on phone screens < md) */}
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

      {/* 2. Main Outlook Workspace (Adaptive Mobile & 3-Column Desktop) */}
      <div className="flex flex-1 overflow-hidden relative">
        <div className={`${mobileTab === "sidebar" ? "w-full flex" : "hidden"} md:flex shrink-0`}>
          <AppSidebar
            currentFolder={currentFolder}
            onSelectFolder={(folder) => {
              setCurrentFolder(folder);
              setMobileTab("list");
            }}
            unreadCount={unreadCount}
            onCompose={() => setIsComposeOpen(true)}
            currentMailbox={currentMailbox}
            mailboxes={mailboxes}
            onSelectMailbox={(box) => {
              setCurrentMailbox(box);
              setMobileTab("list");
              triggerToast(`Switched to: ${box}`);
            }}
          />
        </div>

        <div className={`${mobileTab === "list" ? "w-full flex" : "hidden"} md:flex md:w-[360px] shrink-0`}>
          <MailListPane
            emails={filteredEmails}
            selectedEmailId={selectedEmail?.id || null}
            onSelectEmail={(email) => {
              handleSelectEmail(email);
              setMobileTab("reading");
            }}
            activeCategory={activeCategory}
            onCategoryChange={(cat) => setActiveCategory(cat)}
            onDeleteEmail={handleDeleteEmail}
            onToggleRead={handleToggleRead}
            onToggleFlag={handleToggleFlag}
            onTogglePin={handleTogglePin}
            filterUnreadOnly={filterUnreadOnly}
            onToggleFilterUnread={() => setFilterUnreadOnly(!filterUnreadOnly)}
          />
        </div>

        <div className={`${mobileTab === "reading" ? "w-full flex" : "hidden"} md:flex flex-1 overflow-hidden`}>
          <ReadingPane
            email={selectedEmail}
            onDelete={(id) => {
              handleDeleteEmail(id);
              setMobileTab("list");
            }}
            onArchive={(id) => {
              handleArchive(id);
              setMobileTab("list");
            }}
            onJunk={(id) => {
              handleJunk(id);
              setMobileTab("list");
            }}
            onMarkUnread={(id) => handleToggleRead(id, false)}
            onReply={() => {
              setIsComposeOpen(true);
            }}
          />
        </div>
      </div>

      {toastMessage && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 bg-[#201f1e] text-white px-4 py-2.5 rounded-lg shadow-xl text-xs flex items-center gap-2 z-50 animate-bounce">
          <span className="w-2 h-2 rounded-full bg-[#dc2626]" />
          <span>{toastMessage}</span>
        </div>
      )}

      <ComposeModal
        isOpen={isComposeOpen}
        onClose={() => setIsComposeOpen(false)}
        onSend={handleSendEmail}
        currentMailbox={currentMailbox}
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

      <HotmailConnectModal
        isOpen={isHotmailModalOpen}
        onClose={() => setIsHotmailModalOpen(false)}
        initialEmail={currentMailbox}
        onConnectSuccess={(syncedMail) => {
          setSyncWarning(null);
          setCurrentMailbox(syncedMail);
          fetchMailboxes(currentUser?.email);
          fetchEmails(true);
          triggerToast(`Connected Hotmail: ${syncedMail} - OTP Ready in 1s`);
        }}
      />

      <LiveOtpToolModal
        isOpen={isLiveOtpModalOpen}
        onClose={() => setIsLiveOtpModalOpen(false)}
        defaultMailbox={currentMailbox}
      />

      {/* Account Credentials Save Modal */}
      {isCredsModalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl shadow-2xl border border-red-100 w-full max-w-md overflow-hidden">
            <div className="bg-gradient-to-r from-red-600 to-rose-600 text-white px-5 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-white/20 flex items-center justify-center">
                  <KeyRound className="w-4 h-4 text-white" />
                </div>
                <div>
                  <h2 className="text-sm font-bold">Save Your Account Login</h2>
                  <p className="text-[11px] text-red-100">Copy or download your username &amp; password</p>
                </div>
              </div>
              <button
                onClick={handleCloseCredsModal}
                className="p-1 hover:bg-white/20 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4 text-white" />
              </button>
            </div>

            <div className="p-5 space-y-3 text-xs">
              <div>
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
                  Email / Username
                </label>
                <div className="flex items-center justify-between bg-red-50/60 border border-red-100 rounded-lg px-3 py-2 font-mono text-slate-900">
                  <span className="truncate">{savedCreds?.email || currentUser?.email}</span>
                  <button
                    onClick={() => handleCopyCred(savedCreds?.email || currentUser?.email || "", "email")}
                    className="ml-2 text-red-600 hover:text-red-700 cursor-pointer shrink-0"
                  >
                    {copiedCredField === "email" ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
                  Password
                </label>
                <div className="flex items-center justify-between bg-red-50/60 border border-red-100 rounded-lg px-3 py-2 font-mono text-slate-900">
                  <span className="truncate">
                    {savedCreds?.password ? savedCreds.password : "(Signed in earlier — password hidden)"}
                  </span>
                  {savedCreds?.password && (
                    <button
                      onClick={() => handleCopyCred(savedCreds.password, "password")}
                      className="ml-2 text-red-600 hover:text-red-700 cursor-pointer shrink-0"
                    >
                      {copiedCredField === "password" ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                    </button>
                  )}
                </div>
              </div>

              {savedCreds?.password && (
                <div>
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
                    Combo Format (email:password)
                  </label>
                  <div className="flex items-center justify-between bg-slate-900 text-emerald-400 rounded-lg px-3 py-2 font-mono text-[11px]">
                    <span className="truncate">{savedCreds.email}:{savedCreds.password}</span>
                    <button
                      onClick={() => handleCopyCred(`${savedCreds.email}:${savedCreds.password}`, "combo")}
                      className="ml-2 text-white hover:text-emerald-300 cursor-pointer shrink-0"
                    >
                      {copiedCredField === "combo" ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              )}

              <div className="pt-2 flex items-center gap-2">
                {savedCreds?.password && (
                  <button
                    onClick={() => handleCopyCred(`${savedCreds.email}:${savedCreds.password}`, "combo_btn")}
                    className="flex-1 py-2.5 bg-red-600 hover:bg-red-700 text-white font-semibold rounded-lg flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    {copiedCredField === "combo_btn" ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedCredField === "combo_btn" ? "Copied!" : "Copy email:password"}</span>
                  </button>
                )}
                <button
                  onClick={handleDownloadCreds}
                  className="px-3.5 py-2.5 bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 font-semibold rounded-lg flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Save .txt</span>
                </button>
                <button
                  onClick={handleCloseCredsModal}
                  className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold rounded-lg cursor-pointer"
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
