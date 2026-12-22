/* ==============================================================
 * Created & Owned by: officialum1
 * Suite: umiskills
 * Project: InlookLive.com (Admin API - Role & Session Protected)
 * ============================================================== */

import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { mailStore, PRIMARY_DOMAIN } from "@/lib/mail-store";
import {
  resolveAuthContext,
  revokeAllUserSessions,
  isClientIpBlocked,
  StoredApiKey,
} from "@/lib/auth-session";
import { sha256Hex } from "@/lib/security";
import { getLinkedAccounts, hydrateLinkedAccountsFromMysql } from "@/lib/hotmail-sync";
import {
  getSettingMysql,
  upsertSettingMysql,
  getAnalyticsSummaryMysql,
  isMysqlEnabled,
  checkMysqlHealth,
} from "@/lib/mysql-db";

async function requireAdminSession(request: NextRequest) {
  if (await isClientIpBlocked(request)) {
    return {
      ok: false as const,
      response: NextResponse.json(
        { success: false, error: "Access denied: IP is blocked." },
        { status: 403 }
      ),
    };
  }
  const auth = await resolveAuthContext(request);
  if (!auth.authenticated || auth.type !== "session" || auth.role !== "admin" || !auth.userId) {
    return {
      ok: false as const,
      response: NextResponse.json(
        { success: false, error: "Unauthorized: Active administrator session required." },
        { status: 401 }
      ),
    };
  }
  const adminUser = mailStore.getUserById(auth.userId);
  if (!adminUser || adminUser.role !== "admin" || adminUser.status === "suspended") {
    return {
      ok: false as const,
      response: NextResponse.json(
        { success: false, error: "Forbidden: Administrator account is inactive." },
        { status: 403 }
      ),
    };
  }
  return { ok: true as const, auth, adminUser };
}

