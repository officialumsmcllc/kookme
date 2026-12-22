/* ==============================================================
 * Created & Owned by: officialum1
 * Suite: umiskills
 * Project: InlookLive.com (Additive Idempotent MySQL Migrations)
 * ============================================================== */

import type mysql from "mysql2/promise";

export interface ColumnMigration {
  table: string;
  column: string;
  definition: string;
}

export interface IndexMigration {
  table: string;
  indexName: string;
  unique: boolean;
  columns: string[];
}

export const LEGACY_COLUMN_MIGRATIONS: ColumnMigration[] = [
  { table: "inlook_users", column: "mfa_enabled", definition: "TINYINT(1) NOT NULL DEFAULT 0" },
  { table: "inlook_users", column: "mfa_secret_enc", definition: "TEXT NULL" },
  { table: "inlook_users", column: "mfa_recovery_hashes", definition: "LONGTEXT NULL" },
  { table: "inlook_mailboxes", column: "owner_user_id", definition: "VARCHAR(64) NULL" },
  { table: "inlook_emails", column: "provider_message_id", definition: "VARCHAR(255) NULL" },
  { table: "inlook_emails", column: "delivery_status", definition: "VARCHAR(32) NOT NULL DEFAULT 'received'" },
  { table: "inlook_linked_accounts", column: "owner_email", definition: "VARCHAR(255) NULL" },
  { table: "inlook_linked_accounts", column: "owner_user_id", definition: "VARCHAR(64) NULL" },
  { table: "inlook_linked_accounts", column: "last_error", definition: "TEXT NULL" },
  { table: "inlook_audit_logs", column: "ip", definition: "VARCHAR(64) NOT NULL DEFAULT 'direct'" },
  { table: "inlook_audit_logs", column: "status", definition: "VARCHAR(32) NOT NULL DEFAULT 'success'" },
];

export const LEGACY_INDEX_MIGRATIONS: IndexMigration[] = [
  { table: "inlook_users", indexName: "uniq_users_id", unique: true, columns: ["id"] },
  { table: "inlook_mailboxes", indexName: "idx_owner_user_id", unique: false, columns: ["owner_user_id"] },
  { table: "inlook_mailboxes", indexName: "idx_owner_email", unique: false, columns: ["owner_email"] },
  {
    table: "inlook_emails",
    indexName: "uniq_mailbox_provider_msg",
    unique: true,
    columns: ["mailbox", "provider_message_id"],
  },
];

export function buildAddColumnSql(m: ColumnMigration): string {
  return `ALTER TABLE \`${m.table}\` ADD COLUMN \`${m.column}\` ${m.definition}`;
}

export function buildAddIndexSql(idx: IndexMigration): string {
  const kind = idx.unique ? "UNIQUE INDEX" : "INDEX";
  const cols = idx.columns.map((c) => `\`${c}\``).join(", ");
  return `ALTER TABLE \`${idx.table}\` ADD ${kind} \`${idx.indexName}\` (${cols})`;
}

/**
 * Pure additive, idempotent migration runner for legacy MySQL schemas.
 * Inspects INFORMATION_SCHEMA before issuing ALTER TABLE statements.
 * Never drops tables, columns, or existing rows.
 */
export async function runAdditiveMysqlMigrations(
  queryFn: Pick<mysql.Pool, "query">["query"]
): Promise<{ appliedColumns: string[]; appliedIndexes: string[] }> {
  const appliedColumns: string[] = [];
  const appliedIndexes: string[] = [];

  for (const col of LEGACY_COLUMN_MIGRATIONS) {
    const [rows] = await queryFn<mysql.RowDataPacket[]>(
      `SELECT COUNT(*) AS cnt FROM INFORMATION_SCHEMA.COLUMNS
       WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?`,
      [col.table, col.column]
    );
    const exists = Number(rows?.[0]?.cnt || 0) > 0;
    if (!exists) {
      await queryFn(buildAddColumnSql(col));
      appliedColumns.push(`${col.table}.${col.column}`);
    }
  }

  for (const idx of LEGACY_INDEX_MIGRATIONS) {
    const [rows] = await queryFn<mysql.RowDataPacket[]>(
      `SELECT COUNT(*) AS cnt FROM INFORMATION_SCHEMA.STATISTICS
       WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND INDEX_NAME = ?`,
      [idx.table, idx.indexName]
    );
    const exists = Number(rows?.[0]?.cnt || 0) > 0;
    if (!exists) {
      await queryFn(buildAddIndexSql(idx));
      appliedIndexes.push(`${idx.table}.${idx.indexName}`);
    }
  }

  return { appliedColumns, appliedIndexes };
}
