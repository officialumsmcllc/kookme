/* ==============================================================
 * Created & Owned by: officialum1
 * Suite: umiskills
 * Project: InlookLive.com (Hardened Mail Store & Ownership Layer)
 * ============================================================== */

import fs from "fs";
import os from "os";
import path from "path";
import crypto from "crypto";
import {
  Email,
  EmailSummary,
  Mailbox,
  EmailFolder,
  EmailCategory,
  User,
  SystemStats,
  SystemBroadcast,
  AuditLog,
} from "./types";
import {
  hashPassword,
  verifyPassword,
  isPasswordHashed,
  redactSensitiveText,
  normalizeDomainEmail,
  encryptSecret,
  decryptSecret,
  sha256Hex,
} from "./security";
import { verifyMfaTotp, consumeRecoveryCode } from "./mfa";
import { revokeAllUserSessions } from "./auth-session";
import { deleteLinkedAccountsForOwner } from "./hotmail-sync";
import {
  isMysqlEnabled,
  upsertSettingMysql,
  insertAuditLogMysql,
  loadAllFromMysql,
  loadAuditLogsMysql,
  getSettingMysql,
  upsertUserMysql,
  updateUserPasswordMysql,
  consumeMfaRecoveryCodeMysql,
  deleteUserMysql,
  upsertMailboxMysql,
  deleteMailboxMysql,
  insertEmailMysql,
  deleteEmailMysql,
  purgeEmailsMysql,
} from "./mysql-db";

export const PRIMARY_DOMAIN = "inlooklive.com";
const DEFAULT_OTP_MAX_AGE_MS = 15 * 60 * 1000; // 15 minutes

function getDataDir(): string {
  if (process.env.INLOOK_DATA_DIR) return process.env.INLOOK_DATA_DIR;
  return process.cwd().includes("hbuilds")
    ? path.join(os.homedir(), ".inlooklive_data")
    : path.join(process.cwd(), "data");
}

function getStoreFile(): string {
  return path.join(getDataDir(), "mail_store.json");
}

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
  if (!linkMatch) return undefined;
  try {
    const parsed = new URL(linkMatch[0]);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return undefined;
    return parsed.toString();
  } catch {
    return undefined;
  }
}

function buildInitialUsers(): User[] {
  const bootstrapAdminPass = (process.env.INITIAL_ADMIN_PASSWORD || "").trim();
  const bootstrapAdminEmail = (process.env.INITIAL_ADMIN_EMAIL || `admin@${PRIMARY_DOMAIN}`)
    .trim()
    .toLowerCase();
  if (!bootstrapAdminPass) return [];
  return [
    {
      id: "usr-admin",
      email: bootstrapAdminEmail,
      name: "System Administrator",
      password: hashPassword(bootstrapAdminPass),
      role: "admin",
      createdAt: new Date().toISOString(),
      status: "active",
    },
  ];
}

export interface EmailQueryOptions {
  mailbox?: string;
  folder?: EmailFolder;
  category?: EmailCategory;
  limit?: number;
  offset?: number;
  includeBody?: boolean;
}

export class MailStore {
  private emails: Email[] = [];
  private mailboxes: Mailbox[] = [];
  private users: User[] = [];
  private auditLogs: AuditLog[] = [];
  private broadcast: SystemBroadcast = {
    active: false,
    message: "",
    type: "info",
    updatedAt: new Date().toISOString(),
  };
  private readyPromise: Promise<void>;
  private diskHealthy = true;
  private lastStorageError: string | null = null;
  private mfaLocks: Map<string, Promise<unknown>> = new Map();

  constructor() {
    this.loadFromDisk();
    this.readyPromise = this.loadFromMysql();
  }

  public async ensureReady(): Promise<void> {
    await this.readyPromise;
  }

  public getStorageHealth(): { diskHealthy: boolean; mysqlEnabled: boolean; lastError: string | null } {
    return {
      diskHealthy: this.diskHealthy,
      mysqlEnabled: isMysqlEnabled(),
      lastError: this.lastStorageError,
    };
  }

