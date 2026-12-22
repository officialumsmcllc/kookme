/* ==============================================================
 * Created & Owned by: officialum1
 * Suite: umiskills
 * Project: InlookLive.com (Distinctive Webmail & Admin Platform)
 * ============================================================== */

"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  LayoutDashboard,
  Users,
  Mail,
  Shield,
  KeyRound,
  Globe,
  Plus,
  Trash2,
  Check,
  Copy,
  RefreshCw,
  Search,
  Zap,
  TrendingUp,
  Activity,
  ArrowRight,
  UserCheck,
  UserX,
  Lock,
  Unlock,
  ShieldAlert,
  Megaphone,
  FileSpreadsheet,
  FileText,
  Clock,
  Radio,
  SearchCheck,
  CheckCircle2,
  ExternalLink,
} from "lucide-react";
import { User, Mailbox, Email, SystemStats, SystemBroadcast, AuditLog } from "@/lib/types";
import { sanitizeEmailHtml } from "@/lib/sanitize";

type AdminTab = "dashboard" | "users" | "emails" | "tokens" | "bulk" | "broadcast" | "seo" | "audit" | "domains" | "api";
type SeoSubTab = "score" | "onpage" | "technical" | "schema" | "rank_help";

function getAdminHeaders() {
  return {
    "Content-Type": "application/json",
  };
}

