/* ==============================================================
 * Created & Owned by: officialum1
 * Suite: umiskills
 * Project: InlookLive.com (Outlook-Style Webmail Platform)
 * ============================================================== */

import {
  Email,
  Mailbox,
  EmailFolder,
  EmailCategory,
  User,
  SystemStats,
  SystemBroadcast,
  AuditLog,
} from "./types";
import fs from "fs";
import os from "os";
import path from "path";
import {
  isMysqlEnabled,
  upsertSettingMysql,
  insertAuditLogMysql,
  loadAllFromMysql,
  upsertUserMysql,
  upsertMailboxMysql,
  insertEmailMysql,
  deleteEmailMysql,
} from "./mysql-db";

export const PRIMARY_DOMAIN = "inlooklive.com";
const DATA_DIR =
  process.env.INLOOK_DATA_DIR ||
  (process.cwd().includes("hbuilds")
    ? path.join(os.homedir(), ".inlooklive_data")
    : path.join(process.cwd(), "data"));
const STORE_FILE = path.join(DATA_DIR, "mail_store.json");

export function decodeMimeWords(input: string): string {
  if (!input || !input.includes("=?")) return input;
  try {
    return input.replace(
      /=\?([^?]+)\?([QqBb])\?([^?]*)\?=/g,
      (_match, _charset, encoding, encodedText) => {
        if (encoding.toUpperCase() === "B") {
          return Buffer.from(encodedText, "base64").toString("utf8");
        }
        const bytes: number[] = [];
        const str = encodedText.replace(/_/g, " ");
        for (let i = 0; i < str.length; i++) {
          if (str[i] === "=" && /^[0-9A-Fa-f]{2}$/.test(str.slice(i + 1, i + 3))) {
            bytes.push(parseInt(str.slice(i + 1, i + 3), 16));
            i += 2;
          } else {
            bytes.push(str.charCodeAt(i));
          }
        }
        return Buffer.from(bytes).toString("utf8");
      }
    );
  } catch {
    return input;
  }
}