  private async loadFromMysql(): Promise<void> {
    if (!isMysqlEnabled()) return;
    try {
      const data = await loadAllFromMysql();
      if (!data) return;
      // MySQL is authoritative when enabled
      this.users = data.users;
      this.mailboxes = data.mailboxes;
      this.emails = data.emails.sort(
        (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
      );
      const savedBroadcast = await getSettingMysql<SystemBroadcast>("broadcast");
      if (savedBroadcast && typeof savedBroadcast.active === "boolean") {
        this.broadcast = savedBroadcast;
      }
      const dbLogs = await loadAuditLogsMysql();
      if (dbLogs.length > 0) {
        this.auditLogs = dbLogs.map((l) => ({
          id: l.id,
          event: l.action,
          details: redactSensitiveText(l.details),
          actor: l.actor,
          ip: l.ip || "direct",
          timestamp: l.timestamp,
          status: (l.status as AuditLog["status"]) || "success",
        }));
      }
      this.lastStorageError = null;
    } catch (err) {
      this.lastStorageError = err instanceof Error ? err.message : "MySQL load failed";
    }
  }

  private loadFromDisk(): void {
    const storeFile = getStoreFile();
    try {
      if (!fs.existsSync(storeFile)) {
        // Fresh store: no hardcoded plaintext seeds
        this.users = buildInitialUsers();
        this.mailboxes = this.users.map((u) => ({
          address: u.email,
          label: "Primary Inbox",
          createdAt: u.createdAt,
          ownerEmail: u.email,
          ownerUserId: u.id,
        }));
        this.emails = [];
        this.auditLogs = [];
        return;
      }
      const raw = JSON.parse(fs.readFileSync(storeFile, "utf-8"));
      // Do NOT re-merge defaults on load so deletions stay deleted!
      this.emails = Array.isArray(raw.emails) ? raw.emails : [];
      this.mailboxes = Array.isArray(raw.mailboxes) ? raw.mailboxes : [];
      this.users = Array.isArray(raw.users) ? raw.users : [];
      this.auditLogs = Array.isArray(raw.auditLogs) ? raw.auditLogs : [];
      if (raw.broadcast && typeof raw.broadcast.active === "boolean") {
        this.broadcast = raw.broadcast;
      }
      this.diskHealthy = true;
      this.lastStorageError = null;
    } catch (err) {
      this.diskHealthy = false;
      this.lastStorageError = err instanceof Error ? err.message : "Disk load failed";
    }
  }

  /**
   * Writes snapshot atomically (temp file + rename).
   * Throws explicitly on failure so callers never report false success.
   */
  private saveToDisk(): void {
    const storeFile = getStoreFile();
    try {
      const dir = path.dirname(storeFile);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      const tmpFile = `${storeFile}.tmp-${process.pid}-${Date.now()}`;
      const payload = JSON.stringify({
        emails: this.emails,
        mailboxes: this.mailboxes,
        users: this.users,
        auditLogs: this.auditLogs,
        broadcast: this.broadcast,
      });
      fs.writeFileSync(tmpFile, payload, "utf-8");
      fs.renameSync(tmpFile, storeFile);
      this.diskHealthy = true;
      this.lastStorageError = null;
    } catch (err) {
      this.diskHealthy = false;
      const msg = err instanceof Error ? err.message : "Disk write failed";
      this.lastStorageError = msg;
      throw new Error(`Storage write failed: ${msg}`);
    }
  }

  private async persistSnapshot(): Promise<void> {
    if (!isMysqlEnabled()) {
      this.saveToDisk();
      return;
    }
    // When MySQL is enabled, also keep disk snapshot best-effort only if local mode
    try {
      this.saveToDisk();
    } catch {
      // MySQL is primary when enabled
    }
  }

  // ---------------- OWNERSHIP CHECK ----------------
  public canAccessMailbox(
    actor: { userId?: string; email?: string; role?: "user" | "admin" },
    mailboxAddress: string
  ): boolean {
    const target = (mailboxAddress || "").trim().toLowerCase();
    if (!target || !target.includes("@")) return false;
    if (actor.role === "admin") return true;
    const actorEmail = (actor.email || "").trim().toLowerCase();
    const actorUserId = (actor.userId || "").trim();
    if (!actorEmail && !actorUserId) return false;

    // Exact email match (never local-part-only cross-domain match!)
    if (actorEmail && target === actorEmail) return true;

    const box = this.mailboxes.find((m) => m.address.toLowerCase() === target);
    if (!box) return false;
    if (actorUserId && box.ownerUserId && box.ownerUserId === actorUserId) return true;
    if (actorEmail && box.ownerEmail && box.ownerEmail.toLowerCase() === actorEmail) return true;
    return false;
  }

  // ---------------- BROADCAST BANNER ----------------
  public getBroadcast(): SystemBroadcast {
    return this.broadcast;
  }

  public async setBroadcast(
    active: boolean,
    message: string,
    type: "info" | "warning" | "success" = "info",
    actor: string = "admin"
  ): Promise<SystemBroadcast> {
    const next: SystemBroadcast = {
      active: Boolean(active),
      message: String(message || "").slice(0, 500),
      type,
      updatedAt: new Date().toISOString(),
    };
    const prev = this.broadcast;
    this.broadcast = next;
    try {
      if (isMysqlEnabled()) {
        await upsertSettingMysql("broadcast", next);
      }
      await this.persistSnapshot();
      await this.addAuditLog(
        "Broadcast Update",
        `Banner updated (active=${next.active}): ${next.message.slice(0, 80)}`,
        actor,
        "success"
      );
      return next;
    } catch (err) {
      this.broadcast = prev;
      throw err;
    }
  }

  // ---------------- AUDIT LOGS ----------------
  public getAuditLogs(): AuditLog[] {
    return [...this.auditLogs].sort(
      (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );
  }

  public async addAuditLog(
    event: string,
    details: string,
    actor: string = "system",
    status: "success" | "warning" | "denied" = "success",
    ip: string = "direct"
  ): Promise<void> {
    const entry: AuditLog = {
      id: `log-${Date.now()}-${crypto.randomBytes(3).toString("hex")}`,
      event,
      details: redactSensitiveText(details),
      actor,
      ip,
      timestamp: new Date().toISOString(),
      status,
    };
    this.auditLogs.unshift(entry);
    if (this.auditLogs.length > 200) this.auditLogs.length = 200;
    try {
      if (isMysqlEnabled()) {
        await insertAuditLogMysql({
          id: entry.id,
          action: entry.event,
          details: entry.details,
          actor: entry.actor,
          ip: entry.ip,
          status: entry.status,
          timestamp: entry.timestamp,
        });
      }
      await this.persistSnapshot();
    } catch {
      // Do not break callers if audit persistence fails
    }
  }

  // ---------------- PURGE TOOL ----------------
  public async purgeEmails(
    type: "trash" | "old_otps" | "all",
    actor: string = "admin"
  ): Promise<{ deletedCount: number }> {
    const prev = this.emails;
    const initialCount = this.emails.length;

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
    try {
      if (isMysqlEnabled()) {
        await purgeEmailsMysql(type);
      }
      await this.persistSnapshot();
    } catch (err) {
      this.emails = prev;
      throw err;
    }

    await this.addAuditLog("Storage Purge", `Purged ${deletedCount} emails (type=${type})`, actor, "success");
    return { deletedCount };
  }

  // ---------------- USER MANAGEMENT ----------------
  public getUsers(): User[] {
    return this.users.map((u) => this.stripSensitiveUserFields(u));
  }

  private stripSensitiveUserFields(user: User): User {
    const {
      password: _p,
      mfaSecretEnc: _ms,
      mfaRecoveryHashes: _mr,
      mfaPendingSecretEnc: _mps,
      mfaPendingRecoveryHashes: _mpr,
      ...safe
    } = user;
    void _p;
    void _ms;
    void _mr;
    void _mps;
    void _mpr;
    return safe as User;
  }

  public getUserById(userId: string): User | undefined {
    const user = this.users.find((u) => u.id === userId);
    return user ? this.stripSensitiveUserFields(user) : undefined;
  }

  public getUserByEmail(email: string): User | undefined {
    const target = email.trim().toLowerCase();
    const user = this.users.find((u) => u.email.toLowerCase() === target);
    return user ? this.stripSensitiveUserFields(user) : undefined;
  }

  public async setPendingAdminMfa(
    userId: string,
    secret: string,
    recoveryCodeHashes: string[]
  ): Promise<boolean> {
    const user = this.users.find((u) => u.id === userId);
    if (!user || user.role !== "admin") return false;
    user.mfaPendingSecretEnc = encryptSecret(secret);
    user.mfaPendingRecoveryHashes = recoveryCodeHashes;
    await this.persistSnapshot();
    return true;
  }

  public async enableAdminMfa(userId: string, totpToken: string): Promise<{ ok: boolean; error?: string }> {
    const user = this.users.find((u) => u.id === userId);
    if (!user || user.role !== "admin") return { ok: false, error: "Admin account not found." };
    if (!user.mfaPendingSecretEnc) return { ok: false, error: "No pending MFA enrollment found." };
    const secret = decryptSecret(user.mfaPendingSecretEnc);
    if (!secret || !verifyMfaTotp(secret, totpToken)) {
      return { ok: false, error: "Invalid verification code." };
    }
    user.mfaEnabled = true;
    user.mfaSecretEnc = user.mfaPendingSecretEnc;
    user.mfaRecoveryHashes = user.mfaPendingRecoveryHashes || [];
    user.mfaPendingSecretEnc = undefined;
    user.mfaPendingRecoveryHashes = undefined;
    if (isMysqlEnabled()) {
      await upsertUserMysql(user);
    }
    await this.persistSnapshot();
    await this.addAuditLog("Admin MFA Enabled", `TOTP MFA enabled for ${user.email}`, user.email, "success");
    return { ok: true };
  }

  public async disableAdminMfa(userId: string, actor: string): Promise<boolean> {
    const user = this.users.find((u) => u.id === userId);
    if (!user) return false;
    user.mfaEnabled = false;
    user.mfaSecretEnc = undefined;
    user.mfaRecoveryHashes = undefined;
    user.mfaPendingSecretEnc = undefined;
    user.mfaPendingRecoveryHashes = undefined;
    if (isMysqlEnabled()) {
      await upsertUserMysql(user);
    }
    await this.persistSnapshot();
    await this.addAuditLog("Admin MFA Disabled", `TOTP MFA disabled for ${user.email}`, actor, "warning");
    return true;
  }

  /**
   * Verifies an admin TOTP code or consumes a single-use recovery code atomically and durably.
   * Serializes concurrent calls per user, awaits MySQL row-locked update or atomic disk write,
   * and DENIES on any persistence failure (fail closed).
   */
  public async verifyAdminMfaCode(userId: string, code: string): Promise<boolean> {
    const prevLock = this.mfaLocks.get(userId) || Promise.resolve();
    const run = prevLock
      .catch(() => {})
      .then(async (): Promise<boolean> => {
        const user = this.users.find((u) => u.id === userId);
        if (!user || !user.mfaEnabled) return true;
        const secret = decryptSecret(user.mfaSecretEnc);
        if (!secret) return false;
        if (verifyMfaTotp(secret, code)) return true;

        const normalizedCode = (code || "").trim().toUpperCase();
        if (!normalizedCode) return false;

        const prevHashes = user.mfaRecoveryHashes ? [...user.mfaRecoveryHashes] : [];
        const rec = consumeRecoveryCode(prevHashes, normalizedCode);
        if (!rec.valid) return false;

        try {
          if (isMysqlEnabled()) {
            const dbRes = await consumeMfaRecoveryCodeMysql(userId, sha256Hex(normalizedCode));
            if (!dbRes.ok) return false;
            user.mfaRecoveryHashes = dbRes.remainingHashes || rec.remainingHashes;
          } else {
            user.mfaRecoveryHashes = rec.remainingHashes;
          }
          await this.persistSnapshot();
          return true;
        } catch {
          // Roll back in-memory state and fail closed on any write failure
          user.mfaRecoveryHashes = prevHashes;
          return false;
        }
      });

    this.mfaLocks.set(userId, run);
    try {
      return await run;
    } finally {
      if (this.mfaLocks.get(userId) === run) {
        this.mfaLocks.delete(userId);
      }
    }
  }

  public isUserMfaEnabled(userId: string): boolean {
    const user = this.users.find((u) => u.id === userId);
    return Boolean(user?.mfaEnabled);
  }

  public authenticate(email: string, pass: string, ip: string = "direct"): { user?: User; error?: string; status?: number } {
    const normalized = (email || "").trim().toLowerCase();
    if (!normalized || !pass) {
      return { error: "Email and password are required.", status: 400 };
    }
    const user = this.users.find((u) => u.email.toLowerCase() === normalized);
    if (!user) {
      void this.addAuditLog("Failed Authentication", `Failed login for: ${normalized}`, normalized, "denied", ip);
      return { error: "Invalid email or password.", status: 401 };
    }
    if (!user.password || !isPasswordHashed(user.password)) {
      void this.addAuditLog(
        "Legacy Credential Rejected",
        `Account requires secure password reset before sign-in: ${normalized}`,
        normalized,
        "denied",
        ip
      );
      return {
        error: "Password reset required for this legacy account. Contact an administrator.",
        status: 401,
      };
    }
    if (!verifyPassword(pass, user.password)) {
      void this.addAuditLog("Failed Authentication", `Invalid password for: ${normalized}`, normalized, "denied", ip);
      return { error: "Invalid email or password.", status: 401 };
    }
    if (user.status === "suspended") {
      void this.addAuditLog("Suspended Login Blocked", `Suspended user attempted login: ${normalized}`, normalized, "denied", ip);
      return { error: "This account has been suspended by an administrator.", status: 403 };
    }
    user.lastLogin = new Date().toISOString();
    try {
      this.saveToDisk();
    } catch {
      // login should still succeed if only lastLogin disk write fails
    }
    if (isMysqlEnabled()) {
      void upsertUserMysql(user).catch(() => {});
    }
    void this.addAuditLog("User Login", `Successful sign in for: ${normalized}`, normalized, "success", ip);
    const { password: _unused, ...safeUser } = user;
    void _unused;
    return { user: safeUser as User };
  }

  public async registerUser(
    name: string,
    email: string,
    pass: string,
    options?: { allowExternal?: boolean }
  ): Promise<{ user?: User; error?: string; status?: number }> {
    if (!pass || pass.length < 8) {
      return { error: "Password must be at least 8 characters long.", status: 400 };
    }

    let finalEmail: string;
    if (options?.allowExternal) {
      finalEmail = (email || "").trim().toLowerCase();
      if (!finalEmail.includes("@")) {
        return { error: "Valid email address is required.", status: 400 };
      }
    } else {
      const normalized = normalizeDomainEmail(email, PRIMARY_DOMAIN);
      if (normalized.error || !normalized.email) {
        return { error: normalized.error || "Invalid email handle.", status: 400 };
      }
      finalEmail = normalized.email;
    }

    const existing = this.users.find((u) => u.email.toLowerCase() === finalEmail);
    if (existing) {
      return { error: "An account with this email address already exists.", status: 409 };
    }

    const newUser: User = {
      id: `usr-${Date.now()}-${crypto.randomBytes(3).toString("hex")}`,
      email: finalEmail,
      name: (name || "").trim() || finalEmail.split("@")[0],
      password: hashPassword(pass),
      role: "user",
      createdAt: new Date().toISOString(),
      status: "active",
      lastLogin: new Date().toISOString(),
    };

    const prevUsers = this.users;
    this.users = [newUser, ...this.users];
    try {
      if (isMysqlEnabled()) {
        await upsertUserMysql(newUser);
      }
      await this.createMailbox(finalEmail, finalEmail, newUser.id);
      await this.persistSnapshot();
    } catch (err) {
      this.users = prevUsers;
      throw err;
    }

    await this.addAuditLog("User Registered", `Registered new account: ${finalEmail}`, finalEmail, "success");
    const { password: _unused, ...safeUser } = newUser;
    void _unused;
    return { user: safeUser as User };
  }

  public async updateUserStatus(
    userId: string,
    status: "active" | "suspended",
    actor: string = "admin"
  ): Promise<boolean> {
    const user = this.users.find((u) => u.id === userId);
    if (!user) return false;
    const prevStatus = user.status;
    user.status = status;
    try {
      if (isMysqlEnabled()) {
        await upsertUserMysql(user);
      }
      await this.persistSnapshot();
    } catch (err) {
      user.status = prevStatus;
      throw err;
    }
    await this.addAuditLog("User Status Change", `User ${user.email} changed to ${status}`, actor, "success");
    return true;
  }

  public async resetUserPassword(
    userId: string,
    newPassword: string,
    actor: string = "admin"
  ): Promise<boolean> {
    const user = this.users.find((u) => u.id === userId);
    if (!user) return false;
    const prevHash = user.password;
    const nextHash = hashPassword(newPassword);
    user.password = nextHash;
    try {
      if (isMysqlEnabled()) {
        await updateUserPasswordMysql(user.id, nextHash);
      }
      await this.persistSnapshot();
    } catch (err) {
      user.password = prevHash;
      throw err;
    }
    await this.addAuditLog("User Password Reset", `Password reset for ${user.email}`, actor, "success");
    return true;
  }

  public async deleteUser(userId: string, actor: string = "admin"): Promise<boolean> {
    const user = this.users.find((u) => u.id === userId);
    if (!user) return false;
    const prevUsers = this.users;
    const prevMailboxes = this.mailboxes;
    const prevEmails = this.emails;
    const targetEmail = user.email.toLowerCase();

    // Collect primary AND ALL secondary owned mailbox addresses
    const ownedAddresses = new Set<string>([targetEmail]);
    for (const m of this.mailboxes) {
      if (m.ownerUserId === userId || m.ownerEmail?.toLowerCase() === targetEmail) {
        ownedAddresses.add(m.address.toLowerCase());
      }
    }
    const addressList = Array.from(ownedAddresses);

    this.users = this.users.filter((u) => u.id !== userId);
    this.mailboxes = this.mailboxes.filter((m) => !ownedAddresses.has(m.address.toLowerCase()));
    this.emails = this.emails.filter((e) => !ownedAddresses.has(e.mailbox.toLowerCase()));

    try {
      if (isMysqlEnabled()) {
        await deleteUserMysql(userId, targetEmail, addressList);
      }
      await this.persistSnapshot();
      await deleteLinkedAccountsForOwner(addressList, userId, targetEmail);
      revokeAllUserSessions(userId);
    } catch (err) {
      this.users = prevUsers;
      this.mailboxes = prevMailboxes;
      this.emails = prevEmails;
      throw err;
    }

    await this.addAuditLog(
      "User Deletion",
      `User ${user.email}, ${addressList.length} mailbox(es), linked records, and sessions deleted`,
      actor,
      "success"
    );
    return true;
  }

  // ---------------- SYSTEM TELEMETRY ----------------
  public getSystemStats(): SystemStats {
    const totalOtps = this.emails.filter((e) => Boolean(e.otpCode) && e.folder !== "trash").length;
    const dayAgo = Date.now() - 24 * 60 * 60 * 1000;
    const hasLoginTimestamps = this.users.some((u) => Boolean(u.lastLogin));
    const activeToday = hasLoginTimestamps
      ? this.users.filter(
          (u) => u.status === "active" && u.lastLogin && new Date(u.lastLogin).getTime() >= dayAgo
        ).length
      : null;

    return {
      totalUsers: this.users.length,
      totalMailboxes: this.mailboxes.length,
      totalEmails: this.emails.length,
      totalOtps,
      activeToday,
    };
  }

  public getAllEmails(limit: number = 100, offset: number = 0): Email[] {
    const safeLimit = Math.min(Math.max(limit, 1), 200);
    const safeOffset = Math.max(offset, 0);
    return [...this.emails]
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
      .slice(safeOffset, safeOffset + safeLimit);
  }

  // ---------------- MAILBOX OPERATIONS ----------------
  public getMailboxes(): Mailbox[] {
    return [...this.mailboxes];
  }

  public getMailboxesForOwner(ownerUserId?: string, ownerEmail?: string): Mailbox[] {
    const emailLower = (ownerEmail || "").trim().toLowerCase();
    return this.mailboxes.filter((m) => {
      if (emailLower && m.address.toLowerCase() === emailLower) return true;
      if (ownerUserId && m.ownerUserId && m.ownerUserId === ownerUserId) return true;
      if (emailLower && m.ownerEmail && m.ownerEmail.toLowerCase() === emailLower) return true;
      return false;
    });
  }

  public async createMailbox(
    address?: string,
    ownerEmail?: string,
    ownerUserId?: string
  ): Promise<Mailbox> {
    const randHandle = `inbox.${crypto.randomBytes(4).toString("hex")}`;
    const rawAddr = (address || "").trim().toLowerCase();
    let finalAddress: string;
    if (!rawAddr) {
      finalAddress = `${randHandle}@${PRIMARY_DOMAIN}`;
    } else if (rawAddr.includes("@")) {
      finalAddress = rawAddr;
    } else {
      finalAddress = `${rawAddr}@${PRIMARY_DOMAIN}`;
    }

    const existing = this.mailboxes.find(
      (m) => m.address.toLowerCase() === finalAddress.toLowerCase()
    );
    if (existing) {
      let changed = false;
      if (ownerEmail && !existing.ownerEmail) {
        existing.ownerEmail = ownerEmail.toLowerCase().trim();
        changed = true;
      }
      if (ownerUserId && !existing.ownerUserId) {
        existing.ownerUserId = ownerUserId.trim();
        changed = true;
      }
      if (changed) {
        if (isMysqlEnabled()) await upsertMailboxMysql(existing);
        await this.persistSnapshot();
      }
      return existing;
    }

    const newBox: Mailbox = {
      address: finalAddress,
      label: "Custom Private Inbox",
      createdAt: new Date().toISOString(),
      isCustom: true,
      ...(ownerEmail ? { ownerEmail: ownerEmail.toLowerCase().trim() } : {}),
      ...(ownerUserId ? { ownerUserId: ownerUserId.trim() } : {}),
    };

    const prevMailboxes = this.mailboxes;
    this.mailboxes = [newBox, ...this.mailboxes];
    try {
      if (isMysqlEnabled()) {
        await upsertMailboxMysql(newBox);
      }
      await this.persistSnapshot();
    } catch (err) {
      this.mailboxes = prevMailboxes;
      throw err;
    }
    return newBox;
  }

  public async deleteMailbox(address: string, actor: string = "admin"): Promise<boolean> {
    const target = (address || "").trim().toLowerCase();
    const initialLen = this.mailboxes.length;
    const prevMailboxes = this.mailboxes;
    const prevEmails = this.emails;

    this.mailboxes = this.mailboxes.filter((m) => m.address.toLowerCase() !== target);
    this.emails = this.emails.filter((e) => e.mailbox.toLowerCase() !== target);
    if (this.mailboxes.length === initialLen) return false;

    try {
      if (isMysqlEnabled()) {
        await deleteMailboxMysql(target);
      }
      await this.persistSnapshot();
    } catch (err) {
      this.mailboxes = prevMailboxes;
      this.emails = prevEmails;
      throw err;
    }

    await this.addAuditLog("Mailbox Deleted", `Mailbox ${target} removed with linked messages`, actor, "success");
    return true;
  }

  // ---------------- EMAIL OPERATIONS ----------------
  public getEmails(
    mailbox?: string,
    folder: EmailFolder = "inbox",
    category?: EmailCategory,
    options?: { limit?: number; offset?: number }
  ): Email[] {
    let result = this.emails;

    if (mailbox) {
      const target = mailbox.toLowerCase();
      result = result.filter((e) => e.mailbox.toLowerCase() === target);
    } else {
      return [];
    }

    if (folder === "flagged") {
      result = result.filter((e) => e.flagged && e.folder !== "trash");
    } else {
      result = result.filter((e) => e.folder === folder);
    }

    if (folder === "inbox" && category) {
      result = result.filter((e) => e.category === category);
    }

    const sorted = [...result].sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      return new Date(b.date).getTime() - new Date(a.date).getTime();
    });

    if (options?.limit) {
      const offset = Math.max(options.offset || 0, 0);
      return sorted.slice(offset, offset + Math.min(Math.max(options.limit, 1), 200));
    }
    return sorted;
  }