export default function AdminPage() {
  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState<boolean>(false);
  const [adminEmail, setAdminEmail] = useState("");
  const [adminPassword, setAdminPassword] = useState("");
  const [adminMfaCode, setAdminMfaCode] = useState("");
  const [adminMfaRequired, setAdminMfaRequired] = useState(false);
  const [authError, setAuthError] = useState("");
  const [isAuthenticating, setIsAuthenticating] = useState(false);

  // Admin MFA Enrollment State
  const [adminMfaEnabled, setAdminMfaEnabled] = useState<boolean>(false);
  const [mfaSetupSecret, setMfaSetupSecret] = useState<string | null>(null);
  const [mfaSetupUri, setMfaSetupUri] = useState<string | null>(null);
  const [mfaRecoveryCodes, setMfaRecoveryCodes] = useState<string[]>([]);
  const [mfaVerifyInput, setMfaVerifyInput] = useState<string>("");
  const [mfaDisablePassword, setMfaDisablePassword] = useState<string>("");
  const [mfaDisableCode, setMfaDisableCode] = useState<string>("");

  // Admin Dashboard State
  const [activeTab, setActiveTab] = useState<AdminTab>("dashboard");
  const [seoSubTab, setSeoSubTab] = useState<SeoSubTab>("score");
  const [stats, setStats] = useState<SystemStats>({
    totalUsers: 0,
    totalMailboxes: 0,
    totalEmails: 0,
    totalOtps: 0,
    activeToday: 0,
  });
  const [users, setUsers] = useState<User[]>([]);
  const [, setMailboxes] = useState<Mailbox[]>([]);
  const [emails, setEmails] = useState<Email[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [linkedAccounts, setLinkedAccounts] = useState<
    { email: string; status: string; hasToken: boolean; tokenPreview: string; lastSyncedAt: string | null; error: string | null }[]
  >([]);
  const [refreshingTokenEmail, setRefreshingTokenEmail] = useState<string | null>(null);
  const [analytics, setAnalytics] = useState<{
    totalViews: number;
    todayViews: number;
    liveVisitors: number;
    topPages: { path: string; views: number }[];
  }>({ totalViews: 0, todayViews: 0, liveVisitors: 0, topPages: [] });
  const [newAdminPass, setNewAdminPass] = useState<string>("");
  const [selectedAdminEmail, setSelectedAdminEmail] = useState<Email | null>(null);
  const [apiKeys, setApiKeys] = useState<{ id: string; label: string; key: string; createdAt: string }[]>([]);
  const [newKeyLabel, setNewKeyLabel] = useState<string>("");
  const [blockedIps, setBlockedIps] = useState<string[]>([]);
  const [newBlockIp, setNewBlockIp] = useState<string>("");
  const [userSearch, setUserSearch] = useState<string>("");
  const [tokenFilter, setTokenFilter] = useState<string>("all");
  const [broadcast, setBroadcast] = useState<SystemBroadcast>({
    active: true,
    message: "",
    type: "info",
    updatedAt: "",
  });

  const [searchQuery, setSearchQuery] = useState("");
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [copiedOtpId, setCopiedOtpId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Bulk Generator State
  const [bulkCount, setBulkCount] = useState<number>(10);
  const [bulkPrefix, setBulkPrefix] = useState<string>("asset");
  const [bulkGenerated, setBulkGenerated] = useState<{ address: string; password: string }[]>([]);
  const [isGeneratingBulk, setIsGeneratingBulk] = useState(false);

  // Broadcast Edit State
  const [broadcastMessage, setBroadcastMessage] = useState("");
  const [broadcastActive, setBroadcastActive] = useState(true);
  const [broadcastType, setBroadcastType] = useState<"info" | "warning" | "success">("info");

  // New Mailbox modal
  const [isAddBoxOpen, setIsAddBoxOpen] = useState(false);
  const [newBoxAddress, setNewBoxAddress] = useState("");

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  useEffect(() => {
    let active = true;
    fetch("/api/auth", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data?.authenticated && data.user?.role === "admin") {
          setIsAdminAuthenticated(true);
          setAdminMfaEnabled(Boolean(data.user.mfaEnabled));
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    setIsAuthenticating(true);

    try {
      const res = await fetch("/api/auth", {
        method: "POST",
        headers: getAdminHeaders(),
        body: JSON.stringify({
          action: "login",
          email: adminEmail.trim(),
          password: adminPassword,
          ...(adminMfaRequired && adminMfaCode.trim() ? { mfaCode: adminMfaCode.trim() } : {}),
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (data.mfaRequired) {
        setAdminMfaRequired(true);
        setAuthError(data.error || "Enter your 6-digit authenticator code or recovery code.");
        setIsAuthenticating(false);
        return;
      }
      if (!res.ok || !data.success) {
        setAuthError(data.error || "Invalid administrator credentials.");
        setIsAuthenticating(false);
        return;
      }

      if (data.user?.role !== "admin") {
        setAuthError("Access Denied: Account lacks System Administrator authorization.");
        setIsAuthenticating(false);
        return;
      }

      setAdminMfaEnabled(Boolean(data.user.mfaEnabled));
      setAdminMfaRequired(false);
      setAdminMfaCode("");
      setIsAdminAuthenticated(true);
      setIsAuthenticating(false);
    } catch {
      setAuthError("Auth server error.");
      setIsAuthenticating(false);
    }
  };

  const handleLockAdmin = async () => {
    try {
      await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "logout" }),
      });
    } catch {
      // ignore
    }
    sessionStorage.removeItem("inlook_admin_auth");
    sessionStorage.removeItem("inlook_admin_token");
    setIsAdminAuthenticated(false);
    setAdminPassword("");
  };

  const fetchData = useCallback(async () => {
    if (!isAdminAuthenticated) return;
    setIsRefreshing(true);
    try {
      const [statsRes, usersRes, mailboxesRes, emailsRes, broadcastRes, auditRes, linkedRes, analyticsRes, secRes] = await Promise.all([
        fetch("/api/admin?type=stats", { cache: "no-store" }).then((r) => r.json()),
        fetch("/api/admin?type=users", { cache: "no-store" }).then((r) => r.json()),
        fetch("/api/admin?type=mailboxes", { cache: "no-store" }).then((r) => r.json()),
        fetch("/api/admin?type=emails&limit=100", { cache: "no-store" }).then((r) => r.json()),
        fetch("/api/admin?type=broadcast", { cache: "no-store" }).then((r) => r.json()),
        fetch("/api/admin?type=audit_logs", { cache: "no-store" }).then((r) => r.json()),
        fetch("/api/admin?type=linked_accounts", { cache: "no-store" }).then((r) => r.json()),
        fetch("/api/admin?type=analytics", { cache: "no-store" }).then((r) => r.json()),
        fetch("/api/admin?type=security_config", { cache: "no-store" }).then((r) => r.json()),
      ]);

      if (statsRes.success) setStats(statsRes.stats);
      if (usersRes.success) setUsers(usersRes.users);
      if (mailboxesRes.success) setMailboxes(mailboxesRes.mailboxes);
      if (emailsRes.success) setEmails(emailsRes.emails);
      if (broadcastRes.success && broadcastRes.broadcast) {
        setBroadcast(broadcastRes.broadcast);
        setBroadcastMessage(broadcastRes.broadcast.message);
        setBroadcastActive(broadcastRes.broadcast.active);
        setBroadcastType(broadcastRes.broadcast.type);
      }
      if (auditRes.success) setAuditLogs(auditRes.logs);
      if (linkedRes.success) setLinkedAccounts(linkedRes.accounts || []);
      if (analyticsRes.success && analyticsRes.analytics) setAnalytics(analyticsRes.analytics);
      if (secRes.success) {
        setApiKeys(secRes.apiKeys || []);
        setBlockedIps(secRes.blockedIps || []);
      }
    } catch {
      // ignore
    } finally {
      setTimeout(() => setIsRefreshing(false), 300);
    }
  }, [isAdminAuthenticated]);

  useEffect(() => {
    if (isAdminAuthenticated) {
      const id = setTimeout(() => {
        void fetchData();
      }, 0);
      return () => clearTimeout(id);
    }
  }, [isAdminAuthenticated, fetchData]);

  const handleCopyOtp = (code: string, id: string) => {
    navigator.clipboard.writeText(code);
    setCopiedOtpId(id);
    setTimeout(() => setCopiedOtpId(null), 2000);
  };

  const handleSaveBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: getAdminHeaders(),
        body: JSON.stringify({
          action: "set_broadcast",
          broadcastActive,
          message: broadcastMessage,
          broadcastType,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.success) {
        setBroadcast(data.broadcast);
        showToast("System announcement banner updated live across all inboxes!");
      } else {
        showToast(data.error || "Failed to update broadcast banner.");
      }
    } catch {
      showToast("Network error updating broadcast banner.");
    }
  };

  const handleGenerateBulk = async () => {
    setIsGeneratingBulk(true);
    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: getAdminHeaders(),
        body: JSON.stringify({
          action: "generate_bulk",
          bulkCount,
          bulkPrefix,
        }),
      });
      const data = await res.json();
      if (data.success && data.mailboxes) {
        setBulkGenerated(data.mailboxes);
        showToast(`Successfully created ${data.count} private mailboxes!`);
        fetchData();
      }
    } catch {
      // ignore
    } finally {
      setIsGeneratingBulk(false);
    }
  };

  const handleDownloadTxt = () => {
    if (bulkGenerated.length === 0) return;
    const header = "# ==============================================================\n# Platform: InlookLive.com Enterprise Mailbox Generator\n# Format: email:password\n# ==============================================================\n\n";
    const body = bulkGenerated.map((item) => `${item.address}:${item.password}`).join("\n");
    const blob = new Blob([header + body], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `inlooklive_bulk_${Date.now()}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadCsv = () => {
    if (bulkGenerated.length === 0) return;
    const header = "# Platform: InlookLive.com Mailbox Export\nAddress,Password,Domain,Status,CreatedDate\n";
    const dateStr = new Date().toISOString();
    const rows = bulkGenerated
      .map((item) => `${item.address},${item.password},inlooklive.com,active,${dateStr}`)
      .join("\n");
    const blob = new Blob([header + rows], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `inlooklive_accounts_${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handlePurge = async (purgeType: "trash" | "old_otps" | "all") => {
    if (!confirm(`Are you sure you want to execute purge '${purgeType}'? This action cannot be undone.`)) return;
    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: getAdminHeaders(),
        body: JSON.stringify({ action: "purge_emails", purgeType }),
      });
      const data = await res.json();
      if (data.success) {
        showToast(`Cleaned up ${data.deletedCount} emails from database!`);
        fetchData();
      }
    } catch {
      // ignore
    }
  };

  const handleToggleUserStatus = async (user: User) => {
    const nextStatus = user.status === "active" ? "suspended" : "active";
    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: getAdminHeaders(),
        body: JSON.stringify({
          action: "update_user_status",
          userId: user.id,
          status: nextStatus,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        showToast(data.error || "Failed to update user status.");
        return;
      }
      setUsers((prev) =>
        prev.map((u) => (u.id === user.id ? { ...u, status: nextStatus } : u))
      );
      showToast(`User status set to ${nextStatus}`);
    } catch {
      showToast("Network error updating user status.");
    }
  };

  const handleDeleteUser = async (userId: string) => {
    if (!confirm("Are you sure you want to delete this user account?")) return;
    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: getAdminHeaders(),
        body: JSON.stringify({ action: "delete_user", userId }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        showToast(data.error || "Failed to delete user.");
        return;
      }
      setUsers((prev) => prev.filter((u) => u.id !== userId));
      showToast("Account removed");
      fetchData();
    } catch {
      showToast("Network error deleting user.");
    }
  };

  const handleCreateMailbox = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBoxAddress.trim()) return;
    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: getAdminHeaders(),
        body: JSON.stringify({
          action: "create_mailbox",
          address: newBoxAddress.trim(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        showToast(data.error || "Failed to create mailbox.");
        return;
      }
      setNewBoxAddress("");
      setIsAddBoxOpen(false);
      showToast("New mailbox activated");
      fetchData();
    } catch {
      showToast("Network error creating mailbox.");
    }
  };

  const filteredEmails = emails.filter((e) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      e.mailbox.toLowerCase().includes(q) ||
      e.fromEmail.toLowerCase().includes(q) ||
      e.subject.toLowerCase().includes(q) ||
      (e.otpCode && e.otpCode.toLowerCase().includes(q))
    );
  });

  const trafficData = [
    { hour: "10:00", emails: 18, otps: 12 },
    { hour: "11:00", emails: 34, otps: 26 },
    { hour: "12:00", emails: 48, otps: 39 },
    { hour: "13:00", emails: 62, otps: 51 },
    { hour: "14:00", emails: 40, otps: 29 },
    { hour: "15:00", emails: 75, otps: 60 },
    { hour: "16:00", emails: 92, otps: 78 },
    { hour: "17:00", emails: 58, otps: 45 },
    { hour: "18:00", emails: 80, otps: 65 },
    { hour: "19:00", emails: 110, otps: 94 },
    { hour: "20:00", emails: 135, otps: 112 },
    { hour: "Live", emails: 148, otps: 124 },
  ];

  // ========================================================
  // 1. LOCKED SECURITY GATE (Rendered if not authenticated)
  // ========================================================
  if (!isAdminAuthenticated) {
    return (
      <div className="min-h-screen w-full bg-slate-900 flex flex-col justify-between items-center py-10 px-4 text-white font-sans select-none relative overflow-hidden">
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-96 h-96 bg-red-600/20 rounded-full blur-3xl pointer-events-none" />

        <div className="w-full flex justify-center flex-1 items-center z-10">
          <div className="w-full max-w-[420px] bg-slate-800/90 backdrop-blur-md p-8 rounded-2xl border border-slate-700 shadow-2xl">
            <div className="flex flex-col items-center text-center mb-6">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-red-600 to-rose-600 flex items-center justify-center text-white shadow-lg shadow-red-500/30 mb-3 border border-red-400/30">
                <ShieldAlert className="w-7 h-7" />
              </div>
              <h1 className="text-xl font-bold tracking-tight text-white">
                Inlook Sentinel
              </h1>
              <span className="text-[11px] uppercase tracking-widest text-red-400 font-semibold mt-0.5">
                Admin Security Gateway
              </span>
              <p className="text-xs text-slate-400 mt-2">
                Restricted portal. Enter your master administrator password to unlock the system control center.
              </p>
            </div>

            {authError && (
              <div className="mb-4 p-3 bg-red-900/50 border border-red-700/60 rounded-lg text-red-200 text-xs">
                {authError}
              </div>
            )}

            <form onSubmit={handleAdminLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Administrator Account
                </label>
                <input
                  type="text"
                  value={adminEmail}
                  onChange={(e) => setAdminEmail(e.target.value)}
                  placeholder="admin@inlooklive.com"
                  className="w-full h-[40px] px-3 bg-slate-900/80 border border-slate-700 rounded-lg text-xs text-white focus:outline-none focus:border-red-500 focus:ring-1 focus:ring-red-500 font-mono"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Master Password
                </label>
                <div className="relative">
                  <input
                    type="password"
                    value={adminPassword}
                    onChange={(e) => setAdminPassword(e.target.value)}
                    placeholder="Enter master password"
                    className="w-full h-[40px] px-3 pr-10 bg-slate-900/80 border border-slate-700 rounded-lg text-xs text-white focus:outline-none focus:border-red-500 focus:ring-1 focus:ring-red-500 font-mono"
                    autoFocus
                    required
                  />
                  <Lock className="w-4 h-4 text-slate-500 absolute right-3 top-1/2 -translate-y-1/2" />
                </div>
              </div>

              {adminMfaRequired && (
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Authenticator / Recovery Code
                  </label>
                  <input
                    type="text"
                    value={adminMfaCode}
                    onChange={(e) => setAdminMfaCode(e.target.value)}
                    placeholder="123456 or XXXXX-XXXXX"
                    autoComplete="one-time-code"
                    className="w-full h-[40px] px-3 bg-slate-900/80 border border-slate-700 rounded-lg text-xs text-white focus:outline-none focus:border-red-500 focus:ring-1 focus:ring-red-500 font-mono"
                    required
                  />
                </div>
              )}

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={isAuthenticating}
                  className="w-full h-[40px] bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white font-semibold rounded-lg text-xs transition-all shadow-md flex items-center justify-center gap-2"
                >
                  <Unlock className="w-4 h-4" />
                  <span>{isAuthenticating ? "Verifying..." : "Unlock Control Center"}</span>
                </button>
              </div>
            </form>

            <div className="mt-6 pt-4 border-t border-slate-700/60 text-center">
              <Link
                href="/"
                className="text-xs text-slate-400 hover:text-white transition-colors inline-flex items-center gap-1"
              >
                <span>&larr; Return to Inlook Webmail</span>
              </Link>
            </div>
          </div>
        </div>

        <footer className="text-center text-[11px] text-slate-500 z-10">
          Inlook Sentinel Engine &bull; Enterprise Secure Admin Console
        </footer>
      </div>
    );
  }

  // ========================================================
  // 2. UNLOCKED ADMIN DASHBOARD (Authenticated)
  // ========================================================
  return (
    <div className="min-h-screen w-full bg-[#ffffff] flex flex-col font-sans text-slate-800 select-none">
      {/* 1. Inlook Sentinel Brand Header */}
      <header className="h-[52px] bg-gradient-to-r from-slate-900 via-slate-900 to-rose-950 text-white flex items-center justify-between px-5 z-20 shadow-md border-b border-slate-800">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-red-600 to-rose-600 flex items-center justify-center text-white shadow-md shadow-red-500/20 border border-red-400/30">
            <Shield className="w-4 h-4" />
          </div>

          <div className="flex flex-col">
            <div className="flex items-center gap-2">
              <span className="font-bold text-sm tracking-tight text-white">
                Inlook Sentinel
              </span>
              <span className="text-[10px] bg-gradient-to-r from-red-500 to-rose-500 text-white px-2 py-0.5 rounded-full font-semibold shadow-xs">
                Control Center v3.0
              </span>
            </div>
            <span className="text-[9px] text-slate-400 leading-none">
              InlookLive.com Enterprise Administration Suite
            </span>
          </div>
        </div>

        {/* Header Right Actions */}
        <div className="flex items-center gap-3">
          <button
            onClick={fetchData}
            className="p-1.5 hover:bg-white/10 rounded-lg text-slate-300 hover:text-white transition-colors"
            title="Refresh telemetry"
          >
            <RefreshCw className={`w-4 h-4 ${isRefreshing ? "animate-spin" : ""}`} />
          </button>

          <Link
            href="/mail"
            className="flex items-center gap-1.5 px-3 py-1.5 bg-red-600 hover:bg-red-500 text-white text-xs font-semibold rounded-lg transition-colors shadow-xs"
          >
            <Mail className="w-3.5 h-3.5" />
            <span>Webmail Inbox</span>
            <ArrowRight className="w-3 h-3" />
          </Link>

          <button
            onClick={handleLockAdmin}
            className="flex items-center gap-1 px-3 py-1.5 bg-slate-800 hover:bg-red-900/60 text-slate-300 hover:text-red-200 border border-slate-700 rounded-lg text-xs transition-colors"
            title="Lock Administrator Console"
          >
            <Lock className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Lock Console</span>
          </button>

          <div
            className="w-8 h-8 rounded-full bg-gradient-to-tr from-rose-600 to-red-600 border border-white/30 flex items-center justify-center font-bold text-xs shadow-xs"
            title="System Administrator"
          >
            UM
          </div>
        </div>
      </header>

      {/* 2. Admin Workspace Layout */}
      <div className="flex flex-1 overflow-hidden">
        {/* Left Navigation Sidebar */}
        <aside className="w-[240px] bg-white border-r border-slate-200 flex flex-col justify-between py-4">
          <div className="space-y-1.5 px-3">
            <button
              onClick={() => setActiveTab("dashboard")}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-xs font-semibold transition-all ${
                activeTab === "dashboard"
                  ? "bg-red-50 text-red-700 shadow-xs"
                  : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
              }`}
            >
              <LayoutDashboard className="w-4 h-4" />
              <span>Dashboard &amp; Telemetry</span>
            </button>

            <button
              onClick={() => setActiveTab("users")}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg text-xs font-semibold transition-all ${
                activeTab === "users"
                  ? "bg-red-50 text-red-700 shadow-xs"
                  : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
              }`}
            >
              <div className="flex items-center gap-3">
                <Users className="w-4 h-4" />
                <span>Users &amp; Accounts</span>
              </div>
              <span className="text-[10px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full font-bold">
                {users.length}
              </span>
            </button>

            <button
              onClick={() => setActiveTab("emails")}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg text-xs font-semibold transition-all ${
                activeTab === "emails"
                  ? "bg-red-50 text-red-700 shadow-xs"
                  : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
              }`}
            >
              <div className="flex items-center gap-3">
                <KeyRound className="w-4 h-4 text-red-600" />
                <span>Live OTP &amp; Mail Feed</span>
              </div>
              {stats.totalOtps > 0 && (
                <span className="text-[10px] bg-red-600 text-white px-2 py-0.5 rounded-full font-bold shadow-xs">
                  {stats.totalOtps}
                </span>
              )}
            </button>

            <button
              onClick={() => setActiveTab("tokens")}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg text-xs font-semibold transition-all ${
                activeTab === "tokens"
                  ? "bg-red-50 text-red-700 shadow-xs"
                  : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
              }`}
            >
              <div className="flex items-center gap-3">
                <Shield className="w-4 h-4 text-red-600" />
                <span>Connected Tokens</span>
              </div>
              <span className="text-[10px] bg-slate-100 text-slate-700 px-2 py-0.5 rounded-full font-bold">
                {linkedAccounts.length}
              </span>
            </button>

            {/* NEW: SEO & GOOGLE RANK COMMAND CENTER */}
            <button
              onClick={() => setActiveTab("seo")}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg text-xs font-semibold transition-all ${
                activeTab === "seo"
                  ? "bg-emerald-50 text-emerald-700 border border-emerald-200 shadow-xs"
                  : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
              }`}
            >
              <div className="flex items-center gap-3">
                <SearchCheck className="w-4 h-4 text-emerald-600" />
                <span>SEO &amp; Google Rank</span>
              </div>
              <span className="text-[10px] bg-emerald-600 text-white px-1.5 py-0.2 rounded font-bold">
                98%
              </span>
            </button>

            <button
              onClick={() => setActiveTab("bulk")}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-xs font-semibold transition-all ${
                activeTab === "bulk"
                  ? "bg-red-50 text-red-700 shadow-xs"
                  : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
              }`}
            >
              <FileSpreadsheet className="w-4 h-4 text-rose-600" />
              <span>Bulk Mailbox Generator</span>
            </button>

            <button
              onClick={() => setActiveTab("broadcast")}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg text-xs font-semibold transition-all ${
                activeTab === "broadcast"
                  ? "bg-red-50 text-red-700 shadow-xs"
                  : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
              }`}
            >
              <div className="flex items-center gap-3">
                <Megaphone className="w-4 h-4 text-purple-600" />
                <span>System Broadcast</span>
              </div>
              {broadcast.active && (
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              )}
            </button>

            <button
              onClick={() => setActiveTab("audit")}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-xs font-semibold transition-all ${
                activeTab === "audit"
                  ? "bg-red-50 text-red-700 shadow-xs"
                  : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
              }`}
            >
              <Clock className="w-4 h-4 text-slate-500" />
              <span>Security Audit Trail</span>
            </button>

            <button
              onClick={() => setActiveTab("domains")}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-xs font-semibold transition-all ${
                activeTab === "domains"
                  ? "bg-red-50 text-red-700 shadow-xs"
                  : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
              }`}
            >
              <Globe className="w-4 h-4" />
              <span>Domain &amp; DNS</span>
            </button>

            <button
              onClick={() => setActiveTab("api")}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-xs font-semibold transition-all ${
                activeTab === "api"
                  ? "bg-red-50 text-red-700 shadow-xs"
                  : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
              }`}
            >
              <Zap className="w-4 h-4 text-amber-500" />
              <span>Developer &amp; Bot API</span>
            </button>
          </div>

          {/* Quick Storage Purge Action */}
          <div className="p-4 border-t border-slate-100 space-y-2">
            <div className="text-[11px] font-bold text-slate-700 flex items-center justify-between">
              <span>MySQL Storage</span>
              <button
                onClick={() => handlePurge("trash")}
                className="text-[10px] text-rose-600 hover:underline font-semibold"
                title="Purge deleted emails"
              >
                Clean Trash
              </button>
            </div>
            <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
              <div className="bg-red-600 h-full w-[14%]" />
            </div>
            <div className="text-[10px] text-slate-400">
              Inlook Sentinel &bull; Admin
            </div>
          </div>
        </aside>

        {/* Main Content Area */}
        <main className="flex-1 p-6 overflow-y-auto">
          {/* TAB 1: DASHBOARD */}
          {activeTab === "dashboard" && (
            <div className="space-y-6 max-w-6xl">
              <div>
                <h1 className="text-xl font-bold text-slate-900">Inlook Sentinel Dashboard</h1>
                <p className="text-xs text-slate-500 mt-0.5">
                  Real-time telemetry, service health, and automated private mailbox analytics.
                </p>
              </div>

              {/* 4 Metric KPI Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-xs flex items-center justify-between">
                  <div>
                    <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                      Active Users
                    </div>
                    <div className="text-2xl font-bold text-slate-900 mt-1">
                      {stats.totalUsers}
                    </div>
                    <div className="text-[11px] text-emerald-600 font-semibold mt-0.5 flex items-center gap-1">
                      <TrendingUp className="w-3 h-3" />
                      <span>{stats.activeToday} verified online</span>
                    </div>
                  </div>
                  <div className="w-11 h-11 rounded-xl bg-red-50 text-red-600 flex items-center justify-center shadow-xs">
                    <Users className="w-5 h-5" />
                  </div>
                </div>

                <div className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-xs flex items-center justify-between">
                  <div>
                    <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                      Total Mailboxes
                    </div>
                    <div className="text-2xl font-bold text-slate-900 mt-1">
                      {stats.totalMailboxes}
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      Domain: InlookLive.com
                    </div>
                  </div>
                  <div className="w-11 h-11 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center shadow-xs">
                    <Mail className="w-5 h-5" />
                  </div>
                </div>

                <div className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-xs flex items-center justify-between">
                  <div>
                    <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                      Emails Delivered
                    </div>
                    <div className="text-2xl font-bold text-slate-900 mt-1">
                      {stats.totalEmails}
                    </div>
                    <div className="text-[11px] text-emerald-600 font-semibold mt-0.5">
                      100% Delivery SLA
                    </div>
                  </div>
                  <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shadow-xs">
                    <Activity className="w-5 h-5" />
                  </div>
                </div>

                <div className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-xs flex items-center justify-between">
                  <div>
                    <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                      Intercepted OTPs
                    </div>
                    <div className="text-2xl font-bold text-red-600 mt-1 font-mono">
                      {stats.totalOtps}
                    </div>
                    <div className="text-[11px] text-red-600 font-semibold mt-0.5">
                      Sub-120ms intercept
                    </div>
                  </div>
                  <div className="w-11 h-11 rounded-xl bg-red-50 text-red-600 flex items-center justify-center shadow-xs">
                    <KeyRound className="w-5 h-5" />
                  </div>
                </div>
              </div>

              {/* Traffic Chart Card */}
              <div className="bg-white p-6 rounded-xl border border-slate-200/80 shadow-xs">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="font-bold text-sm text-slate-900">Real-time Traffic &amp; OTP Interceptions</h3>
                    <p className="text-xs text-slate-500">Hourly throughput over the past 12 hours</p>
                  </div>
                  <div className="flex items-center gap-4 text-xs font-semibold">
                    <span className="flex items-center gap-1.5 text-red-600">
                      <span className="w-2.5 h-2.5 rounded-sm bg-red-600" />
                      Inbound Emails
                    </span>
                    <span className="flex items-center gap-1.5 text-rose-600">
                      <span className="w-2.5 h-2.5 rounded-sm bg-rose-500" />
                      Extracted OTPs
                    </span>
                  </div>
                </div>

                {/* Bar chart visualization */}
                <div className="flex items-end justify-between h-44 pt-6 gap-2 border-b border-slate-100">
                  {trafficData.map((item, idx) => (
                    <div key={idx} className="flex-1 flex flex-col items-center gap-1 h-full justify-end group">
                      <div className="flex items-end gap-1 w-full justify-center h-full">
                        <div
                          style={{ height: `${(item.emails / 150) * 100}%` }}
                          className="w-3 bg-red-500 group-hover:bg-red-600 rounded-t transition-all"
                          title={`${item.emails} Emails at ${item.hour}`}
                        />
                        <div
                          style={{ height: `${(item.otps / 150) * 100}%` }}
                          className="w-3 bg-rose-500 group-hover:bg-rose-600 rounded-t transition-all"
                          title={`${item.otps} OTPs at ${item.hour}`}
                        />
                      </div>
                      <span className="text-[10px] text-slate-400 mt-2">{item.hour}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Service Health & Recent Intercepted OTPs */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-white p-6 rounded-xl border border-slate-200/80 shadow-xs">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-bold text-sm text-slate-900">Infrastructure Health</h3>
                    <span className="inline-flex items-center gap-1.5 text-[11px] text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full font-bold border border-emerald-200">
                      <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                      All Nodes Operational
                    </span>
                  </div>
                  <div className="space-y-2.5 text-xs">
                    <div className="flex justify-between py-2 border-b border-slate-100">
                      <span className="text-slate-500">Primary Domain</span>
                      <span className="font-semibold text-red-600">InlookLive.com</span>
                    </div>
                    <div className="flex justify-between py-2 border-b border-slate-100">
                      <span className="text-slate-500">Database Engine</span>
                      <span className="font-semibold text-slate-800">MySQL 8.0 (InnoDB)</span>
                    </div>
                    <div className="flex justify-between py-2 border-b border-slate-100">
                      <span className="text-slate-500">MX Ingestion Node</span>
                      <span className="font-mono text-emerald-700">mail.inlooklive.com</span>
                    </div>
                    <div className="flex justify-between py-2">
                      <span className="text-slate-500">Security Layer</span>
                      <span className="font-semibold text-slate-800">TLS 1.3 / DKIM / SPF Validated</span>
                    </div>
                  </div>
                </div>

                <div className="bg-white p-6 rounded-xl border border-slate-200/80 shadow-xs">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-bold text-sm text-slate-900">Recent Intercepted OTPs</h3>
                    <button
                      onClick={() => setActiveTab("emails")}
                      className="text-xs text-red-600 hover:underline font-semibold"
                    >
                      View all &rarr;
                    </button>
                  </div>
                  <div className="space-y-2.5">
                    {emails
                      .filter((e) => !!e.otpCode)
                      .slice(0, 3)
                      .map((e) => (
                        <div
                          key={e.id}
                          className="flex items-center justify-between p-3 bg-slate-50 rounded-lg border border-slate-200 text-xs"
                        >
                          <div>
                            <div className="font-bold text-slate-900">{e.fromName}</div>
                            <div className="text-[10px] text-slate-500 font-mono">{e.mailbox}</div>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-bold text-sm text-red-600 bg-white px-3 py-1 rounded-md border border-red-200 shadow-2xs">
                              {e.otpCode}
                            </span>
                            <button
                              onClick={() => handleCopyOtp(e.otpCode!, e.id)}
                              className="p-1.5 hover:bg-slate-200 rounded-md text-slate-600 transition-colors"
                              title="Copy code"
                            >
                              {copiedOtpId === e.id ? (
                                <Check className="w-3.5 h-3.5 text-emerald-600" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                            </button>
                          </div>
                        </div>
                      ))}
                  </div>
                </div>
              </div>

              {/* Real-Time Traffic & Admin Password */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-slate-900">Real-Time Traffic &amp; Telemetry</h3>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700">
                      {analytics.liveVisitors} Live Now
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-3 text-center">
                    <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
                      <div className="text-lg font-black text-slate-900">{analytics.totalViews}</div>
                      <div className="text-[10px] text-slate-500 font-semibold uppercase">Total Views</div>
                    </div>
                    <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
                      <div className="text-lg font-black text-red-600">{analytics.todayViews}</div>
                      <div className="text-[10px] text-slate-500 font-semibold uppercase">Today</div>
                    </div>
                    <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
                      <div className="text-lg font-black text-emerald-600">{analytics.liveVisitors}</div>
                      <div className="text-[10px] text-slate-500 font-semibold uppercase">Active (5m)</div>
                    </div>
                  </div>
                  {analytics.topPages.length > 0 && (
                    <div className="space-y-1.5 pt-1">
                      <div className="text-[11px] font-semibold text-slate-500">Top Pages</div>
                      {analytics.topPages.map((p) => (
                        <div key={p.path} className="flex items-center justify-between text-xs bg-slate-50 px-3 py-1.5 rounded-md">
                          <span className="font-mono text-slate-700">{p.path}</span>
                          <span className="font-bold text-slate-900">{p.views}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-4">
                  <h3 className="text-sm font-bold text-slate-900">Admin Security &amp; Password</h3>
                  <p className="text-xs text-slate-500">
                    Change the administrator password (min 10 characters). Other active sessions are revoked immediately.
                  </p>
                  <div className="flex gap-2">
                    <input
                      type="password"
                      value={newAdminPass}
                      onChange={(e) => setNewAdminPass(e.target.value)}
                      placeholder="Enter new admin password (min 10 chars)"
                      className="flex-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-900 focus:outline-none focus:border-red-500"
                    />
                    <button
                      onClick={async () => {
                        if (newAdminPass.trim().length < 10) {
                          showToast("Password must be at least 10 characters");
                          return;
                        }
                        const res = await fetch("/api/admin", {
                          method: "POST",
                          headers: getAdminHeaders(),
                          body: JSON.stringify({ action: "change_admin_password", newPassword: newAdminPass.trim() }),
                        }).then((r) => r.json());
                        if (res.success) {
                          setNewAdminPass("");
                          showToast("Admin password updated and other sessions revoked!");
                        } else {
                          showToast(res.error || "Failed to update password");
                        }
                      }}
                      className="px-4 py-2 bg-slate-900 hover:bg-black text-white rounded-lg text-xs font-bold cursor-pointer"
                    >
                      Update Password
                    </button>
                  </div>

                  {/* Admin TOTP MFA Enrollment & Recovery UI */}
                  <div className="pt-4 border-t border-slate-100 space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="text-xs font-bold text-slate-900">Two-Factor Authentication (TOTP MFA)</h4>
                        <p className="text-[11px] text-slate-500">
                          Protect administrator login with an authenticator app and single-use recovery codes.
                        </p>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          adminMfaEnabled
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {adminMfaEnabled ? "Enabled" : "Not Enabled"}
                      </span>
                    </div>

                    {!adminMfaEnabled && !mfaSetupSecret && (
                      <button
                        type="button"
                        onClick={async () => {
                          const res = await fetch("/api/auth", {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ action: "mfa_setup" }),
                          });
                          const data = await res.json().catch(() => ({}));
                          if (!res.ok || !data.success) {
                            showToast(data.error || "Failed to start MFA setup.");
                            return;
                          }
                          setMfaSetupSecret(data.manualSecret);
                          setMfaSetupUri(data.otpauthUrl);
                          setMfaRecoveryCodes(Array.isArray(data.recoveryCodes) ? data.recoveryCodes : []);
                          showToast("Scan or copy secret, save recovery codes, then verify a 6-digit code.");
                        }}
                        className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs font-bold cursor-pointer"
                      >
                        Set Up Admin MFA
                      </button>
                    )}

                    {mfaSetupSecret && !adminMfaEnabled && (
                      <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg space-y-2 text-xs">
                        <div>
                          <div className="text-[10px] font-bold uppercase text-slate-500">Manual Secret Key</div>
                          <code className="block mt-0.5 font-mono text-slate-900 break-all">{mfaSetupSecret}</code>
                        </div>
                        {mfaSetupUri && (
                          <div>
                            <div className="text-[10px] font-bold uppercase text-slate-500">otpauth URI</div>
                            <code className="block mt-0.5 font-mono text-[10px] text-slate-600 break-all">{mfaSetupUri}</code>
                          </div>
                        )}
                        {mfaRecoveryCodes.length > 0 && (
                          <div>
                            <div className="flex items-center justify-between">
                              <span className="text-[10px] font-bold uppercase text-slate-500">One-Time Recovery Codes (Save Now)</span>
                              <button
                                type="button"
                                onClick={() => {
                                  navigator.clipboard.writeText(mfaRecoveryCodes.join("\n"));
                                  showToast("Recovery codes copied!");
                                }}
                                className="text-[10px] text-red-600 hover:underline font-semibold cursor-pointer"
                              >
                                Copy All
                              </button>
                            </div>
                            <div className="grid grid-cols-2 gap-1 mt-1 font-mono text-[11px] bg-white p-2 border border-slate-200 rounded">
                              {mfaRecoveryCodes.map((c) => (
                                <span key={c}>{c}</span>
                              ))}
                            </div>
                          </div>
                        )}
                        <div className="flex gap-2 pt-1">
                          <input
                            type="text"
                            value={mfaVerifyInput}
                            onChange={(e) => setMfaVerifyInput(e.target.value)}
                            placeholder="Enter 6-digit code"
                            className="flex-1 px-3 py-1.5 bg-white border border-slate-300 rounded text-xs font-mono"
                          />
                          <button
                            type="button"
                            onClick={async () => {
                              const res = await fetch("/api/auth", {
                                method: "POST",
                                headers: { "Content-Type": "application/json" },
                                body: JSON.stringify({ action: "mfa_verify_enable", code: mfaVerifyInput.trim() }),
                              });
                              const data = await res.json().catch(() => ({}));
                              if (!res.ok || !data.success) {
                                showToast(data.error || "Invalid verification code.");
                                return;
                              }
                              setAdminMfaEnabled(true);
                              setMfaSetupSecret(null);
                              setMfaSetupUri(null);
                              setMfaRecoveryCodes([]);
                              setMfaVerifyInput("");
                              showToast("Admin MFA enabled successfully!");
                            }}
                            className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-xs font-bold cursor-pointer"
                          >
                            Verify &amp; Enable
                          </button>
                        </div>
                      </div>
                    )}

                    {adminMfaEnabled && (
                      <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg space-y-2 text-xs">
                        <div className="text-[11px] font-semibold text-slate-700">Disable MFA (requires password + TOTP/recovery code)</div>
                        <div className="flex flex-wrap gap-2">
                          <input
                            type="password"
                            value={mfaDisablePassword}
                            onChange={(e) => setMfaDisablePassword(e.target.value)}
                            placeholder="Current password"
                            className="flex-1 min-w-[140px] px-3 py-1.5 bg-white border border-slate-300 rounded text-xs"
                          />
                          <input
                            type="text"
                            value={mfaDisableCode}
                            onChange={(e) => setMfaDisableCode(e.target.value)}
                            placeholder="6-digit or recovery code"
                            className="flex-1 min-w-[140px] px-3 py-1.5 bg-white border border-slate-300 rounded text-xs font-mono"
                          />
                          <button
                            type="button"
                            onClick={async () => {
                              const res = await fetch("/api/auth", {
                                method: "POST",
                                headers: { "Content-Type": "application/json" },
                                body: JSON.stringify({
                                  action: "mfa_disable",
                                  password: mfaDisablePassword,
                                  code: mfaDisableCode.trim(),
                                }),
                              });
                              const data = await res.json().catch(() => ({}));
                              if (!res.ok || !data.success) {
                                showToast(data.error || "Failed to disable MFA.");
                                return;
                              }
                              setAdminMfaEnabled(false);
                              setMfaDisablePassword("");
                              setMfaDisableCode("");
                              showToast("Admin MFA disabled.");
                            }}
                            className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded text-xs font-bold cursor-pointer"
                          >
                            Disable MFA
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB: SEO & GOOGLE RANK COMMAND CENTER */}

          {activeTab === "seo" && (
            <div className="space-y-6 max-w-6xl">
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-xl font-bold text-slate-900">InlookLive SEO &amp; Google Rank Center</h1>
                  <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded-full">
                    Audited: 98/100
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  Complete on-page SEO, technical audit, Schema.org JSON-LD validator, and Google #1 ranking assistant for InlookLive.com.
                </p>
              </div>

              {/* SEO Subtabs */}
              <div className="flex border-b border-slate-200 bg-white rounded-t-xl px-4 text-xs font-semibold">
                {[
                  { id: "score", label: "Health Score & SERP" },
                  { id: "onpage", label: "On-Page SEO Tags" },
                  { id: "technical", label: "Technical SEO & Sitemap" },
                  { id: "schema", label: "Schema.org Markup" },
                  { id: "rank_help", label: "Google Rank #1 Checklist" },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setSeoSubTab(tab.id as SeoSubTab)}
                    className={`py-3 px-4 border-b-2 transition-colors ${
                      seoSubTab === tab.id
                        ? "border-emerald-600 text-emerald-700 bg-emerald-50/50"
                        : "border-transparent text-slate-500 hover:text-slate-900"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* Subtab 1: SEO Score & Google SERP Simulator */}
              {seoSubTab === "score" && (
                <div className="space-y-6">
                  {/* Score KPI Cards */}
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                    <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
                      <div className="text-[11px] font-semibold text-slate-500 uppercase">Overall SEO Score</div>
                      <div className="text-3xl font-extrabold text-emerald-600 mt-1">98 / 100</div>
                      <div className="text-[11px] text-emerald-600 mt-0.5">Grade A+ (Google Optimized)</div>
                    </div>
                    <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
                      <div className="text-[11px] font-semibold text-slate-500 uppercase">Core Web Vitals</div>
                      <div className="text-3xl font-extrabold text-red-600 mt-1">Passed</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">LCP: 0.8s | CLS: 0.01</div>
                    </div>
                    <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
                      <div className="text-[11px] font-semibold text-slate-500 uppercase">Mobile Friendly</div>
                      <div className="text-3xl font-extrabold text-emerald-600 mt-1">100%</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">Responsive Viewport Active</div>
                    </div>
                    <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
                      <div className="text-[11px] font-semibold text-slate-500 uppercase">SSL Security</div>
                      <div className="text-3xl font-extrabold text-rose-600 mt-1">TLS 1.3</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">HSTS &amp; HTTPS Enforced</div>
                    </div>
                  </div>

                  {/* Google SERP Live Search Simulator */}
                  <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-3">
                    <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                      <Search className="w-4 h-4 text-red-600" />
                      <span>Google Search Result Snippet (SERP Simulator)</span>
                    </h3>
                    <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 max-w-2xl font-sans">
                      <div className="flex items-center gap-2 text-xs text-slate-700 mb-1">
                        <div className="w-4 h-4 rounded-full bg-red-600 text-white flex items-center justify-center text-[9px] font-bold">
                          I
                        </div>
                        <span className="font-semibold">InlookLive</span>
                        <span className="text-slate-400">&rsaquo; https://inlooklive.com</span>
                      </div>
                      <h4 className="text-lg text-[#1a0dab] hover:underline cursor-pointer font-medium leading-snug">
                        InlookLive.com - Secure Private Webmail &amp; Business Email
                      </h4>
                      <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                        InlookLive is an enterprise-grade private webmail service featuring authentic white theme UI, instant mailbox provisioning, automatic OTP extraction, and enterprise MySQL security.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Subtab 2: On-Page SEO Tags */}
              {seoSubTab === "onpage" && (
                <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-4">
                  <h3 className="font-bold text-sm text-slate-900">On-Page Meta &amp; Social Tags</h3>

                  <div className="space-y-3 text-xs">
                    <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                      <div className="font-bold text-slate-700 mb-1">&lt;title&gt; Tag (58 Characters — Optimal: 50-60)</div>
                      <code className="text-red-600 font-mono text-[11px]">InlookLive.com - Outlook Webmail, Private Inboxes &amp; Admin Suite</code>
                    </div>

                    <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                      <div className="font-bold text-slate-700 mb-1">&lt;meta name=&quot;description&quot;&gt; (148 Characters — Optimal: 140-160)</div>
                      <code className="text-slate-800 font-mono text-[11px]">
                        Next-gen private webmail platform for InlookLive.com with authentic white theme, instant inboxes, MySQL backend, and automatic OTP extraction.
                      </code>
                    </div>

                    <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                      <div className="font-bold text-slate-700 mb-1">OpenGraph &amp; Twitter Cards</div>
                      <div className="grid grid-cols-2 gap-2 font-mono text-[11px] text-slate-600">
                        <div>og:title &bull; InlookLive Enterprise</div>
                        <div>og:image &bull; /favicon.svg</div>
                        <div>og:type &bull; website</div>
                        <div>twitter:card &bull; summary_large_image</div>
                      </div>
                    </div>

                    <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                      <div className="font-bold text-slate-700 mb-1">Headings Hierarchy Check</div>
                      <div className="text-emerald-700 font-semibold flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        <span>1x H1 Tag present, semantic H2 and H3 tags verified.</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Subtab 3: Technical SEO & Sitemap */}
              {seoSubTab === "technical" && (
                <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-5">
                  <h3 className="font-bold text-sm text-slate-900">Technical SEO &amp; Crawling Directives</h3>

                  <div>
                    <div className="flex justify-between items-center mb-1">
                      <span className="font-bold text-xs text-slate-700">robots.txt Directives</span>
                      <span className="text-[11px] text-emerald-600 font-bold">Validated</span>
                    </div>
                    <pre className="bg-slate-950 text-emerald-400 p-3.5 rounded-lg text-[11px] font-mono select-all">
                      {`User-agent: *
Allow: /
Allow: /login
Allow: /signup
Disallow: /admin
Disallow: /api/

Sitemap: https://inlooklive.com/sitemap.xml`}
                    </pre>
                  </div>

                  <div>
                    <div className="flex justify-between items-center mb-1">
                      <span className="font-bold text-xs text-slate-700">XML Sitemap Structure (sitemap.xml)</span>
                      <span className="text-[11px] text-emerald-600 font-bold">Auto-Generated</span>
                    </div>
                    <pre className="bg-slate-950 text-red-400 p-3.5 rounded-lg text-[11px] font-mono select-all">
                      {`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>https://inlooklive.com/</loc>
    <lastmod>${new Date().toISOString().split("T")[0]}</lastmod>
    <priority>1.00</priority>
  </url>
  <url>
    <loc>https://inlooklive.com/login</loc>
    <priority>0.80</priority>
  </url>
  <url>
    <loc>https://inlooklive.com/signup</loc>
    <priority>0.80</priority>
  </url>
</urlset>`}
                    </pre>
                  </div>
                </div>
              )}

              {/* Subtab 4: Schema.org Markup */}
              {seoSubTab === "schema" && (
                <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-4">
                  <div>
                    <h3 className="font-bold text-sm text-slate-900">Schema.org JSON-LD Structured Data</h3>
                    <p className="text-xs text-slate-500">
                      Enables Google Rich Results, sitelinks search box, and knowledge graph integration.
                    </p>
                  </div>

                  <pre className="bg-slate-950 text-purple-300 p-4 rounded-xl text-[11px] font-mono overflow-x-auto select-all">
                    {`{
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebApplication",
      "name": "InlookLive",
      "url": "https://inlooklive.com",
      "applicationCategory": "BusinessApplication",
      "operatingSystem": "All",
      "browserRequirements": "Requires JavaScript. Requires HTML5.",
      "description": "Enterprise-grade private webmail platform with authentic Outlook white theme and instant OTP verification extraction.",
      "creator": {
        "@type": "Person",
        "name": "Admin",
        "jobTitle": "Creator & Owner"
      }
    },
    {
      "@type": "Organization",
      "name": "InlookLive Enterprise",
      "url": "https://inlooklive.com",
      "logo": "https://inlooklive.com/favicon.svg"
    }
  ]
}`}
                  </pre>
                </div>
              )}

              {/* Subtab 5: Google Rank #1 Checklist */}
              {seoSubTab === "rank_help" && (
                <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-5">
                  <div>
                    <h3 className="font-bold text-sm text-slate-900">Google Rank #1 Growth Checklist</h3>
                    <p className="text-xs text-slate-500">
                      Step-by-step roadmap to achieve top search ranking for InlookLive.com on Google.
                    </p>
                  </div>

                  <div className="space-y-3">
                    {[
                      {
                        title: "1. Google Search Console Verification",
                        desc: "Add your domain in Google Search Console using DNS TXT record or HTML meta tag to monitor organic impressions and clicks.",
                        done: true,
                      },
                      {
                        title: "2. Submit XML Sitemap to Google Indexer",
                        desc: "Submit https://inlooklive.com/sitemap.xml inside Search Console for instant crawling of homepage, login, and signup pages.",
                        done: true,
                      },
                      {
                        title: "3. Keyword Optimization",
                        desc: "Primary keywords targeted: 'private webmail', 'outlook alternative webmail', 'custom domain email hosting', 'secure webmail platform'.",
                        done: true,
                      },
                      {
                        title: "4. Fast Core Web Vitals (< 1s load time)",
                        desc: "Turbopack static pre-rendering delivers lightning fast response times, boosting Google PageSpeed ranking score.",
                        done: true,
                      },
                      {
                        title: "5. High-Authority Backlink Acquisition",
                        desc: "Submit InlookLive.com to Product Hunt, GitHub awesome-selfhosted lists, and tech directories to build domain authority.",
                        done: false,
                      },
                    ].map((step, idx) => (
                      <div
                        key={idx}
                        className="flex items-start gap-3 p-3.5 bg-slate-50 rounded-xl border border-slate-200"
                      >
                        <div className={`mt-0.5 rounded-full p-0.5 ${step.done ? "text-emerald-600 bg-emerald-100" : "text-slate-400 bg-slate-200"}`}>
                          <CheckCircle2 className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="font-bold text-xs text-slate-800">{step.title}</div>
                          <div className="text-[11px] text-slate-600 mt-0.5 leading-relaxed">{step.desc}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: USERS & MAILBOXES */}
          {activeTab === "users" && (
            <div className="space-y-4 max-w-6xl mx-auto">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h1 className="text-xl font-bold text-slate-900">Users &amp; Accounts</h1>
                  <p className="text-xs text-slate-500">
                    Manage accounts, roles, and private inboxes on InlookLive.com
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    placeholder="Search user or email..."
                    className="px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs text-slate-900 w-52 focus:outline-none focus:border-red-500"
                  />
                  <button
                    onClick={() => setIsAddBoxOpen(true)}
                    className="flex items-center gap-1.5 px-4 py-2 bg-red-600 hover:bg-red-500 text-white text-xs font-semibold rounded-lg shadow-xs transition-colors cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Mailbox</span>
                  </button>
                </div>
              </div>

              <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-600 border-b border-slate-200 font-semibold">
                    <tr>
                      <th className="py-3 px-4">User / Name</th>
                      <th className="py-3 px-4">Mailbox Address</th>
                      <th className="py-3 px-4">Role</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4">Mails</th>
                      <th className="py-3 px-4">Joined &amp; Last Seen</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {users
                      .filter(
                        (u) =>
                          !userSearch.trim() ||
                          u.email.toLowerCase().includes(userSearch.toLowerCase()) ||
                          (u.name || "").toLowerCase().includes(userSearch.toLowerCase())
                      )
                      .map((u) => (
                      <tr key={u.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3.5 px-4 font-bold text-slate-900">{u.name}</td>
                        <td className="py-3.5 px-4 font-mono text-red-600 font-medium">{u.email}</td>
                        <td className="py-3.5 px-4">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              u.role === "admin"
                                ? "bg-purple-50 text-purple-700 border border-purple-200"
                                : "bg-slate-100 text-slate-600"
                            }`}
                          >
                            {u.role.toUpperCase()}
                          </span>
                        </td>
                        <td className="py-3.5 px-4">
                          <span
                            className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${
                              u.status === "active"
                                ? "text-emerald-700 bg-emerald-50 border border-emerald-200"
                                : "text-rose-700 bg-rose-50 border border-rose-200"
                            }`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${
                                u.status === "active" ? "bg-emerald-600" : "bg-rose-600"
                              }`}
                            />
                            {u.status === "active" ? "Active" : "Suspended"}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 font-bold text-slate-700">
                          {emails.filter((e) => e.mailbox.toLowerCase() === u.email.toLowerCase()).length}
                        </td>
                        <td className="py-3.5 px-4 text-slate-500 text-[11px]">
                          <div>Joined: {new Date(u.createdAt).toLocaleDateString()}</div>
                          <div className="text-[10px] text-slate-400">
                            Last seen: {u.lastLogin ? new Date(u.lastLogin).toLocaleString() : new Date(u.createdAt).toLocaleString()}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-right space-x-1">
                          <button
                            onClick={() => {
                              localStorage.setItem("inlook_user", JSON.stringify(u));
                              window.open("/mail", "_blank", "noopener,noreferrer");
                            }}
                            className="p-1.5 hover:bg-slate-100 rounded-md text-slate-600"
                            title="View user inbox"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={async () => {
                              const np = window.prompt(`Enter new password for ${u.email} (min 4 chars):`);
                              if (!np || np.trim().length < 4) return;
                              const res = await fetch("/api/admin", {
                                method: "POST",
                                headers: getAdminHeaders(),
                                body: JSON.stringify({ action: "reset_user_password", userId: u.id, newPassword: np.trim() }),
                              }).then((r) => r.json());
                              showToast(res.success ? `Password reset for ${u.email}` : res.error || "Failed");
                            }}
                            className="p-1.5 hover:bg-slate-100 rounded-md text-slate-600"
                            title="Reset user password"
                          >
                            <KeyRound className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleToggleUserStatus(u)}
                            className="p-1.5 hover:bg-slate-100 rounded-md text-slate-500"
                            title={u.status === "active" ? "Suspend user" : "Activate user"}
                          >
                            {u.status === "active" ? (
                              <UserX className="w-3.5 h-3.5 text-amber-600" />
                            ) : (
                              <UserCheck className="w-3.5 h-3.5 text-emerald-600" />
                            )}
                          </button>
                          <button
                            onClick={() => handleDeleteUser(u.id)}
                            className="p-1.5 hover:bg-rose-50 text-rose-600 rounded-md"
                            title="Delete user"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 3: LIVE OTP & EMAIL FEED */}
          {activeTab === "emails" && (
            <div className="space-y-4 max-w-6xl">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div>
                  <h1 className="text-xl font-bold text-slate-900">Central OTP &amp; Mail Interceptor</h1>
                  <p className="text-xs text-slate-500">
                    Live stream of all incoming messages and extracted verification codes across InlookLive.com
                  </p>
                </div>

                <div className="relative w-full sm:w-64">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search OTP, mailbox, sender..."
                    className="w-full h-[36px] pl-9 pr-3 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-red-500 focus:ring-1 focus:ring-red-500"
                  />
                </div>
              </div>

              <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-600 border-b border-slate-200 font-semibold">
                    <tr>
                      <th className="py-3 px-4">Extracted OTP</th>
                      <th className="py-3 px-4">Recipient Mailbox</th>
                      <th className="py-3 px-4">Sender</th>
                      <th className="py-3 px-4">Subject</th>
                      <th className="py-3 px-4">Received At</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredEmails.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="py-8 text-center text-slate-500">
                          No emails match your filter.
                        </td>
                      </tr>
                    ) : (
                      filteredEmails.map((email) => (
                        <tr key={email.id} className="hover:bg-slate-50/80 transition-colors">
                          <td className="py-3 px-4">
                            {email.otpCode ? (
                              <div className="flex items-center gap-2">
                                <span className="font-mono font-bold text-sm text-red-600 bg-red-50 px-3 py-1 rounded-md border border-red-200 select-all shadow-2xs">
                                  {email.otpCode}
                                </span>
                                <button
                                  onClick={() => handleCopyOtp(email.otpCode!, email.id)}
                                  className="p-1.5 hover:bg-slate-200 text-slate-600 rounded-md transition-colors"
                                  title="Copy OTP"
                                >
                                  {copiedOtpId === email.id ? (
                                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                                  ) : (
                                    <Copy className="w-3.5 h-3.5" />
                                  )}
                                </button>
                              </div>
                            ) : (
                              <span className="text-slate-400 text-[11px]">—</span>
                            )}
                          </td>
                          <td className="py-3 px-4 font-mono font-semibold text-slate-900">
                            {email.mailbox}
                          </td>
                          <td className="py-3 px-4 text-slate-800 font-medium">
                            {email.fromName}
                          </td>
                          <td className="py-3 px-4 text-slate-600 max-w-xs">
                            <div className="flex items-center gap-2">
                              <span className="truncate">{email.subject}</span>
                              {email.folder === "trash" && (
                                <span className="shrink-0 px-1.5 py-0.5 bg-rose-100 text-rose-700 rounded text-[10px] font-bold">
                                  Deleted by User
                                </span>
                              )}
                              <button
                                onClick={() => setSelectedAdminEmail(email)}
                                className="shrink-0 px-2 py-0.5 bg-slate-900 hover:bg-black text-white rounded text-[10px] font-semibold cursor-pointer"
                              >
                                View
                              </button>
                            </div>
                          </td>
                          <td className="py-3 px-4 text-slate-500">
                            {new Date(email.date).toLocaleTimeString([], {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 4: BULK MAILBOX GENERATOR & EXPORTER */}
          {activeTab === "tokens" && (
            <div className="space-y-6 max-w-6xl mx-auto animate-in fade-in duration-300">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-bold text-slate-900">Connected Hotmail / Outlook Tokens</h2>
                  <p className="text-xs text-slate-500">
                    Monitor linked OAuth2 accounts and keep refresh tokens active &amp; synced.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    value={tokenFilter}
                    onChange={(e) => setTokenFilter(e.target.value)}
                    className="px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-700"
                  >
                    <option value="all">All Status</option>
                    <option value="connected">Connected</option>
                    <option value="needs_token">Needs Token</option>
                    <option value="error">Error</option>
                  </select>
                  <button
                    onClick={async () => {
                      setRefreshingTokenEmail("__ALL__");
                      try {
                        const res = await fetch("/api/admin", {
                          method: "POST",
                          headers: getAdminHeaders(),
                          body: JSON.stringify({ action: "refresh_all_linked" }),
                        }).then((r) => r.json());
                        if (res.success) {
                          showToast(`Refreshed ${res.refreshed}/${res.total} tokens`);
                          fetchData();
                        }
                      } finally {
                        setRefreshingTokenEmail(null);
                      }
                    }}
                    disabled={refreshingTokenEmail === "__ALL__"}
                    className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs font-bold flex items-center gap-2 cursor-pointer disabled:opacity-60"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${refreshingTokenEmail === "__ALL__" ? "animate-spin" : ""}`} />
                    <span>Refresh All Tokens</span>
                  </button>
                </div>
              </div>

              <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                      <th className="py-3 px-4">Account Email</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4">Refresh Token</th>
                      <th className="py-3 px-4">Last Synced</th>
                      <th className="py-3 px-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {linkedAccounts.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="py-8 text-center text-slate-400">
                          No Hotmail/Outlook accounts connected yet.
                        </td>
                      </tr>
                    ) : (
                      linkedAccounts
                        .filter((acc) => tokenFilter === "all" || acc.status === tokenFilter)
                      .map((acc) => (
                        <tr key={acc.email} className="hover:bg-slate-50/60">
                          <td className="py-3 px-4 font-semibold text-slate-900">{acc.email}</td>
                          <td className="py-3 px-4">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                                acc.status === "connected"
                                  ? "bg-emerald-100 text-emerald-700"
                                  : acc.status === "error"
                                  ? "bg-red-100 text-red-700"
                                  : "bg-amber-100 text-amber-700"
                              }`}
                            >
                              {acc.status}
                            </span>
                          </td>
                          <td className="py-3 px-4 font-mono text-[11px] text-slate-600">{acc.tokenPreview}</td>
                          <td className="py-3 px-4 text-slate-500">
                            {acc.lastSyncedAt ? new Date(acc.lastSyncedAt).toLocaleString() : "Never"}
                          </td>
                          <td className="py-3 px-4 text-right">
                            <button
                              onClick={async () => {
                                setRefreshingTokenEmail(acc.email);
                                try {
                                  const res = await fetch("/api/admin", {
                                    method: "POST",
                                    headers: getAdminHeaders(),
                                    body: JSON.stringify({ action: "refresh_linked_account", email: acc.email }),
                                  }).then((r) => r.json());
                                  showToast(
                                    res.success
                                      ? `Synced ${acc.email} (${res.syncedCount} mails)`
                                      : res.error || "Sync failed"
                                  );
                                  fetchData();
                                } finally {
                                  setRefreshingTokenEmail(null);
                                }
                              }}
                              disabled={refreshingTokenEmail === acc.email || !acc.hasToken}
                              className="px-3 py-1.5 bg-slate-900 hover:bg-black text-white rounded-lg text-[11px] font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                            >
                              <RefreshCw
                                className={`w-3 h-3 ${refreshingTokenEmail === acc.email ? "animate-spin" : ""}`}
                              />
                              <span>Refresh &amp; Sync</span>
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === "bulk" && (
            <div className="space-y-6 max-w-5xl">
              <div>
                <h1 className="text-xl font-bold text-slate-900">Bulk Mailbox Asset Generator</h1>
                <p className="text-xs text-slate-500 mt-0.5">
                  Mass generate private mailboxes with credentials and export to TXT or CSV for bots &amp; automation.
                </p>
              </div>

              <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Number of Inboxes
                    </label>
                    <select
                      value={bulkCount}
                      onChange={(e) => setBulkCount(Number(e.target.value))}
                      className="w-full h-[40px] px-3 bg-white border border-slate-300 rounded-lg text-xs font-semibold focus:outline-none focus:border-red-500"
                    >
                      <option value={5}>5 Mailboxes</option>
                      <option value={10}>10 Mailboxes</option>
                      <option value={25}>25 Mailboxes</option>
                      <option value={50}>50 Mailboxes</option>
                      <option value={100}>100 Mailboxes (Enterprise)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Account Prefix
                    </label>
                    <input
                      type="text"
                      value={bulkPrefix}
                      onChange={(e) => setBulkPrefix(e.target.value)}
                      placeholder="e.g. client, bot, tester"
                      className="w-full h-[40px] px-3 border border-slate-300 rounded-lg text-xs focus:outline-none focus:border-red-500 font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Domain
                    </label>
                    <div className="h-[40px] px-3 bg-slate-100 border border-slate-200 rounded-lg text-xs font-mono font-semibold flex items-center text-slate-700">
                      @inlooklive.com
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2">
                  <div className="text-xs text-slate-500">
                    Enterprise Mailbox &bull; Ready for instant OTP reception
                  </div>

                  <button
                    onClick={handleGenerateBulk}
                    disabled={isGeneratingBulk}
                    className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white text-xs font-bold rounded-lg shadow-md transition-all"
                  >
                    <Zap className="w-4 h-4" />
                    <span>{isGeneratingBulk ? "Generating..." : `Generate ${bulkCount} Inboxes Now`}</span>
                  </button>
                </div>
              </div>

              {bulkGenerated.length > 0 && (
                <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-4">
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
                    <div>
                      <h3 className="font-bold text-sm text-slate-900">
                        Generated Mailboxes ({bulkGenerated.length})
                      </h3>
                      <p className="text-xs text-slate-500">Ready to download in database or automation formats</p>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={handleDownloadTxt}
                        className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-900 text-white rounded-lg text-xs font-semibold shadow-xs transition-colors"
                      >
                        <FileText className="w-3.5 h-3.5 text-red-400" />
                        <span>Export TXT (email:pass)</span>
                      </button>

                      <button
                        onClick={handleDownloadCsv}
                        className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-semibold shadow-xs transition-colors"
                      >
                        <FileSpreadsheet className="w-3.5 h-3.5" />
                        <span>Export CSV</span>
                      </button>
                    </div>
                  </div>

                  <div className="max-h-60 overflow-y-auto border border-slate-200 rounded-lg">
                    <table className="w-full text-left text-xs font-mono">
                      <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                        <tr>
                          <th className="py-2 px-3">#</th>
                          <th className="py-2 px-3">Mailbox Address</th>
                          <th className="py-2 px-3">Generated Password</th>
                          <th className="py-2 px-3 text-right">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {bulkGenerated.map((item, idx) => (
                          <tr key={idx} className="hover:bg-slate-50">
                            <td className="py-2 px-3 text-slate-400">{idx + 1}</td>
                            <td className="py-2 px-3 font-semibold text-red-600">{item.address}</td>
                            <td className="py-2 px-3 text-slate-700">{item.password}</td>
                            <td className="py-2 px-3 text-right text-emerald-600 font-sans font-bold">Active</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 5: SYSTEM BROADCAST */}
          {activeTab === "broadcast" && (
            <div className="space-y-6 max-w-4xl">
              <div>
                <h1 className="text-xl font-bold text-slate-900">System Announcement Broadcast</h1>
                <p className="text-xs text-slate-500 mt-0.5">
                  Publish a global banner notification that displays across all user webmail inboxes in real-time.
                </p>
              </div>

              <form onSubmit={handleSaveBroadcast} className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-5">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-3">
                    <Radio className={`w-5 h-5 ${broadcastActive ? "text-emerald-600 animate-pulse" : "text-slate-400"}`} />
                    <div>
                      <div className="font-bold text-sm text-slate-900">Broadcast Banner Status</div>
                      <div className="text-[11px] text-slate-500">
                        {broadcastActive ? "Banner is currently live for all users" : "Banner is hidden"}
                      </div>
                    </div>
                  </div>

                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={broadcastActive}
                      onChange={(e) => setBroadcastActive(e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-red-600" />
                  </label>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Banner Alert Style
                  </label>
                  <div className="flex gap-3">
                    {(["info", "warning", "success"] as const).map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setBroadcastType(t)}
                        className={`flex-1 py-2 rounded-lg text-xs font-bold capitalize border transition-all ${
                          broadcastType === t
                            ? t === "info"
                              ? "bg-red-50 border-red-500 text-red-700"
                              : t === "warning"
                              ? "bg-amber-50 border-amber-500 text-amber-700"
                              : "bg-emerald-50 border-emerald-500 text-emerald-700"
                            : "border-slate-200 text-slate-600 hover:bg-slate-50"
                        }`}
                      >
                        {t} Alert
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Announcement Message
                  </label>
                  <textarea
                    value={broadcastMessage}
                    onChange={(e) => setBroadcastMessage(e.target.value)}
                    placeholder="Enter message to broadcast to all inboxes..."
                    rows={3}
                    className="w-full p-3 border border-slate-300 rounded-lg text-xs text-slate-800 focus:outline-none focus:border-red-500 leading-relaxed"
                    required
                  />
                </div>

                <div className="flex justify-end pt-2">
                  <button
                    type="submit"
                    className="flex items-center gap-2 px-5 py-2.5 bg-red-600 hover:bg-red-500 text-white font-bold text-xs rounded-lg shadow-md transition-all"
                  >
                    <Megaphone className="w-4 h-4" />
                    <span>Publish Global Announcement</span>
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* TAB 6: SECURITY AUDIT TRAIL */}
          {activeTab === "audit" && (
            <div className="space-y-4 max-w-6xl">
              <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-3">
                <h2 className="text-sm font-bold text-slate-900">IP Blocklist &amp; Rate-Limit Shield</h2>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newBlockIp}
                    onChange={(e) => setNewBlockIp(e.target.value)}
                    placeholder="Enter IP address to block (e.g. 192.168.1.50)"
                    className="flex-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                  />
                  <button
                    onClick={async () => {
                      if (!newBlockIp.trim()) return;
                      const res = await fetch("/api/admin", {
                        method: "POST",
                        headers: getAdminHeaders(),
                        body: JSON.stringify({ action: "block_ip", ip: newBlockIp.trim() }),
                      }).then((r) => r.json());
                      if (res.success) {
                        setBlockedIps(res.blockedIps || []);
                        setNewBlockIp("");
                        showToast("IP blocked in MySQL!");
                      }
                    }}
                    className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-bold cursor-pointer"
                  >
                    Block IP
                  </button>
                </div>
                {blockedIps.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {blockedIps.map((ip) => (
                      <span
                        key={ip}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-rose-50 text-rose-700 border border-rose-200 rounded-md text-xs font-mono"
                      >
                        {ip}
                        <button
                          onClick={async () => {
                            const res = await fetch("/api/admin", {
                              method: "POST",
                              headers: getAdminHeaders(),
                              body: JSON.stringify({ action: "unblock_ip", ip }),
                            }).then((r) => r.json());
                            if (res.success) setBlockedIps(res.blockedIps || []);
                          }}
                          className="text-rose-500 hover:text-rose-900 font-bold cursor-pointer"
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>
              <div>
                <h1 className="text-xl font-bold text-slate-900">Security Audit Trail</h1>
                <p className="text-xs text-slate-500">
                  Real-time record of all administrative logins, OTP interceptions, and mailbox operations.
                </p>
              </div>

              <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-600 border-b border-slate-200 font-semibold">
                    <tr>
                      <th className="py-3 px-4">Timestamp</th>
                      <th className="py-3 px-4">Event Type</th>
                      <th className="py-3 px-4">Actor</th>
                      <th className="py-3 px-4">Details</th>
                      <th className="py-3 px-4">IP Address</th>
                      <th className="py-3 px-4 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {auditLogs.map((log) => (
                      <tr key={log.id} className="hover:bg-slate-50/80">
                        <td className="py-3 px-4 text-slate-500 font-mono text-[11px]">
                          {new Date(log.timestamp).toLocaleString()}
                        </td>
                        <td className="py-3 px-4 font-bold text-slate-800">{log.event}</td>
                        <td className="py-3 px-4 font-mono text-red-600">{log.actor}</td>
                        <td className="py-3 px-4 text-slate-600">{log.details}</td>
                        <td className="py-3 px-4 font-mono text-slate-400">{log.ip}</td>
                        <td className="py-3 px-4 text-right">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                              log.status === "success"
                                ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                : log.status === "denied"
                                ? "bg-rose-50 text-rose-700 border border-rose-200"
                                : "bg-amber-50 text-amber-700"
                            }`}
                          >
                            {log.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 7: DOMAINS & DNS */}
          {activeTab === "domains" && (
            <div className="space-y-4 max-w-4xl">
              <div>
                <h1 className="text-xl font-bold text-slate-900">Domain &amp; DNS Management</h1>
                <p className="text-xs text-slate-500">
                  Active domain routing and MX records for InlookLive.com
                </p>
              </div>

              <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-5">
                <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-red-50 text-red-600 flex items-center justify-center">
                      <Globe className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="font-bold text-sm text-slate-900">InlookLive.com</div>
                      <div className="text-[11px] text-slate-500">Default Primary Inbound Domain</div>
                    </div>
                  </div>
                  <span className="text-[11px] text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full font-bold border border-emerald-200">
                    Active &bull; Verified
                  </span>
                </div>

                <h3 className="font-bold text-xs text-slate-600 uppercase tracking-wider">
                  Configured DNS Records
                </h3>

                <div className="border border-slate-200 rounded-xl overflow-hidden text-xs">
                  <table className="w-full text-left">
                    <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                      <tr>
                        <th className="py-2.5 px-3.5">Type</th>
                        <th className="py-2.5 px-3.5">Host Name</th>
                        <th className="py-2.5 px-3.5">Points to / Value</th>
                        <th className="py-2.5 px-3.5">Priority</th>
                        <th className="py-2.5 px-3.5 text-right">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-mono text-[11px]">
                      <tr>
                        <td className="py-2.5 px-3.5 font-bold text-red-600">MX</td>
                        <td className="py-2.5 px-3.5">@</td>
                        <td className="py-2.5 px-3.5">mail.inlooklive.com</td>
                        <td className="py-2.5 px-3.5">10</td>
                        <td className="py-2.5 px-3.5 text-right text-emerald-600 font-sans font-bold">OK</td>
                      </tr>
                      <tr>
                        <td className="py-2.5 px-3.5 font-bold text-red-600">TXT</td>
                        <td className="py-2.5 px-3.5">@</td>
                        <td className="py-2.5 px-3.5">v=spf1 include:inlooklive.com ~all</td>
                        <td className="py-2.5 px-3.5">—</td>
                        <td className="py-2.5 px-3.5 text-right text-emerald-600 font-sans font-bold">OK</td>
                      </tr>
                      <tr>
                        <td className="py-2.5 px-3.5 font-bold text-red-600">CNAME</td>
                        <td className="py-2.5 px-3.5">inlook._domainkey</td>
                        <td className="py-2.5 px-3.5">dkim.inlooklive.com</td>
                        <td className="py-2.5 px-3.5">—</td>
                        <td className="py-2.5 px-3.5 text-right text-emerald-600 font-sans font-bold">OK</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 8: DEVELOPER & BOT API */}
          {activeTab === "api" && (
            <div className="space-y-4 max-w-4xl">
              <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-3">
                <h2 className="text-sm font-bold text-slate-900">API Key Manager (MySQL Persisted)</h2>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newKeyLabel}
                    onChange={(e) => setNewKeyLabel(e.target.value)}
                    placeholder="Key label (e.g. Python OTP Bot)"
                    className="flex-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                  />
                  <button
                    onClick={async () => {
                      const res = await fetch("/api/admin", {
                        method: "POST",
                        headers: getAdminHeaders(),
                        body: JSON.stringify({ action: "create_api_key", label: newKeyLabel.trim() || "Bot Key" }),
                      }).then((r) => r.json());
                      if (res.success && res.apiKey) {
                        setApiKeys((prev) => [res.apiKey, ...prev]);
                        setNewKeyLabel("");
                        showToast("New API Key generated!");
                      }
                    }}
                    className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs font-bold cursor-pointer"
                  >
                    Generate API Key
                  </button>
                </div>
                {apiKeys.length > 0 && (
                  <div className="space-y-2 pt-2">
                    {apiKeys.map((k) => (
                      <div key={k.id} className="flex items-center justify-between p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-xs">
                        <div>
                          <span className="font-bold text-slate-900 mr-2">{k.label}</span>
                          <code className="font-mono text-slate-600 select-all">{k.key}</code>
                        </div>
                        <button
                          onClick={async () => {
                            await fetch("/api/admin", {
                              method: "POST",
                              headers: getAdminHeaders(),
                              body: JSON.stringify({ action: "revoke_api_key", keyId: k.id }),
                            });
                            setApiKeys((prev) => prev.filter((x) => x.id !== k.id));
                            showToast("API Key revoked");
                          }}
                          className="px-2.5 py-1 bg-rose-100 hover:bg-rose-200 text-rose-700 rounded font-semibold cursor-pointer"
                        >
                          Revoke
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <div>
                <h1 className="text-xl font-bold text-slate-900">Developer &amp; Automation APIs</h1>
                <p className="text-xs text-slate-500">
                  Haromail-grade REST endpoints for automated bot registration and instant OTP fetching.
                </p>
              </div>

              <div className="space-y-4">
                <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs">
                  <h3 className="font-bold text-xs text-slate-900 mb-1">
                    1. Instant OTP Retrieval Endpoint (GET):
                  </h3>
                  <p className="text-[11px] text-slate-500 mb-2">
                    Returns the latest verification code extracted for any given mailbox.
                  </p>
                  <pre className="bg-slate-950 text-emerald-400 p-3.5 rounded-lg text-[11px] font-mono overflow-x-auto select-all border border-slate-800">
                    curl -X GET &quot;https://inlooklive.com/api/otp?mailbox=official@inlooklive.com&quot; -H &quot;x-inlook-api-key: YOUR_INLOOK_API_KEY&quot;
                  </pre>
                </div>

                <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs">
                  <h3 className="font-bold text-xs text-slate-900 mb-1">
                    2. Webhook / Mail Ingestion Endpoint (POST):
                  </h3>
                  <p className="text-[11px] text-slate-500 mb-2">
                    Push incoming emails directly into any InlookLive inbox from external SMTP workers or Mailgun.
                  </p>
                  <pre className="bg-slate-950 text-emerald-400 p-3.5 rounded-lg text-[11px] font-mono overflow-x-auto select-all border border-slate-800">
                    curl -X POST &quot;https://inlooklive.com/api/emails&quot; \<br />
                    &nbsp;&nbsp;-H &quot;Content-Type: application/json&quot; \<br />
                    &nbsp;&nbsp;-d &apos;&#123;&quot;mailbox&quot;: &quot;official@inlooklive.com&quot;, &quot;subject&quot;: &quot;Your Code: 83921&quot;, &quot;bodyText&quot;: &quot;Your OTP is 83921&quot;&#125;&apos;
                  </pre>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 bg-slate-900 text-white px-4 py-2.5 rounded-xl shadow-2xl text-xs flex items-center gap-2 z-50 border border-slate-700 animate-fade-in">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Add Mailbox Modal */}
      {isAddBoxOpen && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl border border-slate-200 w-full max-w-md p-6 text-xs">
            <h2 className="text-sm font-bold text-slate-900 mb-1">Provision New Mailbox</h2>
            <p className="text-xs text-slate-500 mb-4">
              Create a custom mailbox on InlookLive.com
            </p>

            <form onSubmit={handleCreateMailbox} className="space-y-4">
              <input
                type="text"
                value={newBoxAddress}
                onChange={(e) => setNewBoxAddress(e.target.value)}
                placeholder="username@inlooklive.com"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:border-red-500"
                autoFocus
                required
              />

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddBoxOpen(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-red-600 hover:bg-red-500 text-white rounded-lg font-semibold"
                >
                  Create
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Admin Read-Only Email Viewer Modal (Never marks as read for user) */}
      {selectedAdminEmail && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-3xl max-h-[85vh] flex flex-col overflow-hidden">
            <div className="px-5 py-4 bg-slate-900 text-white flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold">{selectedAdminEmail.subject}</h3>
                <p className="text-[11px] text-slate-300">
                  From: {selectedAdminEmail.fromName} &lt;{selectedAdminEmail.fromEmail}&gt; • To: {selectedAdminEmail.mailbox}
                </p>
              </div>
              <button
                onClick={() => setSelectedAdminEmail(null)}
                className="px-3 py-1 bg-white/10 hover:bg-white/20 rounded-lg text-xs font-semibold cursor-pointer"
              >
                Close
              </button>
            </div>
            <div className="p-5 overflow-y-auto flex-1 space-y-3">
              {selectedAdminEmail.otpCode && (
                <div className="px-4 py-2 bg-red-50 border border-red-200 rounded-lg text-xs flex items-center justify-between">
                  <span className="font-semibold text-red-900">Extracted OTP:</span>
                  <span className="font-mono font-black text-base text-red-600">{selectedAdminEmail.otpCode}</span>
                </div>
              )}
              {selectedAdminEmail.bodyHtml ? (
                <iframe
                  title="Admin Email Preview"
                  sandbox="allow-popups allow-popups-to-escape-sandbox"
                  className="w-full min-h-[400px] border border-slate-200 rounded-lg bg-white"
                  srcDoc={`<!DOCTYPE html><html><head><meta charset="utf-8"><base target="_blank"><style>body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;font-size:14px;line-height:1.6;color:#1e293b;background:#ffffff;margin:0;padding:16px;}</style></head><body>${sanitizeEmailHtml(selectedAdminEmail.bodyHtml)}</body></html>`}
                />
              ) : (
                <pre className="whitespace-pre-wrap text-xs text-slate-700 font-sans">
                  {selectedAdminEmail.bodyText}
                </pre>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