export async function GET(request: NextRequest) {
  try {
    await mailStore.ensureReady();
    const { searchParams } = new URL(request.url);
    const type = searchParams.get("type") || "stats";

    // Public broadcast banner can be fetched without admin auth
    if (type === "broadcast") {
      return NextResponse.json({
        success: true,
        broadcast: mailStore.getBroadcast(),
      });
    }

    // Public health check (no secrets or PII)
    if (type === "health") {
      const dbHealth = await checkMysqlHealth();
      const storage = mailStore.getStorageHealth();
      return NextResponse.json({
        success: true,
        storage: {
          diskHealthy: storage.diskHealthy,
          mysqlEnabled: dbHealth.enabled,
          mysqlHealthy: dbHealth.enabled ? dbHealth.ok : null,
        },
        outboundTransportConfigured: false,
      });
    }

    const gate = await requireAdminSession(request);
    if (!gate.ok) return gate.response;

    if (type === "stats") {
      const stats = mailStore.getSystemStats();
      const dbHealth = await checkMysqlHealth();
      return NextResponse.json({
        success: true,
        stats,
        domain: PRIMARY_DOMAIN,
        storageStatus: dbHealth.enabled
          ? dbHealth.ok
            ? "mysql_connected"
            : "mysql_error"
          : "local_disk",
        monitoringAvailable: false,
      });
    }

    if (type === "users") {
      const users = mailStore.getUsers();
      return NextResponse.json({ success: true, count: users.length, users });
    }

    if (type === "emails") {
      const limit = Math.min(Math.max(parseInt(searchParams.get("limit") || "100", 10), 1), 200);
      const offset = Math.max(parseInt(searchParams.get("offset") || "0", 10), 0);
      const emails = mailStore.getAllEmails(limit, offset);
      return NextResponse.json({
        success: true,
        count: emails.length,
        limit,
        offset,
        emails,
      });
    }

    if (type === "mailboxes") {
      const mailboxes = mailStore.getMailboxes();
      return NextResponse.json({ success: true, count: mailboxes.length, mailboxes });
    }

    if (type === "audit_logs") {
      const logs = mailStore.getAuditLogs();
      return NextResponse.json({ success: true, count: logs.length, logs });
    }

    if (type === "linked_accounts") {
      const accounts = (await hydrateLinkedAccountsFromMysql()).map((acc) => ({
        email: acc.email,
        status: acc.status || (acc.refreshToken ? "connected" : "needs_token"),
        hasToken: Boolean(acc.refreshToken),
        tokenPreview: acc.refreshToken ? "Stored (encrypted)" : "None",
        lastSyncedAt: acc.lastSyncTime ? new Date(acc.lastSyncTime).toISOString() : null,
        error: acc.lastError || null,
      }));
      return NextResponse.json({ success: true, count: accounts.length, accounts });
    }

    if (type === "analytics") {
      const analytics = await getAnalyticsSummaryMysql();
      return NextResponse.json({ success: true, analytics });
    }

    if (type === "security_config") {
      if (!isMysqlEnabled()) {
        return NextResponse.json({
          success: true,
          mysqlEnabled: false,
          apiKeys: [],
          blockedIps: [],
          warning: "MySQL is disabled; persistent API keys and IP blocklist require MySQL.",
        });
      }
      const apiKeys = ((await getSettingMysql<StoredApiKey[]>("api_keys")) || []).map(
        ({ keyHash: _unused, ...rest }) => {
          void _unused;
          return rest;
        }
      );
      const blockedIps = (await getSettingMysql<string[]>("blocked_ips")) || [];
      return NextResponse.json({ success: true, mysqlEnabled: true, apiKeys, blockedIps });
    }

    return NextResponse.json({ success: false, error: "Invalid type" }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      { success: false, error: err instanceof Error ? err.message : "Admin request failed." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    await mailStore.ensureReady();
    const gate = await requireAdminSession(request);
    if (!gate.ok) return gate.response;

    const actorEmail = gate.adminUser.email;
    const body = await request.json().catch(() => ({}));
    const action = typeof body.action === "string" ? body.action : "";

    if (action === "verify_admin") {
      return NextResponse.json({ success: true, user: gate.adminUser });
    }

    if (action === "change_admin_password") {
      const newPassword = typeof body.newPassword === "string" ? body.newPassword.trim() : "";
      if (newPassword.length < 10) {
        return NextResponse.json(
          { success: false, error: "Password must be at least 10 characters." },
          { status: 400 }
        );
      }
      const updated = await mailStore.resetUserPassword(gate.adminUser.id, newPassword, actorEmail);
      if (!updated) {
        return NextResponse.json({ success: false, error: "Admin account not found." }, { status: 404 });
      }
      revokeAllUserSessions(gate.adminUser.id, gate.auth.sessionTokenHash);
      await mailStore.addAuditLog(
        "Admin Password Changed",
        "Administrator password hash updated and other sessions revoked.",
        actorEmail
      );
      return NextResponse.json({ success: true });
    }

    if (action === "update_user_status") {
      const userId = typeof body.userId === "string" ? body.userId : "";
      const status = body.status === "suspended" ? "suspended" : body.status === "active" ? "active" : null;
      if (!userId || !status) {
        return NextResponse.json({ success: false, error: "Valid userId and status required." }, { status: 400 });
      }
      const updated = await mailStore.updateUserStatus(userId, status, actorEmail);
      if (!updated) {
        return NextResponse.json({ success: false, error: "User not found." }, { status: 404 });
      }
      if (status === "suspended") {
        revokeAllUserSessions(userId);
      }
      return NextResponse.json({ success: true });
    }

    if (action === "reset_user_password") {
      const userId = typeof body.userId === "string" ? body.userId : "";
      const newPassword = typeof body.newPassword === "string" ? body.newPassword.trim() : "";
      if (!userId || newPassword.length < 8) {
        return NextResponse.json(
          { success: false, error: "Valid userId and password (min 8 chars) required." },
          { status: 400 }
        );
      }
      const reset = await mailStore.resetUserPassword(userId, newPassword, actorEmail);
      if (!reset) {
        return NextResponse.json({ success: false, error: "User not found." }, { status: 404 });
      }
      revokeAllUserSessions(userId);
      return NextResponse.json({ success: true });
    }

    if (action === "delete_user") {
      const userId = typeof body.userId === "string" ? body.userId : "";
      if (!userId) {
        return NextResponse.json({ success: false, error: "userId is required." }, { status: 400 });
      }
      if (userId === gate.adminUser.id) {
        return NextResponse.json(
          { success: false, error: "Cannot delete the active administrator account." },
          { status: 400 }
        );
      }
      const deleted = await mailStore.deleteUser(userId, actorEmail);
      if (!deleted) {
        return NextResponse.json({ success: false, error: "User not found." }, { status: 404 });
      }
      revokeAllUserSessions(userId);
      return NextResponse.json({ success: true });
    }

    if (action === "create_mailbox") {
      const address = typeof body.address === "string" ? body.address.trim() : "";
      const newBox = await mailStore.createMailbox(address || undefined, actorEmail, gate.adminUser.id);
      return NextResponse.json({ success: true, mailbox: newBox }, { status: 201 });
    }

    if (action === "delete_mailbox") {
      const address = typeof body.address === "string" ? body.address.trim() : "";
      if (!address) {
        return NextResponse.json({ success: false, error: "address is required." }, { status: 400 });
      }
      const deleted = await mailStore.deleteMailbox(address, actorEmail);
      if (!deleted) {
        return NextResponse.json({ success: false, error: "Mailbox not found." }, { status: 404 });
      }
      return NextResponse.json({ success: true });
    }

    if (action === "set_broadcast") {
      const broadcast = await mailStore.setBroadcast(
        Boolean(body.broadcastActive),
        typeof body.message === "string" ? body.message : "",
        body.broadcastType === "warning" || body.broadcastType === "success"
          ? body.broadcastType
          : "info",
        actorEmail
      );
      return NextResponse.json({ success: true, broadcast });
    }

    if (action === "generate_bulk") {
      return NextResponse.json(
        {
          success: false,
          error: "Bulk automated mailbox generation is disabled for security and abuse prevention.",
        },
        { status: 403 }
      );
    }

    if (action === "purge_emails") {
      const purgeType =
        body.purgeType === "trash" || body.purgeType === "old_otps" || body.purgeType === "all"
          ? body.purgeType
          : null;
      if (!purgeType) {
        return NextResponse.json({ success: false, error: "Invalid purgeType." }, { status: 400 });
      }
      const result = await mailStore.purgeEmails(purgeType, actorEmail);
      return NextResponse.json({ success: true, deletedCount: result.deletedCount });
    }

    if (action === "refresh_linked_account" || action === "refresh_all_linked") {
      void getLinkedAccounts;
      return NextResponse.json(
        {
          success: false,
          error: "External linked account syncing is disabled pending verified OAuth consent and encryption key configuration.",
        },
        { status: 501 }
      );
    }

    if (action === "create_api_key") {
      if (!isMysqlEnabled()) {
        return NextResponse.json(
          { success: false, error: "MySQL must be enabled to create persistent API keys." },
          { status: 503 }
        );
      }
      const label = typeof body.label === "string" && body.label.trim() ? body.label.trim().slice(0, 80) : "API Key";
      const scopes = Array.isArray(body.scopes)
        ? body.scopes.filter((s: unknown): s is string => typeof s === "string")
        : ["mailboxes:read", "otp:read"];
      const allowedMailboxes = Array.isArray(body.allowedMailboxes)
        ? body.allowedMailboxes
            .filter((m: unknown): m is string => typeof m === "string" && m.includes("@"))
            .map((m: string) => m.trim().toLowerCase())
        : undefined;
      const rawKey = `inlook_sk_${crypto.randomBytes(24).toString("base64url")}`;
      const record: StoredApiKey = {
        id: `key_${Date.now()}_${crypto.randomBytes(3).toString("hex")}`,
        label,
        keyHash: sha256Hex(rawKey),
        keyPreview: `${rawKey.slice(0, 14)}...`,
        scopes,
        ownerUserId: gate.adminUser.id,
        ownerEmail: gate.adminUser.email,
        allowedMailboxes,
        createdAt: new Date().toISOString(),
      };
      const apiKeys = (await getSettingMysql<StoredApiKey[]>("api_keys")) || [];
      apiKeys.unshift(record);
      await upsertSettingMysql("api_keys", apiKeys);
      await mailStore.addAuditLog("API Key Created", `Created scoped API key: ${label}`, actorEmail);
      return NextResponse.json({
        success: true,
        apiKey: { ...record, keyHash: undefined, key: rawKey },
      });
    }

    if (action === "revoke_api_key") {
      if (!isMysqlEnabled()) {
        return NextResponse.json(
          { success: false, error: "MySQL must be enabled to revoke API keys." },
          { status: 503 }
        );
      }
      const keyId = typeof body.keyId === "string" ? body.keyId : "";
      if (!keyId) {
        return NextResponse.json({ success: false, error: "keyId is required." }, { status: 400 });
      }
      const apiKeys = (await getSettingMysql<StoredApiKey[]>("api_keys")) || [];
      const found = apiKeys.find((k) => k.id === keyId);
      if (!found) {
        return NextResponse.json({ success: false, error: "API key not found." }, { status: 404 });
      }
      const updated = apiKeys.map((k) =>
        k.id === keyId ? { ...k, revokedAt: new Date().toISOString() } : k
      );
      await upsertSettingMysql("api_keys", updated);
      await mailStore.addAuditLog("API Key Revoked", `Revoked API key ${keyId}`, actorEmail);
      return NextResponse.json({ success: true });
    }

    if (action === "block_ip") {
      if (!isMysqlEnabled()) {
        return NextResponse.json(
          { success: false, error: "MySQL must be enabled to persist blocked IPs." },
          { status: 503 }
        );
      }
      const ip = typeof body.ip === "string" ? body.ip.trim() : "";
      if (!ip) return NextResponse.json({ success: false, error: "IP is required." }, { status: 400 });
      const blockedIps = (await getSettingMysql<string[]>("blocked_ips")) || [];
      if (!blockedIps.includes(ip)) {
        blockedIps.unshift(ip);
        await upsertSettingMysql("blocked_ips", blockedIps);
        await mailStore.addAuditLog("IP Blocked", `Blocked IP ${ip}`, actorEmail);
      }
      return NextResponse.json({ success: true, blockedIps });
    }

    if (action === "unblock_ip") {
      if (!isMysqlEnabled()) {
        return NextResponse.json(
          { success: false, error: "MySQL must be enabled to update blocked IPs." },
          { status: 503 }
        );
      }
      const ip = typeof body.ip === "string" ? body.ip.trim() : "";
      const blockedIps = ((await getSettingMysql<string[]>("blocked_ips")) || []).filter((x) => x !== ip);
      await upsertSettingMysql("blocked_ips", blockedIps);
      await mailStore.addAuditLog("IP Unblocked", `Unblocked IP ${ip}`, actorEmail);
      return NextResponse.json({ success: true, blockedIps });
    }

    return NextResponse.json({ success: false, error: "Unknown action." }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      { success: false, error: err instanceof Error ? err.message : "Admin mutation failed." },
      { status: 500 }
    );
  }
}