  public getEmailSummaries(options: EmailQueryOptions): { total: number; items: EmailSummary[] } {
    if (!options.mailbox) return { total: 0, items: [] };
    const all = this.getEmails(options.mailbox, options.folder || "inbox", options.category);
    const limit = Math.min(Math.max(options.limit || 50, 1), 200);
    const offset = Math.max(options.offset || 0, 0);
    const slice = all.slice(offset, offset + limit);
    return {
      total: all.length,
      items: slice.map((e) => {
        const { bodyHtml: _h, bodyText: _t, ...summary } = e;
        void _h;
        void _t;
        return {
          ...summary,
          hasOtp: Boolean(e.otpCode),
        };
      }),
    };
  }

  public getEmailById(id: string): Email | undefined {
    return this.emails.find((e) => e.id === id);
  }

  public async addEmail(data: Partial<Email>): Promise<Email> {
    const targetMailbox = (data.mailbox || "").trim().toLowerCase();
    if (!targetMailbox || !targetMailbox.includes("@")) {
      throw new Error("A valid target mailbox address is required.");
    }

    // Deduplicate STRICTLY by (mailbox, providerMessageId) — never by (subject, date)
    if (data.providerMessageId && data.providerMessageId.trim()) {
      const msgId = data.providerMessageId.trim();
      const existing = this.emails.find(
        (e) =>
          e.mailbox.toLowerCase() === targetMailbox &&
          e.providerMessageId === msgId
      );
      if (existing) {
        return existing;
      }
    }

    const bodyText = String(data.bodyText || "");
    const bodyHtml = String(data.bodyHtml || "");
    const subject = decodeMimeWords(String(data.subject || "No Subject"));
    const detectedOtp =
      data.otpCode ||
      extractOtpCode(subject) ||
      extractOtpCode(bodyText);
    const detectedLink =
      data.verificationLink || extractVerificationLink(`${bodyHtml} ${bodyText}`);

    const newEmail: Email = {
      id: `mail-${Date.now()}-${crypto.randomBytes(4).toString("hex")}`,
      mailbox: targetMailbox,
      providerMessageId: data.providerMessageId?.trim() || undefined,
      fromName: String(data.fromName || "Unknown Sender").slice(0, 200),
      fromEmail: String(data.fromEmail || "sender@external.invalid").slice(0, 255),
      toEmail: String(data.toEmail || targetMailbox).slice(0, 255),
      subject: subject.slice(0, 500),
      preview: String(data.preview || bodyText.slice(0, 120) || "No preview content").slice(0, 240),
      bodyHtml,
      bodyText,
      date: data.date || new Date().toISOString(),
      unread: data.unread !== undefined ? Boolean(data.unread) : true,
      flagged: Boolean(data.flagged),
      pinned: Boolean(data.pinned),
      folder: data.folder || "inbox",
      category: data.category || "focused",
      otpCode: detectedOtp,
      verificationLink: detectedLink,
      deliveryStatus: data.deliveryStatus || "received",
      attachments: data.attachments || [],
    };

    const prevEmails = this.emails;
    const prevMailboxes = this.mailboxes;

    this.emails = [newEmail, ...this.emails];
    const boxExists = this.mailboxes.some((m) => m.address.toLowerCase() === targetMailbox);
    let createdBox: Mailbox | null = null;
    if (!boxExists) {
      createdBox = {
        address: targetMailbox,
        label: "Incoming Inbox",
        createdAt: new Date().toISOString(),
      };
      this.mailboxes = [createdBox, ...this.mailboxes];
    }

    try {
      if (isMysqlEnabled()) {
        if (createdBox) await upsertMailboxMysql(createdBox);
        await insertEmailMysql(newEmail);
      }
      await this.persistSnapshot();
    } catch (err) {
      this.emails = prevEmails;
      this.mailboxes = prevMailboxes;
      throw err;
    }

    if (detectedOtp) {
      await this.addAuditLog(
        "OTP Detected",
        `Verification code detected and stored for ${targetMailbox} (code redacted)`,
        newEmail.fromName,
        "success"
      );
    }

    return newEmail;
  }

