/* ==============================================================
 * Created & Owned by: officialum1
 * Suite: umiskills
 * Project: InlookLive.com (Outlook-Style Webmail Platform)
 * ============================================================== */

import { NextRequest, NextResponse } from "next/server";
import { mailStore, PRIMARY_DOMAIN } from "@/lib/mail-store";
import { getLinkedAccounts, hydrateLinkedAccountsFromMysql, syncHotmailAccount } from "@/lib/hotmail-sync";
import { getSettingMysql, upsertSettingMysql, getAnalyticsSummaryMysql } from "@/lib/mysql-db";

const DEFAULT_ADMIN_SECRET = process.env.ADMIN_SECRET || "inlook_sentinel_master_auth";

async function getActiveAdminPassword(): Promise<string> {
  try {
    const dbPass = await getSettingMysql<string>("admin_password");
    if (dbPass && typeof dbPass === "string" && dbPass.trim().length > 0) {
      return dbPass.trim();
    }
  } catch {
    // fallback to default
  }
  return DEFAULT_ADMIN_SECRET;
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const type = searchParams.get("type") || "stats";

    // Public broadcast banner can be fetched without auth (for webmail top bar)
    if (type === "broadcast") {
      const broadcast = mailStore.getBroadcast();
      return NextResponse.json({
        success: true,
        broadcast,
      });
    }

    // Security Gate: All telemetry, user dumps, and audit trails require admin token
    const activePass = await getActiveAdminPassword();
    const token = request.headers.get("x-inlook-admin-token") || request.headers.get("authorization");
    if (token !== activePass && token !== `Bearer ${activePass}`) {
      return NextResponse.json(
        { success: false, error: "Unauthorized: Inlook Sentinel administrator authorization required." },
        { status: 401 }
      );
    }

    if (type === "stats") {
      const stats = mailStore.getSystemStats();
      return NextResponse.json({
        success: true,
        stats,
        domain: PRIMARY_DOMAIN,
        uptime: "99.98%",
        dnsStatus: "Configured & Active",
      });
    }

    if (type === "users") {
      const users = mailStore.getUsers();
      return NextResponse.json({
        success: true,
        count: users.length,
        users,
      });
    }

    if (type === "emails") {
      const emails = mailStore.getAllEmails();
      return NextResponse.json({
        success: true,
        count: emails.length,
        emails,
      });
    }

    if (type === "mailboxes") {
      const mailboxes = mailStore.getMailboxes();
      return NextResponse.json({
        success: true,
        count: mailboxes.length,
        mailboxes,
      });
    }

    if (type === "broadcast") {
      const broadcast = mailStore.getBroadcast();
      return NextResponse.json({
        success: true,
        broadcast,
      });
    }

    if (type === "audit_logs") {
      const logs = mailStore.getAuditLogs();
      return NextResponse.json({
        success: true,
        count: logs.length,
        logs,
      });
    }

    if (type === "linked_accounts") {
      const accounts = (await hydrateLinkedAccountsFromMysql()).map((acc) => ({
        email: acc.email,
        status: acc.status || (acc.refreshToken ? "connected" : "needs_token"),
        hasToken: Boolean(acc.refreshToken),
        tokenPreview: acc.refreshToken ? `${acc.refreshToken.slice(0, 14)}...` : "None",
        lastSyncedAt: (acc as any).lastSyncedAt || (acc as any).lastSync || null,
        error: (acc as any).error || null,
      }));
      return NextResponse.json({
        success: true,
        count: accounts.length,
        accounts,
      });
    }

    if (type === "analytics") {
      const analytics = await getAnalyticsSummaryMysql();
      return NextResponse.json({ success: true, analytics });
    }

    if (type === "security_config") {
      const apiKeys = (await getSettingMysql<any[]>("api_keys")) || [];
      const blockedIps = (await getSettingMysql<string[]>("blocked_ips")) || [];
      return NextResponse.json({ success: true, apiKeys, blockedIps });
    }

    return NextResponse.json({ success: false, error: "Invalid type" }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    // Security Gate: All admin mutations require admin authorization token
    const activePass = await getActiveAdminPassword();
    const token = request.headers.get("x-inlook-admin-token") || request.headers.get("authorization");
    if (token !== activePass && token !== `Bearer ${activePass}`) {
      return NextResponse.json(
        { success: false, error: "Unauthorized: Inlook Sentinel administrator authorization required." },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { action, userId, status, address, message, broadcastActive, broadcastType, bulkCount, bulkPrefix, purgeType } = body;

    if (action === "verify_admin") {
      return NextResponse.json({ success: true });
    }

    if (action === "change_admin_password") {
      const newPassword = (body.newPassword || "").trim();
      if (newPassword.length < 6) {
        return NextResponse.json({ success: false, error: "Password must be at least 6 characters" }, { status: 400 });
      }
      await upsertSettingMysql("admin_password", newPassword);
      const adminUser = mailStore.getUsers().find((u) => u.role === "admin");
      if (adminUser) {
        mailStore.resetUserPassword(adminUser.id, newPassword);
      }
      mailStore.addAuditLog("Admin Password Changed", "Master admin password updated in MySQL", "admin@inlooklive.com");
      return NextResponse.json({ success: true });
    }

    if (action === "update_user_status") {
      const updated = mailStore.updateUserStatus(userId, status);
      return NextResponse.json({ success: updated });
    }

    if (action === "reset_user_password") {
      const newPassword = (body.newPassword || "").trim();
      if (newPassword.length < 4) {
        return NextResponse.json({ success: false, error: "Password must be at least 4 characters" }, { status: 400 });
      }
      const reset = mailStore.resetUserPassword(userId, newPassword);
      return NextResponse.json({ success: reset });
    }

    if (action === "delete_user") {
      const deleted = mailStore.deleteUser(userId);
      return NextResponse.json({ success: deleted });
    }

    if (action === "create_mailbox") {
      const newBox = mailStore.createMailbox(address);
      return NextResponse.json({ success: true, mailbox: newBox });
    }

    if (action === "delete_mailbox") {
      const deleted = mailStore.deleteMailbox(address);
      return NextResponse.json({ success: deleted });
    }

    if (action === "set_broadcast") {
      const broadcast = mailStore.setBroadcast(!!broadcastActive, message || "", broadcastType || "info");
      return NextResponse.json({ success: true, broadcast });
    }

    if (action === "generate_bulk") {
      const generated = mailStore.generateBulkMailboxes(bulkCount || 10, bulkPrefix || "asset");
      return NextResponse.json({ success: true, count: generated.length, mailboxes: generated });
    }

    if (action === "purge_emails") {
      const result = mailStore.purgeEmails(purgeType || "trash");
      return NextResponse.json({ success: true, deletedCount: result.deletedCount });
    }

    if (action === "refresh_linked_account") {
      const targetEmail = (body.email || "").trim().toLowerCase();
      const acc = getLinkedAccounts().find((a) => a.email.toLowerCase() === targetEmail);
      if (!acc) {
        return NextResponse.json({ success: false, error: "Linked account not found" }, { status: 404 });
      }
      const syncRes = await syncHotmailAccount({
        email: acc.email,
        password: acc.password,
        refreshToken: acc.refreshToken,
      });
      return NextResponse.json({
        success: syncRes.success,
        email: acc.email,
        syncedCount: syncRes.emails?.length || 0,
        error: syncRes.success ? null : syncRes.message || "Sync failed",
      });
    }

    if (action === "refresh_all_linked") {
      const accounts = getLinkedAccounts().filter((a) => Boolean(a.refreshToken));
      let refreshed = 0;
      let failed = 0;
      for (const acc of accounts) {
        const res = await syncHotmailAccount({
          email: acc.email,
          password: acc.password,
          refreshToken: acc.refreshToken,
        });
        if (res.success) refreshed++;
        else failed++;
      }
      return NextResponse.json({ success: true, total: accounts.length, refreshed, failed });
    }

    if (action === "create_api_key") {
      const label = (body.label || "Bot Key").trim();
      const apiKeys = (await getSettingMysql<any[]>("api_keys")) || [];
      const newKey = {
        id: `key_${Date.now()}`,
        label,
        key: `inlook_live_${Math.random().toString(36).slice(2, 12)}${Math.random().toString(36).slice(2, 10)}`,
        createdAt: new Date().toISOString(),
      };
      apiKeys.unshift(newKey);
      await upsertSettingMysql("api_keys", apiKeys);
      mailStore.addAuditLog("API Key Created", `Created API key: ${label}`, "admin@inlooklive.com");
      return NextResponse.json({ success: true, apiKey: newKey });
    }

    if (action === "revoke_api_key") {
      const keyId = body.keyId;
      const apiKeys = ((await getSettingMysql<any[]>("api_keys")) || []).filter((k) => k.id !== keyId);
      await upsertSettingMysql("api_keys", apiKeys);
      mailStore.addAuditLog("API Key Revoked", `Revoked API key ${keyId}`, "admin@inlooklive.com");
      return NextResponse.json({ success: true });
    }

    if (action === "block_ip") {
      const ip = (body.ip || "").trim();
      if (!ip) return NextResponse.json({ success: false, error: "IP is required" }, { status: 400 });
      const blockedIps = (await getSettingMysql<string[]>("blocked_ips")) || [];
      if (!blockedIps.includes(ip)) {
        blockedIps.unshift(ip);
        await upsertSettingMysql("blocked_ips", blockedIps);
        mailStore.addAuditLog("IP Blocked", `Blocked IP ${ip}`, "admin@inlooklive.com");
      }
      return NextResponse.json({ success: true, blockedIps });
    }

    if (action === "unblock_ip") {
      const ip = (body.ip || "").trim();
      const blockedIps = ((await getSettingMysql<string[]>("blocked_ips")) || []).filter((x) => x !== ip);
      await upsertSettingMysql("blocked_ips", blockedIps);
      mailStore.addAuditLog("IP Unblocked", `Unblocked IP ${ip}`, "admin@inlooklive.com");
      return NextResponse.json({ success: true, blockedIps });
    }

    return NextResponse.json({ success: false, error: "Unknown action" }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
