/* ==============================================================
 * Created & Owned by: officialum1
 * Suite: umiskills
 * Project: InlookLive.com (MySQL Persistence Layer)
 * ============================================================== */

import mysql from "mysql2/promise";
import { Email, Mailbox, User } from "./types";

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

export async function ensureMysqlTables(): Promise<void> {
  const pool = getPool();
  if (!pool) return;
  if (!globalThis.__inlook_mysql_init__) {
    globalThis.__inlook_mysql_init__ = (async () => {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS inlook_users (
          email VARCHAR(255) PRIMARY KEY,
          id VARCHAR(64) NOT NULL,
          name VARCHAR(255) NOT NULL,
          password VARCHAR(255) NULL,
          role VARCHAR(32) NOT NULL DEFAULT 'user',
          status VARCHAR(32) NOT NULL DEFAULT 'active',
          created_at VARCHAR(64) NOT NULL,
          last_login VARCHAR(64) NULL
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
      `);

      await pool.query(`
        CREATE TABLE IF NOT EXISTS inlook_mailboxes (
          address VARCHAR(255) PRIMARY KEY,
          label VARCHAR(255) NULL,
          created_at VARCHAR(64) NOT NULL,
          is_custom TINYINT(1) NOT NULL DEFAULT 0,
          owner_email VARCHAR(255) NULL
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
      `);

      await pool.query(`
        CREATE TABLE IF NOT EXISTS inlook_emails (
          id VARCHAR(128) PRIMARY KEY,
          mailbox VARCHAR(255) NOT NULL,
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
          INDEX idx_mailbox (mailbox),
          INDEX idx_date (date)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
      `);
      await pool.query(`
        CREATE TABLE IF NOT EXISTS inlook_linked_accounts (
          email VARCHAR(255) PRIMARY KEY,
          password VARCHAR(255) NULL,
          refresh_token LONGTEXT NULL,
          status VARCHAR(32) NOT NULL DEFAULT 'connected',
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
    })();
  }
  await globalThis.__inlook_mysql_init__;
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
    "SELECT id, email, name, password, role, status, created_at, last_login FROM inlook_users"
  );
  const [boxRows] = await pool.query<mysql.RowDataPacket[]>(
    "SELECT address, label, created_at, is_custom, owner_email FROM inlook_mailboxes"
  );
  const [emailRows] = await pool.query<mysql.RowDataPacket[]>(
    "SELECT id, mailbox, from_name, from_email, to_email, subject, preview, body_html, body_text, date, unread, flagged, pinned, folder, category, otp_code, verification_link FROM inlook_emails ORDER BY date DESC LIMIT 2000"
  );

  return {
    users: userRows.map((r) => ({
      id: r.id,
      email: r.email,
      name: r.name,
      password: r.password || undefined,
      role: (r.role as "user" | "admin") || "user",
      status: (r.status as "active" | "suspended") || "active",
      createdAt: r.created_at,
      lastLogin: r.last_login || undefined,
    })),
    mailboxes: boxRows.map((r) => ({
      address: r.address,
      label: r.label || undefined,
      createdAt: r.created_at,
      isCustom: Boolean(r.is_custom),
      ownerEmail: r.owner_email || undefined,
    })),
    emails: emailRows.map((r) => ({
      id: r.id,
      mailbox: r.mailbox,
      fromName: r.from_name,
      fromEmail: r.from_email,
      toEmail: r.to_email,
      subject: r.subject,
      preview: r.preview,
      bodyHtml: r.body_html,
      bodyText: r.body_text,
      date: r.date,
      unread: Boolean(r.unread),
      flagged: Boolean(r.flagged),
      pinned: Boolean(r.pinned),
      folder: (r.folder as Email["folder"]) || "inbox",
      category: (r.category as Email["category"]) || "focused",
      otpCode: r.otp_code || undefined,
      verificationLink: r.verification_link || undefined,
    })),
  };
}

export async function upsertUserMysql(user: User): Promise<void> {
  const pool = getPool();
  if (!pool) return;
  await ensureMysqlTables();
  await pool.query(
    `INSERT INTO inlook_users (email, id, name, password, role, status, created_at, last_login)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE name=VALUES(name), status=VALUES(status), last_login=VALUES(last_login)`,
    [
      user.email.toLowerCase(),
      user.id,
      user.name,
      user.password || null,
      user.role,
      user.status,
      user.createdAt,
      user.lastLogin || null,
    ]
  );
}

export async function upsertMailboxMysql(box: Mailbox): Promise<void> {
  const pool = getPool();
  if (!pool) return;
  await ensureMysqlTables();
  await pool.query(
    `INSERT INTO inlook_mailboxes (address, label, created_at, is_custom, owner_email)
     VALUES (?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE label=VALUES(label), owner_email=COALESCE(inlook_mailboxes.owner_email, VALUES(owner_email))`,
    [
      box.address.toLowerCase(),
      box.label || null,
      box.createdAt,
      box.isCustom ? 1 : 0,
      box.ownerEmail || null,
    ]
  );
}

export async function insertEmailMysql(email: Email): Promise<void> {
  const pool = getPool();
  if (!pool) return;
  await ensureMysqlTables();
  await pool.query(
    `INSERT INTO inlook_emails (id, mailbox, from_name, from_email, to_email, subject, preview, body_html, body_text, date, unread, flagged, pinned, folder, category, otp_code, verification_link)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE unread=VALUES(unread), flagged=VALUES(flagged), pinned=VALUES(pinned), folder=VALUES(folder)`,
    [
      email.id,
      email.mailbox.toLowerCase(),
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
    ]
  );
}

export async function deleteEmailMysql(id: string): Promise<void> {
  const pool = getPool();
  if (!pool) return;
  await ensureMysqlTables();
  await pool.query("DELETE FROM inlook_emails WHERE id = ?", [id]);
}

export async function loadLinkedAccountsMysql(): Promise<
  {
    email: string;
    password?: string;
    refreshToken?: string;
    status?: string;
    addedAt?: string;
    lastSyncTime?: number;
  }[]
> {
  const pool = getPool();
  if (!pool) return [];
  await ensureMysqlTables();
  const [rows]: any = await pool.query("SELECT * FROM inlook_linked_accounts");
  return (rows || []).map((r: any) => ({
    email: r.email,
    password: r.password || undefined,
    refreshToken: r.refresh_token || undefined,
    status: r.status || "connected",
    addedAt: r.added_at || undefined,
    lastSyncTime: r.last_sync_time ? Number(r.last_sync_time) : undefined,
  }));
}

export async function upsertSettingMysql(key: string, value: any): Promise<void> {
  const pool = getPool();
  if (!pool) return;
  await ensureMysqlTables();
  await pool.query(
    `INSERT INTO inlook_settings (setting_key, setting_value) VALUES (?, ?)
     ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)`,
    [key, JSON.stringify(value)]
  );
}

export async function getSettingMysql<T = any>(key: string): Promise<T | null> {
  const pool = getPool();
  if (!pool) return null;
  await ensureMysqlTables();
  const [rows]: any = await pool.query("SELECT setting_value FROM inlook_settings WHERE setting_key = ?", [key]);
  if (!rows || rows.length === 0) return null;
  try {
    return JSON.parse(rows[0].setting_value) as T;
  } catch {
    return null;
  }
}

export async function insertAuditLogMysql(log: {
  id: string;
  action: string;
  details: string;
  actor: string;
  timestamp: string;
}): Promise<void> {
  const pool = getPool();
  if (!pool) return;
  await ensureMysqlTables();
  await pool.query(
    `INSERT IGNORE INTO inlook_audit_logs (id, action, details, actor, timestamp) VALUES (?, ?, ?, ?, ?)`,
    [log.id, log.action, log.details, log.actor, log.timestamp]
  );
}

export async function loadAuditLogsMysql(): Promise<
  { id: string; action: string; details: string; actor: string; timestamp: string }[]
> {
  const pool = getPool();
  if (!pool) return [];
  await ensureMysqlTables();
  const [rows]: any = await pool.query("SELECT * FROM inlook_audit_logs ORDER BY timestamp DESC LIMIT 200");
  return rows || [];
}

export async function recordPageViewMysql(pagePath: string, referrer: string, visitorId: string): Promise<void> {
  const pool = getPool();
  if (!pool) return;
  await ensureMysqlTables();
  await pool.query(
    `INSERT INTO inlook_analytics (path, referrer, visitor_id) VALUES (?, ?, ?)`,
    [pagePath.slice(0, 255), (referrer || "").slice(0, 255), visitorId.slice(0, 64)]
  );
}

export async function getAnalyticsSummaryMysql(): Promise<{
  totalViews: number;
  todayViews: number;
  liveVisitors: number;
  topPages: { path: string; views: number }[];
}> {
  const pool = getPool();
  if (!pool) return { totalViews: 0, todayViews: 0, liveVisitors: 0, topPages: [] };
  await ensureMysqlTables();
  const [[totalRow]]: any = await pool.query("SELECT COUNT(*) AS cnt FROM inlook_analytics");
  const [[todayRow]]: any = await pool.query(
    "SELECT COUNT(*) AS cnt FROM inlook_analytics WHERE DATE(created_at) = CURDATE()"
  );
  const [[liveRow]]: any = await pool.query(
    "SELECT COUNT(DISTINCT visitor_id) AS cnt FROM inlook_analytics WHERE created_at >= NOW() - INTERVAL 5 MINUTE"
  );
  const [topRows]: any = await pool.query(
    "SELECT path, COUNT(*) AS views FROM inlook_analytics GROUP BY path ORDER BY views DESC LIMIT 6"
  );
  return {
    totalViews: Number(totalRow?.cnt || 0),
    todayViews: Number(todayRow?.cnt || 0),
    liveVisitors: Number(liveRow?.cnt || 0),
    topPages: (topRows || []).map((r: any) => ({ path: r.path, views: Number(r.views) })),
  };
}

export async function upsertLinkedAccountMysql(acc: {
  email: string;
  password?: string;
  refreshToken?: string;
  status?: string;
  addedAt?: string;
  lastSyncTime?: number;
}): Promise<void> {
  const pool = getPool();
  if (!pool) return;
  await ensureMysqlTables();
  await pool.query(
    `INSERT INTO inlook_linked_accounts (email, password, refresh_token, status, added_at, last_sync_time)
     VALUES (?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE
       password = COALESCE(VALUES(password), password),
       refresh_token = COALESCE(VALUES(refresh_token), refresh_token),
       status = VALUES(status),
       last_sync_time = VALUES(last_sync_time)`,
    [
      acc.email.toLowerCase(),
      acc.password || null,
      acc.refreshToken || null,
      acc.status || (acc.refreshToken ? "connected" : "needs_token"),
      acc.addedAt || new Date().toISOString(),
      acc.lastSyncTime || Date.now(),
    ]
  );
}