  public async markAsRead(id: string, unread: boolean = false): Promise<boolean> {
    const email = this.emails.find((e) => e.id === id);
    if (!email) return false;
    const prev = email.unread;
    email.unread = Boolean(unread);
    try {
      if (isMysqlEnabled()) await insertEmailMysql(email);
      await this.persistSnapshot();
      return true;
    } catch (err) {
      email.unread = prev;
      throw err;
    }
  }

  public async toggleFlag(id: string): Promise<boolean> {
    const email = this.emails.find((e) => e.id === id);
    if (!email) return false;
    const prev = email.flagged;
    email.flagged = !email.flagged;
    try {
      if (isMysqlEnabled()) await insertEmailMysql(email);
      await this.persistSnapshot();
      return true;
    } catch (err) {
      email.flagged = prev;
      throw err;
    }
  }

  public async togglePin(id: string): Promise<boolean> {
    const email = this.emails.find((e) => e.id === id);
    if (!email) return false;
    const prev = email.pinned;
    email.pinned = !email.pinned;
    try {
      if (isMysqlEnabled()) await insertEmailMysql(email);
      await this.persistSnapshot();
      return true;
    } catch (err) {
      email.pinned = prev;
      throw err;
    }
  }

  public async moveToFolder(id: string, folder: EmailFolder): Promise<boolean> {
    const email = this.emails.find((e) => e.id === id);
    if (!email) return false;
    const prev = email.folder;
    email.folder = folder;
    try {
      if (isMysqlEnabled()) await insertEmailMysql(email);
      await this.persistSnapshot();
      return true;
    } catch (err) {
      email.folder = prev;
      throw err;
    }
  }

