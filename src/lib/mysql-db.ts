/* ==============================================================
 * Created & Owned by: officialum1
 * Suite: umiskills
 * Project: InlookLive.com (MySQL Persistence Layer)
 * ============================================================== */

import mysql from "mysql2/promise";
import { Email, Mailbox, User } from "./types";
import { decryptSecret, encryptSecret } from "./security";
import { runAdditiveMysqlMigrations } from "./mysql-migrations";

declare global {
  var __inlook_mysql_pool__: mysql.Pool | undefined;
  var __inlook_mysql_init__: Promise<void> | undefined;
}

export function isMysqlEnabled(): boolean {
  return Boolean(
    process.env.MYSQL_DATABASE &&
      process.env.MYSQL_USER &&
      process.env.MYSQL_PASSWORD
  );
}

function getPool(): mysql.Pool | null {
  if (!isMysqlEnabled()) return null;
  if (!globalThis.__inlook_mysql_pool__) {
    globalThis.__inlook_mysql_pool__ = mysql.createPool({
      host: process.env.MYSQL_HOST || "localhost",
      port: parseInt(process.env.MYSQL_PORT || "3306", 10),
      user: process.env.MYSQL_USER,
      password: process.env.MYSQL_PASSWORD,
      database: process.env.MYSQL_DATABASE,
      waitForConnections: true,
      connectionLimit: 5,
      queueLimit: 0,
    });
  }
  return globalThis.__inlook_mysql_pool__;
}

export async function checkMysqlHealth(): Promise<{ enabled: boolean; ok: boolean; error?: string }> {
  const pool = getPool();
  if (!pool) return { enabled: false, ok: false, error: "MySQL environment variables not configured." };
  try {
    await pool.query("SELECT 1");
    return { enabled: true, ok: true };
  } catch (err) {
    return { enabled: true, ok: false, error: err instanceof Error ? err.message : "Database ping failed" };
  }
}