export function extractOtpCode(text: string): string | undefined {
  if (!text) return undefined;
  const cleaned = text
    .replace(/https?:\/\/[^\s"'<>]+/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ");

  const explicitMatch = cleaned.match(
    /(?:verification\s*code|security\s*code|passcode|one[- ]time\s*code|otp|code|pin)[\s:#-]*([0-9]{4,8})\b/i
  );
  if (explicitMatch && explicitMatch[1]) {
    const num = Number(explicitMatch[1]);
    if (!(explicitMatch[1].length === 4 && num >= 1990 && num <= 2035)) {
      return explicitMatch[1];
    }
  }

  const hasOtpContext = /(?:verify|verification|otp|passcode|security\s*code|confirm|sign[- ]?in|log[- ]?in|2fa|one[- ]time|code)/i.test(
    cleaned
  );
  if (!hasOtpContext) return undefined;

  const sixDigit = cleaned.match(/\b([0-9]{6})\b/);
  if (sixDigit && sixDigit[1]) return sixDigit[1];

  return undefined;
}

export function extractVerificationLink(htmlOrText: string): string | undefined {
  if (!htmlOrText) return undefined;
  const linkMatch = htmlOrText.match(/https?:\/\/[^\s"'>]+(?:verify|confirm|activate|token|auth)[^\s"'>]*/i);
  return linkMatch ? linkMatch[0] : undefined;
}

const DEFAULT_USERS: User[] = [
  {
    id: "usr-admin",
    email: "admin@inlooklive.com",
    name: "System Administrator",
    password: "admin",
    role: "admin",
    createdAt: new Date(Date.now() - 30 * 86400000).toISOString(),
    status: "active",
    lastLogin: new Date().toISOString(),
  },
  {
    id: "usr-official",
    email: "official@inlooklive.com",
    name: "Inlook User",
    password: "password123",
    role: "user",
    createdAt: new Date(Date.now() - 14 * 86400000).toISOString(),
    status: "active",
    lastLogin: new Date().toISOString(),
  },
  {
    id: "usr-user1",
    email: "sarah.connor@inlooklive.com",
    name: "Sarah Connor",
    password: "password123",
    role: "user",
    createdAt: new Date(Date.now() - 5 * 86400000).toISOString(),
    status: "active",
    lastLogin: new Date(Date.now() - 7200000).toISOString(),
  },
  {
    id: "usr-user2",
    email: "alex.dev@inlooklive.com",
    name: "Alex Dev",
    password: "password123",
    role: "user",
    createdAt: new Date(Date.now() - 2 * 86400000).toISOString(),
    status: "active",
    lastLogin: new Date(Date.now() - 14400000).toISOString(),
  },
  {
    id: "usr-kashamullen15",
    email: "kashamullen15@inlooklive.com",
    name: "Kasha Mullen",
    password: "qfyesj4512",
    role: "user",
    createdAt: new Date().toISOString(),
    status: "active",
    lastLogin: new Date().toISOString(),
  },
  {
    id: "usr-mavraganis53",
    email: "mavraganistoussiant53@inlooklive.com",
    name: "Mavraganis Toussiant",
    password: "lejkso6566",
    role: "user",
    createdAt: new Date().toISOString(),
    status: "active",
    lastLogin: new Date().toISOString(),
  },
  {
    id: "usr-abedelah6402",
    email: "abedelahlanford6402@inlooklive.com",
    name: "Abedelah Lanford",
    password: "pvtikw6395",
    role: "user",
    createdAt: new Date().toISOString(),
    status: "active",
    lastLogin: new Date().toISOString(),
  },
  {
    id: "usr-joliet61",
    email: "jolietalvarracin61@inlooklive.com",
    name: "Joliet Alvarracin",
    password: "crdqieg8428",
    role: "user",
    createdAt: new Date().toISOString(),
    status: "active",
    lastLogin: new Date().toISOString(),
  },
  {
    id: "usr-spenst27",
    email: "spensthonour27@inlooklive.com",
    name: "Spenst Honour",
    password: "fshvon4697",
    role: "user",
    createdAt: new Date().toISOString(),
    status: "active",
    lastLogin: new Date().toISOString(),
  },
  {
    id: "usr-molinari20",
    email: "molinarijennins20@inlooklive.com",
    name: "Molinari Jennins",
    password: "yzavgmp4188",
    role: "user",
    createdAt: new Date().toISOString(),
    status: "active",
    lastLogin: new Date().toISOString(),
  },
  {
    id: "usr-poplin028",
    email: "poplinjustian028@inlooklive.com",
    name: "Poplin Justian",
    password: "yugzrqc5835",
    role: "user",
    createdAt: new Date().toISOString(),
    status: "active",
    lastLogin: new Date().toISOString(),
  },
  {
    id: "usr-brede235",
    email: "bredesaini235@inlooklive.com",
    name: "Brede Saini",
    password: "dhxspnb1633",
    role: "user",
    createdAt: new Date().toISOString(),
    status: "active",
    lastLogin: new Date().toISOString(),
  },
  {
    id: "usr-lubinsky47",
    email: "lubinskylovelady47@inlooklive.com",
    name: "Lubinsky Lovelady",
    password: "nvffmm2627",
    role: "user",
    createdAt: new Date().toISOString(),
    status: "active",
    lastLogin: new Date().toISOString(),
  },
  {
    id: "usr-legier8115",
    email: "legierdemske8115@inlooklive.com",
    name: "Legier Demske",
    password: "yugrgo8814",
    role: "user",
    createdAt: new Date().toISOString(),
    status: "active",
    lastLogin: new Date().toISOString(),
  },
];

const DEFAULT_MAILBOXES: Mailbox[] = [
  {
    address: "official@inlooklive.com",
    label: "Primary Inbox",
    createdAt: new Date().toISOString(),
  },
  {
    address: "admin@inlooklive.com",
    label: "Admin Headquarters",
    createdAt: new Date(Date.now() - 86400000).toISOString(),
  },
  {
    address: "veronicaanderson334344@outlook.com",
    label: "Connected Outlook (Live)",
    createdAt: new Date().toISOString(),
    isLinked: true,
    provider: "microsoft",
  },
  {
    address: "kashamullen15@inlooklive.com",
    label: "Private Inbox",
    createdAt: new Date().toISOString(),
  },
  {
    address: "kashamullen15@outlook.com",
    label: "Connected Outlook",
    createdAt: new Date().toISOString(),
    isLinked: true,
    provider: "microsoft",
  },
  {
    address: "mavraganistoussiant53@inlooklive.com",
    label: "Private Inbox",
    createdAt: new Date().toISOString(),
  },
  {
    address: "mavraganistoussiant53@outlook.com",
    label: "Connected Outlook",
    createdAt: new Date().toISOString(),
    isLinked: true,
    provider: "microsoft",
  },
  {
    address: "abedelahlanford6402@inlooklive.com",
    label: "Private Inbox",
    createdAt: new Date().toISOString(),
  },
  {
    address: "abedelahlanford6402@outlook.com",
    label: "Connected Outlook",
    createdAt: new Date().toISOString(),
    isLinked: true,
    provider: "microsoft",
  },
  {
    address: "jolietalvarracin61@inlooklive.com",
    label: "Private Inbox",
    createdAt: new Date().toISOString(),
  },
  {
    address: "jolietalvarracin61@outlook.com",
    label: "Connected Outlook",
    createdAt: new Date().toISOString(),
    isLinked: true,
    provider: "microsoft",
  },
  {
    address: "spensthonour27@inlooklive.com",
    label: "Private Inbox",
    createdAt: new Date().toISOString(),
  },
  {
    address: "spensthonour27@outlook.com",
    label: "Connected Outlook",
    createdAt: new Date().toISOString(),
    isLinked: true,
    provider: "microsoft",
  },
  {
    address: "molinarijennins20@inlooklive.com",
    label: "Private Inbox",
    createdAt: new Date().toISOString(),
  },
  {
    address: "molinarijennins20@outlook.com",
    label: "Connected Outlook",
    createdAt: new Date().toISOString(),
    isLinked: true,
    provider: "microsoft",
  },
  {
    address: "poplinjustian028@inlooklive.com",
    label: "Private Inbox",
    createdAt: new Date().toISOString(),
  },
  {
    address: "poplinjustian028@outlook.com",
    label: "Connected Outlook",
    createdAt: new Date().toISOString(),
    isLinked: true,
    provider: "microsoft",
  },
  {
    address: "bredesaini235@inlooklive.com",
    label: "Private Inbox",
    createdAt: new Date().toISOString(),
  },
  {
    address: "bredesaini235@outlook.com",
    label: "Connected Outlook",
    createdAt: new Date().toISOString(),
    isLinked: true,
    provider: "microsoft",
  },
  {
    address: "lubinskylovelady47@inlooklive.com",
    label: "Private Inbox",
    createdAt: new Date().toISOString(),
  },
  {
    address: "lubinskylovelady47@outlook.com",
    label: "Connected Outlook",
    createdAt: new Date().toISOString(),
    isLinked: true,
    provider: "microsoft",
  },
  {
    address: "legierdemske8115@inlooklive.com",
    label: "Private Inbox",
    createdAt: new Date().toISOString(),
  },
  {
    address: "legierdemske8115@outlook.com",
    label: "Connected Outlook",
    createdAt: new Date().toISOString(),
    isLinked: true,
    provider: "microsoft",
  },
];

const INITIAL_EMAILS: Email[] = [];

const INITIAL_AUDIT_LOGS: AuditLog[] = [
  {
    id: "log-1",
    event: "Admin Console Unlock",
    details: "Master administrator console unlocked successfully",
    actor: "admin@inlooklive.com",
    ip: "127.0.0.1",
    timestamp: new Date().toISOString(),
    status: "success",
  },
  {
    id: "log-2",
    event: "OTP Extraction",
    details: "Code 849201 auto-extracted for official@inlooklive.com",
    actor: "Inlook Sentinel Engine",
    ip: "127.0.0.1",
    timestamp: new Date(Date.now() - 300000).toISOString(),
    status: "success",
  },
  {
    id: "log-3",
    event: "Mailbox Provisioned",
    details: "New account registered: alex.dev@inlooklive.com",
    actor: "System Auth Service",
    ip: "127.0.0.1",
    timestamp: new Date(Date.now() - 3600000).toISOString(),
    status: "success",
  },
];

class MailStore {
  private emails: Email[] = [...INITIAL_EMAILS];
  private mailboxes: Mailbox[] = [...DEFAULT_MAILBOXES];
  private users: User[] = [...DEFAULT_USERS];
  private auditLogs: AuditLog[] = [...INITIAL_AUDIT_LOGS];
  private broadcast: SystemBroadcast = {
    active: true,
    message: "🚀 Inlook Sentinel Engine v2.0: High-speed MX ingestion and sub-100ms OTP auto-extraction active for @inlooklive.com",
    type: "info",
    updatedAt: new Date().toISOString(),
  };

  constructor() {
    this.loadFromDisk();
    void this.loadFromMysql();
  }

  private async loadFromMysql() {
    try {
      const data = await loadAllFromMysql();
      if (!data) return;
      if (data.users.length > 0) {
        const map = new Map(this.users.map((u) => [u.email.toLowerCase(), u]));
        for (const u of data.users) map.set(u.email.toLowerCase(), u);
        this.users = Array.from(map.values());
      }
      if (data.mailboxes.length > 0) {
        const map = new Map(this.mailboxes.map((m) => [m.address.toLowerCase(), m]));
        for (const m of data.mailboxes) map.set(m.address.toLowerCase(), m);
        this.mailboxes = Array.from(map.values());
      }
      if (data.emails.length > 0) {
        const map = new Map(this.emails.map((e) => [e.id, e]));
        for (const e of data.emails) map.set(e.id, e);
        this.emails = Array.from(map.values()).sort(
          (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
        );
      }
    } catch {
      // ignore MySQL cold-start errors
    }
  }

  private loadFromDisk() {
    try {
      if (!fs.existsSync(STORE_FILE)) return;
      const raw = JSON.parse(fs.readFileSync(STORE_FILE, "utf-8"));
      if (Array.isArray(raw.emails)) this.emails = raw.emails;
      if (Array.isArray(raw.mailboxes) && raw.mailboxes.length > 0) {
        const existing = new Set(raw.mailboxes.map((m: Mailbox) => m.address.toLowerCase()));
        this.mailboxes = [
          ...raw.mailboxes,
          ...DEFAULT_MAILBOXES.filter((d) => !existing.has(d.address.toLowerCase())),
        ];
      }
      if (Array.isArray(raw.users) && raw.users.length > 0) {
        const existingU = new Set(raw.users.map((u: User) => u.email.toLowerCase()));
        this.users = [
          ...raw.users,
          ...DEFAULT_USERS.filter((d) => !existingU.has(d.email.toLowerCase())),
        ];
      }
    } catch {
      // ignore read errors on cold start
    }
  }

  private saveToDisk() {
    try {
      const dir = path.dirname(STORE_FILE);
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(
        STORE_FILE,
        JSON.stringify({
          emails: this.emails,
          mailboxes: this.mailboxes,
          users: this.users,
        }),
        "utf-8"
      );
    } catch {
      // ignore write errors in read-only environments
    }
  }

  // ---------------- BROADCAST BANNER ----------------
  public getBroadcast(): SystemBroadcast {
    return this.broadcast;
  }

  public setBroadcast(active: boolean, message: string, type: "info" | "warning" | "success" = "info"): SystemBroadcast {
    this.broadcast = {
      active,
      message,
      type,
      updatedAt: new Date().toISOString(),
    };
    upsertSettingMysql("broadcast", this.broadcast).catch(() => {});
    this.addAuditLog("Broadcast Update", `Banner updated: ${message.slice(0, 50)}...`, "admin@inlooklive.com");
    return this.broadcast;
  }

  // ---------------- AUDIT LOGS ----------------
  public getAuditLogs(): AuditLog[] {
    return this.auditLogs.sort(
      (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );
  }

  public addAuditLog(event: string, details: string, actor: string = "System", status: "success" | "warning" | "denied" = "success") {
    this.auditLogs.unshift({
      id: "log-" + Date.now(),
      event,
      details,
      actor,
      ip: "127.0.0.1",
      timestamp: new Date().toISOString(),
      status,
    });
    if (this.auditLogs.length > 100) this.auditLogs.pop();
  }

  // ---------------- BULK MAILBOX GENERATOR ----------------
  public generateBulkMailboxes(count: number = 10, prefix: string = "asset"): { address: string; password: string }[] {
    const generated: { address: string; password: string }[] = [];
    const safeCount = Math.min(Math.max(1, count), 100);

    for (let i = 0; i < safeCount; i++) {
      const randId = Math.floor(100000 + Math.random() * 900000);
      const address = `${prefix.toLowerCase().trim()}_${randId}@${PRIMARY_DOMAIN}`;
      const password = `pass_${Math.random().toString(36).substring(2, 9)}`;

      this.createMailbox(address);
      this.registerUser(prefix, address, password);

      generated.push({ address, password });
    }

    this.addAuditLog("Bulk Mailbox Generation", `Generated ${safeCount} bulk mailboxes with prefix '${prefix}'`, "admin@inlooklive.com");
    return generated;
  }

  // ---------------- PURGE TOOL ----------------
  public purgeEmails(type: "trash" | "old_otps" | "all"): { deletedCount: number } {
    let initialCount = this.emails.length;

    if (type === "trash") {
      this.emails = this.emails.filter((e) => e.folder !== "trash" && e.folder !== "junk");
    } else if (type === "old_otps") {
      const oneHourAgo = Date.now() - 3600000;
      this.emails = this.emails.filter(
        (e) => !(e.otpCode && new Date(e.date).getTime() < oneHourAgo)
      );
    } else if (type === "all") {
      this.emails = [];
    }

    const deletedCount = initialCount - this.emails.length;
    this.addAuditLog("Storage Purge", `Purged ${deletedCount} emails (Type: ${type})`, "admin@inlooklive.com");
    return { deletedCount };
  }

  // ---------------- USER MANAGEMENT ----------------
  public getUsers(): User[] {
    return this.users.map(({ password, ...rest }) => rest as User);
  }

  public authenticate(email: string, pass: string): User | null {
    const user = this.users.find(
      (u) => u.email.toLowerCase() === email.toLowerCase().trim()
    );
    if (!user) {
      this.addAuditLog("Failed Authentication", `Failed login attempt for: ${email}`, email, "denied");
      return null;
    }
    if (user.password && user.password !== pass) {
      this.addAuditLog("Failed Authentication", `Invalid password for: ${email}`, email, "denied");
      return null;
    }
    user.lastLogin = new Date().toISOString();
    this.addAuditLog("User Login", `Successful sign in for: ${email}`, email, "success");
    const { password, ...safeUser } = user;
    return safeUser as User;
  }

  public registerUser(name: string, email: string, pass: string): { user?: User; error?: string } {
    let finalEmail = email.toLowerCase().trim();
    if (!finalEmail.includes("@")) {
      finalEmail = `${finalEmail}@${PRIMARY_DOMAIN}`;
    }

    const existing = this.users.find((u) => u.email.toLowerCase() === finalEmail);
    if (existing) {
      return { error: "An account with this email address already exists." };
    }

    const newUser: User = {
      id: "usr-" + Date.now(),
      email: finalEmail,
      name: name.trim() || finalEmail.split("@")[0],
      password: pass,
      role: "user", // Strictly user role for all registrations to prevent privilege escalation
      createdAt: new Date().toISOString(),
      status: "active",
      lastLogin: new Date().toISOString(),
    };

    this.users.unshift(newUser);
    this.createMailbox(finalEmail);
    this.addAuditLog("User Registered", `Registered new account: ${finalEmail}`, finalEmail, "success");
    this.saveToDisk();
    void upsertUserMysql(newUser).catch(() => {});

    const { password, ...safeUser } = newUser;
    return { user: safeUser as User };
  }

  public updateUserStatus(userId: string, status: "active" | "suspended"): boolean {
    const user = this.users.find((u) => u.id === userId);
    if (!user) return false;
    user.status = status;
    upsertUserMysql(user).catch(() => {});
    this.addAuditLog("User Status Change", `User ${user.email} changed to ${status}`, "admin@inlooklive.com");
    return true;
  }

  public resetUserPassword(userId: string, newPassword: string): boolean {
    const user = this.users.find((u) => u.id === userId);
    if (!user) return false;
    user.password = newPassword;
    upsertUserMysql(user).catch(() => {});
    this.addAuditLog("User Password Reset", `Password reset for ${user.email}`, "admin@inlooklive.com");
    return true;
  }

  public deleteUser(userId: string): boolean {
    const user = this.users.find((u) => u.id === userId);
    if (!user) return false;
    this.users = this.users.filter((u) => u.id !== userId);
    this.mailboxes = this.mailboxes.filter((m) => m.address.toLowerCase() !== user.email.toLowerCase());
    this.addAuditLog("User Deletion", `User ${user.email} deleted`, "admin@inlooklive.com");
    return true;
  }

  // ---------------- SYSTEM TELEMETRY ----------------
  public getSystemStats(): SystemStats {
    const totalOtps = this.emails.filter((e) => !!e.otpCode).length;
    return {
      totalUsers: this.users.length,
      totalMailboxes: this.mailboxes.length,
      totalEmails: this.emails.length,
      totalOtps,
      activeToday: this.users.filter((u) => u.status === "active").length,
    };
  }

  public getAllEmails(): Email[] {
    return this.emails.sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
    );
  }

  // ---------------- MAILBOX OPERATIONS ----------------
  public getMailboxes(): Mailbox[] {
    return this.mailboxes;
  }

  public createMailbox(address?: string, ownerEmail?: string): Mailbox {
    const firstNames = ["alex", "sara", "liam", "maya", "noah", "emma", "ethan", "lucas"];
    const lastNames = ["carter", "miller", "walker", "brooks", "bennett", "foster", "parker", "reed"];
    const randHandle = `${firstNames[Math.floor(Math.random() * firstNames.length)]}.${lastNames[Math.floor(Math.random() * lastNames.length)]}${Math.floor(10 + Math.random() * 89)}`;
    const finalAddress = address && address.trim() !== ""
      ? (address.includes("@") ? address.trim().toLowerCase() : `${address.trim().toLowerCase()}@${PRIMARY_DOMAIN}`)
      : `${randHandle}@${PRIMARY_DOMAIN}`;

    const existing = this.mailboxes.find(
      (m) => m.address.toLowerCase() === finalAddress.toLowerCase()
    );
    if (existing) {
      if (ownerEmail && !existing.ownerEmail) {
        existing.ownerEmail = ownerEmail.toLowerCase().trim();
      }
      return existing;
    }

    const newBox: Mailbox = {
      address: finalAddress,
      label: "Custom Private Inbox",
      createdAt: new Date().toISOString(),
      isCustom: true,
      ...(ownerEmail ? { ownerEmail: ownerEmail.toLowerCase().trim() } : {}),
    };
    this.mailboxes.unshift(newBox);
    void upsertMailboxMysql(newBox).catch(() => {});
    return newBox;
  }

  public deleteMailbox(address: string): boolean {
    const initialLen = this.mailboxes.length;
    this.mailboxes = this.mailboxes.filter(
      (m) => m.address.toLowerCase() !== address.toLowerCase()
    );
    this.emails = this.emails.filter(
      (e) => e.mailbox.toLowerCase() !== address.toLowerCase()
    );
    this.addAuditLog("Mailbox Deleted", `Mailbox ${address} removed with all messages`, "admin@inlooklive.com");
    return this.mailboxes.length < initialLen;
  }

  // ---------------- EMAIL OPERATIONS ----------------
  public getEmails(
    mailbox?: string,
    folder: EmailFolder = "inbox",
    category?: EmailCategory
  ): Email[] {
    let result = this.emails;

    if (mailbox && mailbox !== "all") {
      result = result.filter(
        (e) => e.mailbox.toLowerCase() === mailbox.toLowerCase()
      );
    }

    if (folder === "flagged") {
      result = result.filter((e) => e.flagged);
    } else {
      result = result.filter((e) => e.folder === folder);
    }

    if (folder === "inbox" && category) {
      result = result.filter((e) => e.category === category);
    }

    return result.sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      return new Date(b.date).getTime() - new Date(a.date).getTime();
    });
  }

  public getEmailById(id: string): Email | undefined {
    return this.emails.find((e) => e.id === id);
  }

  public addEmail(data: Partial<Email>): Email {
    // Deduplication check: Prevent re-adding identical real emails on polling sync
    if (data.mailbox && data.subject && data.date) {
      const existing = this.emails.find(
        (e) =>
          e.mailbox.toLowerCase() === data.mailbox!.toLowerCase() &&
          e.subject === data.subject &&
          e.date === data.date
      );
      if (existing) {
        return existing;
      }
    }

    const plainFromHtml = (data.bodyHtml || "")
      .replace(/<style[\s\S]*?<\/style>/gi, " ")
      .replace(/<script[\s\S]*?<\/script>/gi, " ")
      .replace(/#[0-9a-fA-F]{3,8}\b/g, " ")
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ");
    const detectedOtp =
      data.otpCode ||
      extractOtpCode(data.subject || "") ||
      extractOtpCode(data.bodyText || "") ||
      extractOtpCode(plainFromHtml);
    const detectedLink = data.verificationLink || extractVerificationLink((data.bodyHtml || "") + " " + (data.bodyText || ""));

    const newEmail: Email = {
      id: "mail-" + Date.now() + "-" + Math.random().toString(36).substring(2, 7),
      mailbox: data.mailbox || `official@${PRIMARY_DOMAIN}`,
      fromName: data.fromName || "Unknown Sender",
      fromEmail: data.fromEmail || "sender@external.com",
      toEmail: data.toEmail || data.mailbox || `official@${PRIMARY_DOMAIN}`,
      subject: data.subject || "No Subject",
      preview: data.preview || (data.bodyText || "").slice(0, 120) || "No preview content",
      bodyHtml: data.bodyHtml || `<p>${data.bodyText || ""}</p>`,
      bodyText: data.bodyText || "",
      date: data.date || new Date().toISOString(),
      unread: data.unread !== undefined ? data.unread : true,
      flagged: !!data.flagged,
      pinned: !!data.pinned,
      folder: data.folder || "inbox",
      category: data.category || "focused",
      otpCode: detectedOtp,
      verificationLink: detectedLink,
      attachments: data.attachments || [],
    };

    this.emails.unshift(newEmail);

    const boxExists = this.mailboxes.some(
      (m) => m.address.toLowerCase() === newEmail.mailbox.toLowerCase()
    );
    if (!boxExists) {
      this.mailboxes.unshift({
        address: newEmail.mailbox.toLowerCase(),
        label: "Incoming Auto-created",
        createdAt: new Date().toISOString(),
      });
    }

    if (detectedOtp) {
      this.addAuditLog("OTP Intercepted", `OTP [${detectedOtp}] extracted for ${newEmail.mailbox}`, newEmail.fromName, "success");
    }

    this.saveToDisk();
    void insertEmailMysql(newEmail).catch(() => {});
    return newEmail;
  }

  public markAsRead(id: string, unread: boolean = false): boolean {
    const email = this.emails.find((e) => e.id === id);
    if (!email) return false;
    email.unread = unread;
    return true;
  }

  public toggleFlag(id: string): boolean {
    const email = this.emails.find((e) => e.id === id);
    if (!email) return false;
    email.flagged = !email.flagged;
    return true;
  }

  public togglePin(id: string): boolean {
    const email = this.emails.find((e) => e.id === id);
    if (!email) return false;
    email.pinned = !email.pinned;
    return true;
  }

  public moveToFolder(id: string, folder: EmailFolder): boolean {
    const email = this.emails.find((e) => e.id === id);
    if (!email) return false;
    email.folder = folder;
    return true;
  }

  public deleteEmail(id: string): boolean {
    const email = this.emails.find((e) => e.id === id);
    if (!email) return false;
    if (email.folder !== "trash") {
      email.folder = "trash";
      void insertEmailMysql(email).catch(() => {});
      return true;
    }
    this.emails = this.emails.filter((e) => e.id !== id);
    void deleteEmailMysql(id).catch(() => {});
    return true;
  }

  public getLatestOtp(mailbox: string): { otp?: string; email?: Email } | null {
    const boxEmails = this.emails.filter(
      (e) => e.mailbox.toLowerCase() === mailbox.toLowerCase() && e.otpCode
    );
    if (boxEmails.length === 0) return null;
    const latest = boxEmails.sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
    )[0];
    return { otp: latest.otpCode, email: latest };
  }
}

declare global {
  var __inlook_mail_store__: MailStore | undefined;
}

export const mailStore: MailStore =
  globalThis.__inlook_mail_store__ || (globalThis.__inlook_mail_store__ = new MailStore());