  public async deleteEmail(id: string): Promise<boolean> {
    const email = this.emails.find((e) => e.id === id);
    if (!email) return false;
    if (email.folder !== "trash") {
      const prevFolder = email.folder;
      email.folder = "trash";
      try {
        if (isMysqlEnabled()) await insertEmailMysql(email);
        await this.persistSnapshot();
        return true;
      } catch (err) {
        email.folder = prevFolder;
        throw err;
      }
    }
    const prevEmails = this.emails;
    this.emails = this.emails.filter((e) => e.id !== id);
    try {
      if (isMysqlEnabled()) await deleteEmailMysql(id);
      await this.persistSnapshot();
      return true;
    } catch (err) {
      this.emails = prevEmails;
      throw err;
    }
  }

  public getLatestOtp(mailbox: string, maxAgeMs: number = DEFAULT_OTP_MAX_AGE_MS): { otp?: string; email?: Email } | null {
    const target = (mailbox || "").trim().toLowerCase();
    const cutoff = Date.now() - maxAgeMs;
    const candidates = this.emails.filter(
      (e) =>
        e.mailbox.toLowerCase() === target &&
        e.folder !== "trash" &&
        e.folder !== "junk" &&
        Boolean(e.otpCode) &&
        new Date(e.date).getTime() >= cutoff
    );
    if (candidates.length === 0) return null;
    const latest = [...candidates].sort(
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