export async function ensureMysqlTables(): Promise<void> {
  const pool = getPool();
  if (!pool) return;
  if (!globalThis.__inlook_mysql_init__) {
    globalThis.__inlook_mysql_init__ = (async () => {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS inlook_users (
          email VARCHAR(255) PRIMARY KEY,
          id VARCHAR(64) NOT NULL UNIQUE,
          name VARCHAR(255) NOT NULL,
          password VARCHAR(255) NULL,
          role VARCHAR(32) NOT NULL DEFAULT 'user',
          status VARCHAR(32) NOT NULL DEFAULT 'active',
          created_at VARCHAR(64) NOT NULL,
          last_login VARCHAR(64) NULL,
          mfa_enabled TINYINT(1) NOT NULL DEFAULT 0,
          mfa_secret_enc TEXT NULL,
          mfa_recovery_hashes LONGTEXT NULL
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
      `);

      await pool.query(`
        CREATE TABLE IF NOT EXISTS inlook_mailboxes (
          address VARCHAR(255) PRIMARY KEY,
          label VARCHAR(255) NULL,
          created_at VARCHAR(64) NOT NULL,
          is_custom TINYINT(1) NOT NULL DEFAULT 0,
          owner_email VARCHAR(255) NULL,
          owner_user_id VARCHAR(64) NULL,
          INDEX idx_owner_user_id (owner_user_id),
          INDEX idx_owner_email (owner_email)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
      `);

      await pool.query(`
        CREATE TABLE IF NOT EXISTS inlook_emails (
          id VARCHAR(128) PRIMARY KEY,
          mailbox VARCHAR(255) NOT NULL,
          provider_message_id VARCHAR(255) NULL,
          from_name VARCHAR(255) NOT NULL,
          from_email VARCHAR(255) NOT NULL,
          to_email VARCHAR(255) NOT NULL,
          subject TEXT NOT NULL,
          preview TEXT NOT NULL,
          body_html LONGTEXT NOT NULL,
          body_text LONGTEXT NOT NULL,
          date VARCHAR(64) NOT NULL,
          unread TINYINT(1) NOT NULL DEFAULT 1,
          flagged TINYINT(1) NOT NULL DEFAULT 0,
          pinned TINYINT(1) NOT NULL DEFAULT 0,
          folder VARCHAR(32) NOT NULL DEFAULT 'inbox',
          category VARCHAR(32) NOT NULL DEFAULT 'focused',
          otp_code VARCHAR(32) NULL,
          verification_link TEXT NULL,
          delivery_status VARCHAR(32) NOT NULL DEFAULT 'received',
          INDEX idx_mailbox (mailbox),
          INDEX idx_date (date),
          UNIQUE KEY uniq_mailbox_provider_msg (mailbox, provider_message_id)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
      `);

      await pool.query(`
        CREATE TABLE IF NOT EXISTS inlook_linked_accounts (
          email VARCHAR(255) PRIMARY KEY,
          owner_email VARCHAR(255) NULL,
          owner_user_id VARCHAR(64) NULL,
          refresh_token LONGTEXT NULL,
          status VARCHAR(32) NOT NULL DEFAULT 'needs_token',
          last_error TEXT NULL,
          added_at VARCHAR(64) NULL,
          last_sync_time BIGINT NULL
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
      `);

      await pool.query(`
        CREATE TABLE IF NOT EXISTS inlook_settings (
          setting_key VARCHAR(128) PRIMARY KEY,
          setting_value LONGTEXT NOT NULL
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
      `);

      await pool.query(`
        CREATE TABLE IF NOT EXISTS inlook_audit_logs (
          id VARCHAR(64) PRIMARY KEY,
          action VARCHAR(128) NOT NULL,
          details TEXT NOT NULL,
          actor VARCHAR(255) NOT NULL,
          ip VARCHAR(64) NOT NULL DEFAULT 'direct',
          status VARCHAR(32) NOT NULL DEFAULT 'success',
          timestamp VARCHAR(64) NOT NULL
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
      `);

      await pool.query(`
        CREATE TABLE IF NOT EXISTS inlook_analytics (
          id BIGINT AUTO_INCREMENT PRIMARY KEY,
          path VARCHAR(255) NOT NULL,
          referrer VARCHAR(255) NULL,
          visitor_id VARCHAR(64) NOT NULL,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          INDEX idx_created_at (created_at),
          INDEX idx_path (path)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
      `);

      await pool.query(`
        CREATE TABLE IF NOT EXISTS inlook_sessions (
          token_hash VARCHAR(64) PRIMARY KEY,
          user_id VARCHAR(64) NOT NULL,
          email VARCHAR(255) NOT NULL,
          role VARCHAR(32) NOT NULL DEFAULT 'user',
          created_at VARCHAR(64) NOT NULL,
          expires_at BIGINT NOT NULL,
          INDEX idx_sessions_user_id (user_id)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
      `);

      // Additive, idempotent migration for pre-existing legacy tables
      await runAdditiveMysqlMigrations(pool.query.bind(pool));
    })();
  }
  try {
    await globalThis.__inlook_mysql_init__;
  } catch (err) {
    globalThis.__inlook_mysql_init__ = undefined;
    throw err;
  }
}

export interface LinkedAccountDbRow {
  email: string;
  ownerEmail?: string;
  ownerUserId?: string;
  refreshToken?: string;
  status?: string;
  lastError?: string;
  addedAt?: string;
  lastSyncTime?: number;
}

export async function loadAllFromMysql(): Promise<{
  users: User[];
  mailboxes: Mailbox[];
  emails: Email[];
} | null> {
  const pool = getPool();
  if (!pool) return null;
  await ensureMysqlTables();

  const [userRows] = await pool.query<mysql.RowDataPacket[]>(
    "SELECT id, email, name, password, role, status, created_at, last_login, mfa_enabled, mfa_secret_enc, mfa_recovery_hashes FROM inlook_users"
  );
  const [boxRows] = await pool.query<mysql.RowDataPacket[]>(
    "SELECT address, label, created_at, is_custom, owner_email, owner_user_id FROM inlook_mailboxes"
  );
  const [emailRows] = await pool.query<mysql.RowDataPacket[]>(
    "SELECT id, mailbox, provider_message_id, from_name, from_email, to_email, subject, preview, body_html, body_text, date, unread, flagged, pinned, folder, category, otp_code, verification_link, delivery_status FROM inlook_emails ORDER BY date DESC LIMIT 5000"
  );

  return {
    users: userRows.map((r) => ({
      id: String(r.id),
      email: String(r.email),
      name: String(r.name),
      password: r.password ? String(r.password) : undefined,
      role: r.role === "admin" ? "admin" : "user",
      status: r.status === "suspended" ? "suspended" : "active",
      createdAt: String(r.created_at),
      lastLogin: r.last_login ? String(r.last_login) : undefined,
      mfaEnabled: Boolean(r.mfa_enabled),
      mfaSecretEnc: r.mfa_secret_enc ? String(r.mfa_secret_enc) : undefined,
      mfaRecoveryHashes: r.mfa_recovery_hashes
        ? (() => {
            try {
              const parsed = JSON.parse(String(r.mfa_recovery_hashes));
              return Array.isArray(parsed) ? parsed.map(String) : undefined;
            } catch {
              return undefined;
            }
          })()
        : undefined,
    })),
    mailboxes: boxRows.map((r) => ({
      address: String(r.address),
      label: r.label ? String(r.label) : undefined,
      createdAt: String(r.created_at),
      isCustom: Boolean(r.is_custom),
      ownerEmail: r.owner_email ? String(r.owner_email) : undefined,
      ownerUserId: r.owner_user_id ? String(r.owner_user_id) : undefined,
    })),
    emails: emailRows.map((r) => ({
      id: String(r.id),
      mailbox: String(r.mailbox),
      providerMessageId: r.provider_message_id ? String(r.provider_message_id) : undefined,
      fromName: String(r.from_name),
      fromEmail: String(r.from_email),
      toEmail: String(r.to_email),
      subject: String(r.subject),
      preview: String(r.preview),
      bodyHtml: String(r.body_html),
      bodyText: String(r.body_text),
      date: String(r.date),
      unread: Boolean(r.unread),
      flagged: Boolean(r.flagged),
      pinned: Boolean(r.pinned),
      folder: (r.folder as Email["folder"]) || "inbox",
      category: (r.category as Email["category"]) || "focused",
      otpCode: r.otp_code ? String(r.otp_code) : undefined,
      verificationLink: r.verification_link ? String(r.verification_link) : undefined,
      deliveryStatus: (r.delivery_status as Email["deliveryStatus"]) || "received",
    })),
  };
}

export async function upsertUserMysql(user: User): Promise<void> {
  const pool = getPool();
  if (!pool) return;
  await ensureMysqlTables();
  await pool.query(
    `INSERT INTO inlook_users (email, id, name, password, role, status, created_at, last_login, mfa_enabled, mfa_secret_enc, mfa_recovery_hashes)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE
       name = VALUES(name),
       password = COALESCE(VALUES(password), password),
       status = VALUES(status),
       last_login = VALUES(last_login),
       mfa_enabled = VALUES(mfa_enabled),
       mfa_secret_enc = VALUES(mfa_secret_enc),
       mfa_recovery_hashes = VALUES(mfa_recovery_hashes)`,
    [
      user.email.toLowerCase(),
      user.id,
      user.name,
      user.password || null,
      user.role,
      user.status,
      user.createdAt,
      user.lastLogin || null,
      user.mfaEnabled ? 1 : 0,
      user.mfaSecretEnc || null,
      user.mfaRecoveryHashes ? JSON.stringify(user.mfaRecoveryHashes) : null,
    ]
  );
}

export async function updateUserPasswordMysql(userId: string, passwordHash: string): Promise<boolean> {
  const pool = getPool();
  if (!pool) return false;
  await ensureMysqlTables();
  const [res] = await pool.query<mysql.ResultSetHeader>(
    "UPDATE inlook_users SET password = ? WHERE id = ?",
    [passwordHash, userId]
  );
  return res.affectedRows > 0;
}

/**
 * Atomically consumes a single recovery code hash inside a MySQL transaction
 * using SELECT ... FOR UPDATE so concurrent reuse across replicas is denied.
 */
export async function consumeMfaRecoveryCodeMysql(
  userId: string,
  targetCodeHash: string
): Promise<{ ok: boolean; remainingHashes?: string[] }> {
  const pool = getPool();
  if (!pool) return { ok: false };
  await ensureMysqlTables();
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [rows] = await conn.query<mysql.RowDataPacket[]>(
      "SELECT mfa_recovery_hashes FROM inlook_users WHERE id = ? FOR UPDATE",
      [userId]
    );
    if (!rows || rows.length === 0) {
      await conn.rollback();
      return { ok: false };
    }
    const raw = rows[0].mfa_recovery_hashes;
    let hashes: string[] = [];
    if (raw) {
      try {
        const parsed = JSON.parse(String(raw));
        if (Array.isArray(parsed)) hashes = parsed.map(String);
      } catch {
        hashes = [];
      }
    }
    const idx = hashes.indexOf(targetCodeHash);
    if (idx === -1) {
      await conn.rollback();
      return { ok: false };
    }
    const remaining = hashes.filter((_, i) => i !== idx);
    await conn.query("UPDATE inlook_users SET mfa_recovery_hashes = ? WHERE id = ?", [
      JSON.stringify(remaining),
      userId,
    ]);
    await conn.commit();
    return { ok: true, remainingHashes: remaining };
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

export async function deleteUserMysql(
  userId: string,
  userEmail: string,
  extraAddresses: string[] = []
): Promise<void> {
  const pool = getPool();
  if (!pool) return;
  await ensureMysqlTables();
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const emailLower = userEmail.toLowerCase();
    const [ownedRows] = await conn.query<mysql.RowDataPacket[]>(
      "SELECT address FROM inlook_mailboxes WHERE address = ? OR owner_user_id = ? OR owner_email = ?",
      [emailLower, userId, emailLower]
    );
    const addrSet = new Set<string>([emailLower, ...extraAddresses.map((a) => a.toLowerCase())]);
    for (const row of ownedRows || []) {
      if (row.address) addrSet.add(String(row.address).toLowerCase());
    }
    const addresses = Array.from(addrSet);
    if (addresses.length > 0) {
      await conn.query("DELETE FROM inlook_emails WHERE mailbox IN (?)", [addresses]);
      await conn.query(
        "DELETE FROM inlook_linked_accounts WHERE email IN (?) OR owner_user_id = ? OR owner_email = ?",
        [addresses, userId, emailLower]
      );
      await conn.query(
        "DELETE FROM inlook_mailboxes WHERE address IN (?) OR owner_user_id = ? OR owner_email = ?",
        [addresses, userId, emailLower]
      );
    } else {
      await conn.query(
        "DELETE FROM inlook_linked_accounts WHERE owner_user_id = ? OR owner_email = ?",
        [userId, emailLower]
      );
    }
    await conn.query("DELETE FROM inlook_sessions WHERE user_id = ?", [userId]);
    await conn.query("DELETE FROM inlook_users WHERE id = ?", [userId]);
    await conn.commit();
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

export async function upsertMailboxMysql(box: Mailbox): Promise<void> {
  const pool = getPool();
  if (!pool) return;
  await ensureMysqlTables();
  await pool.query(
    `INSERT INTO inlook_mailboxes (address, label, created_at, is_custom, owner_email, owner_user_id)
     VALUES (?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE
       label = VALUES(label),
       owner_email = COALESCE(inlook_mailboxes.owner_email, VALUES(owner_email)),
       owner_user_id = COALESCE(inlook_mailboxes.owner_user_id, VALUES(owner_user_id))`,
    [
      box.address.toLowerCase(),
      box.label || null,
      box.createdAt,
      box.isCustom ? 1 : 0,
      box.ownerEmail || null,
      box.ownerUserId || null,
    ]
  );
}

export async function deleteMailboxMysql(address: string): Promise<void> {
  const pool = getPool();
  if (!pool) return;
  await ensureMysqlTables();
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    await conn.query("DELETE FROM inlook_emails WHERE mailbox = ?", [address.toLowerCase()]);
    await conn.query("DELETE FROM inlook_mailboxes WHERE address = ?", [address.toLowerCase()]);
    await conn.commit();
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

export async function insertEmailMysql(email: Email): Promise<void> {
  const pool = getPool();
  if (!pool) return;
  await ensureMysqlTables();
  await pool.query(
    `INSERT INTO inlook_emails (id, mailbox, provider_message_id, from_name, from_email, to_email, subject, preview, body_html, body_text, date, unread, flagged, pinned, folder, category, otp_code, verification_link, delivery_status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE
       unread = VALUES(unread),
       flagged = VALUES(flagged),
       pinned = VALUES(pinned),
       folder = VALUES(folder),
       delivery_status = VALUES(delivery_status)`,
    [
      email.id,
      email.mailbox.toLowerCase(),
      email.providerMessageId || null,
      email.fromName,
      email.fromEmail,
      email.toEmail,
      email.subject,
      email.preview,
      email.bodyHtml,
      email.bodyText,
      email.date,
      email.unread ? 1 : 0,
      email.flagged ? 1 : 0,
      email.pinned ? 1 : 0,
      email.folder,
      email.category,
      email.otpCode || null,
      email.verificationLink || null,
      email.deliveryStatus || "received",
    ]
  );
}

export async function deleteEmailMysql(id: string): Promise<void> {
  const pool = getPool();
  if (!pool) return;
  await ensureMysqlTables();
  await pool.query("DELETE FROM inlook_emails WHERE id = ?", [id]);
}

export async function purgeEmailsMysql(type: "trash" | "old_otps" | "all"): Promise<void> {
  const pool = getPool();
  if (!pool) return;
  await ensureMysqlTables();
  if (type === "trash") {
    await pool.query("DELETE FROM inlook_emails WHERE folder IN ('trash', 'junk')");
  } else if (type === "old_otps") {
    const cutoff = new Date(Date.now() - 3600000).toISOString();
    await pool.query("DELETE FROM inlook_emails WHERE otp_code IS NOT NULL AND date < ?", [cutoff]);
  } else if (type === "all") {
    await pool.query("DELETE FROM inlook_emails");
  }
}

export async function loadLinkedAccountsMysql(): Promise<LinkedAccountDbRow[]> {
  const pool = getPool();
  if (!pool) return [];
  await ensureMysqlTables();
  const [rows] = await pool.query<mysql.RowDataPacket[]>("SELECT * FROM inlook_linked_accounts");
  return (rows || []).map((r) => ({
    email: String(r.email),
    ownerEmail: r.owner_email ? String(r.owner_email) : undefined,
    ownerUserId: r.owner_user_id ? String(r.owner_user_id) : undefined,
    refreshToken: r.refresh_token ? decryptSecret(String(r.refresh_token)) : undefined,
    status: r.status ? String(r.status) : "needs_token",
    lastError: r.last_error ? String(r.last_error) : undefined,
    addedAt: r.added_at ? String(r.added_at) : undefined,
    lastSyncTime: r.last_sync_time ? Number(r.last_sync_time) : undefined,
  }));
}

export async function upsertSettingMysql(key: string, value: unknown): Promise<void> {
  const pool = getPool();
  if (!pool) {
    throw new Error("MySQL is disabled; setting cannot be persisted to database.");
  }
  await ensureMysqlTables();
  await pool.query(
    `INSERT INTO inlook_settings (setting_key, setting_value) VALUES (?, ?)
     ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)`,
    [key, JSON.stringify(value)]
  );
}

export async function getSettingMysql<T = unknown>(key: string): Promise<T | null> {
  const pool = getPool();
  if (!pool) return null;
  await ensureMysqlTables();
  const [rows] = await pool.query<mysql.RowDataPacket[]>(
    "SELECT setting_value FROM inlook_settings WHERE setting_key = ?",
    [key]
  );
  if (!rows || rows.length === 0) return null;
  try {
    return JSON.parse(String(rows[0].setting_value)) as T;
  } catch {
    return null;
  }
}

export async function insertAuditLogMysql(log: {
  id: string;
  action: string;
  details: string;
  actor: string;
  ip?: string;
  status?: string;
  timestamp: string;
}): Promise<void> {
  const pool = getPool();
  if (!pool) return;
  await ensureMysqlTables();
  await pool.query(
    `INSERT IGNORE INTO inlook_audit_logs (id, action, details, actor, ip, status, timestamp) VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      log.id,
      log.action,
      log.details,
      log.actor,
      log.ip || "direct",
      log.status || "success",
      log.timestamp,
    ]
  );
}

export async function loadAuditLogsMysql(): Promise<
  { id: string; action: string; details: string; actor: string; ip?: string; status?: string; timestamp: string }[]
> {
  const pool = getPool();
  if (!pool) return [];
  await ensureMysqlTables();
  const [rows] = await pool.query<mysql.RowDataPacket[]>(
    "SELECT id, action, details, actor, ip, status, timestamp FROM inlook_audit_logs ORDER BY timestamp DESC LIMIT 200"
  );
  return rows.map((r) => ({
    id: String(r.id),
    action: String(r.action),
    details: String(r.details),
    actor: String(r.actor),
    ip: r.ip ? String(r.ip) : "direct",
    status: r.status ? String(r.status) : "success",
    timestamp: String(r.timestamp),
  }));
}

export async function recordPageViewMysql(
  pagePath: string,
  referrer: string,
  visitorId: string
): Promise<boolean> {
  const pool = getPool();
  if (!pool) return false;
  await ensureMysqlTables();
  await pool.query(
    `INSERT INTO inlook_analytics (path, referrer, visitor_id) VALUES (?, ?, ?)`,
    [pagePath.slice(0, 255), (referrer || "").slice(0, 255), visitorId.slice(0, 64)]
  );
  return true;
}

export async function getAnalyticsSummaryMysql(): Promise<{
  available: boolean;
  totalViews: number;
  todayViews: number;
  liveVisitors: number;
  topPages: { path: string; views: number }[];
}> {
  const pool = getPool();
  if (!pool) {
    return { available: false, totalViews: 0, todayViews: 0, liveVisitors: 0, topPages: [] };
  }
  await ensureMysqlTables();
  const [[totalRow]] = await pool.query<mysql.RowDataPacket[]>(
    "SELECT COUNT(*) AS cnt FROM inlook_analytics"
  );
  const [[todayRow]] = await pool.query<mysql.RowDataPacket[]>(
    "SELECT COUNT(*) AS cnt FROM inlook_analytics WHERE DATE(created_at) = CURDATE()"
  );
  const [[liveRow]] = await pool.query<mysql.RowDataPacket[]>(
    "SELECT COUNT(DISTINCT visitor_id) AS cnt FROM inlook_analytics WHERE created_at >= NOW() - INTERVAL 5 MINUTE"
  );
  const [topRows] = await pool.query<mysql.RowDataPacket[]>(
    "SELECT path, COUNT(*) AS views FROM inlook_analytics GROUP BY path ORDER BY views DESC LIMIT 6"
  );
  return {
    available: true,
    totalViews: Number(totalRow?.cnt || 0),
    todayViews: Number(todayRow?.cnt || 0),
    liveVisitors: Number(liveRow?.cnt || 0),
    topPages: topRows.map((r) => ({ path: String(r.path), views: Number(r.views) })),
  };
}

export async function upsertLinkedAccountMysql(acc: LinkedAccountDbRow): Promise<void> {
  const pool = getPool();
  if (!pool) return;
  await ensureMysqlTables();
  const encryptedToken = acc.refreshToken ? encryptSecret(acc.refreshToken) : null;
  await pool.query(
    `INSERT INTO inlook_linked_accounts (email, owner_email, owner_user_id, refresh_token, status, last_error, added_at, last_sync_time)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE
       owner_email = COALESCE(inlook_linked_accounts.owner_email, VALUES(owner_email)),
       owner_user_id = COALESCE(inlook_linked_accounts.owner_user_id, VALUES(owner_user_id)),
       refresh_token = COALESCE(VALUES(refresh_token), refresh_token),
       status = VALUES(status),
       last_error = VALUES(last_error),
       last_sync_time = VALUES(last_sync_time)`,
    [
      acc.email.toLowerCase(),
      acc.ownerEmail || null,
      acc.ownerUserId || null,
      encryptedToken,
      acc.status || (encryptedToken ? "connected" : "needs_token"),
      acc.lastError || null,
      acc.addedAt || new Date().toISOString(),
      acc.lastSyncTime || Date.now(),
    ]
  );
}
