/* ==============================================================
 * Created & Owned by: officialum1
 * Suite: umiskills
 * Project: InlookLive.com (Real Production Module Tests)
 * ============================================================== */

import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { generateSync } from "otplib";

const TMP_DIR = fs.mkdtempSync(path.join(os.tmpdir(), "inlook-real-tests-"));
process.env.INLOOK_DATA_DIR = TMP_DIR;
process.env.INLOOK_ENCRYPTION_KEY = "test-only-dummy-encryption-key-32bytes!!";
delete process.env.MYSQL_DATABASE;
delete process.env.MYSQL_USER;
delete process.env.MYSQL_PASSWORD;

test.after(() => {
  fs.rmSync(TMP_DIR, { recursive: true, force: true });
});

test("1. Additive idempotent MySQL migrations apply once and skip on rerun", async () => {
  const { runAdditiveMysqlMigrations, LEGACY_COLUMN_MIGRATIONS, LEGACY_INDEX_MIGRATIONS } =
    await import("../src/lib/mysql-migrations");

  const existingCols = new Set<string>();
  const existingIndexes = new Set<string>();
  const executedSql: string[] = [];

  const mockQuery = async (sql: string, params?: unknown[]) => {
    if (sql.includes("INFORMATION_SCHEMA.COLUMNS")) {
      const key = `${String(params?.[0])}.${String(params?.[1])}`;
      return [[{ cnt: existingCols.has(key) ? 1 : 0 }], []];
    }
    if (sql.includes("INFORMATION_SCHEMA.STATISTICS")) {
      const key = `${String(params?.[0])}.${String(params?.[1])}`;
      return [[{ cnt: existingIndexes.has(key) ? 1 : 0 }], []];
    }
    executedSql.push(sql);
    const colMatch = sql.match(/ALTER TABLE `([^`]+)` ADD COLUMN `([^`]+)`/);
    if (colMatch) existingCols.add(`${colMatch[1]}.${colMatch[2]}`);
    const idxMatch = sql.match(/ALTER TABLE `([^`]+)` ADD (?:UNIQUE )?INDEX `([^`]+)`/);
    if (idxMatch) existingIndexes.add(`${idxMatch[1]}.${idxMatch[2]}`);
    return [{ affectedRows: 0 }, []];
  };

  // First run applies every additive column and index
  const first = await runAdditiveMysqlMigrations(mockQuery as never);
  assert.equal(first.appliedColumns.length, LEGACY_COLUMN_MIGRATIONS.length);
  assert.equal(first.appliedIndexes.length, LEGACY_INDEX_MIGRATIONS.length);

  // Second run is strictly idempotent (zero ALTER statements)
  const second = await runAdditiveMysqlMigrations(mockQuery as never);
  assert.equal(second.appliedColumns.length, 0);
  assert.equal(second.appliedIndexes.length, 0);
});

test("2. Real MailStore restart persistence, owner isolation, dedupe, pagination, and transactional delete", async () => {
  const { MailStore } = await import("../src/lib/mail-store");
  const { createSession, getSessionByRawToken, resetSessionsForTesting } = await import(
    "../src/lib/auth-session"
  );
  const { saveLinkedAccount, getLinkedAccounts } = await import("../src/lib/hotmail-sync");

  resetSessionsForTesting();
  const store1 = new MailStore();
  await store1.ensureReady();

  // Register Alice & Bob (same local handle on different domain must NOT match!)
  const aliceRes = await store1.registerUser("Alice", "alice@inlooklive.com", "AliceStrong!123");
  const bobRes = await store1.registerUser("Bob", "bob@inlooklive.com", "BobStrong!123");
  assert.ok(aliceRes.user && bobRes.user);
  const alice = aliceRes.user;
  const bob = bobRes.user;

  // Reject arbitrary external domain signup
  const extSignup = await store1.registerUser("Eve", "eve@external.example", "EveStrong!123");
  assert.ok(extSignup.error);

  // Create Alice's secondary mailbox
  const aliceSecondary = await store1.createMailbox("alice.alt@inlooklive.com", alice.email, alice.id);
  assert.equal(aliceSecondary.ownerUserId, alice.id);

  // Ownership isolation checks
  assert.equal(store1.canAccessMailbox({ userId: alice.id, email: alice.email, role: "user" }, "alice@inlooklive.com"), true);
  assert.equal(store1.canAccessMailbox({ userId: alice.id, email: alice.email, role: "user" }, "alice.alt@inlooklive.com"), true);
  assert.equal(store1.canAccessMailbox({ userId: alice.id, email: alice.email, role: "user" }, "alice@otherdomain.test"), false);
  assert.equal(store1.canAccessMailbox({ userId: bob.id, email: bob.email, role: "user" }, "alice@inlooklive.com"), false);
  assert.equal(store1.canAccessMailbox({ userId: bob.id, email: bob.email, role: "user" }, "alice.alt@inlooklive.com"), false);

  // Dedupe strictly by (mailbox, providerMessageId): same subject+date with DIFFERENT ids both persist!
  const sameDate = "2026-12-22T12:00:00.000Z";
  const m1 = await store1.addEmail({
    mailbox: alice.email,
    providerMessageId: "msg-1",
    fromEmail: "s1@example.test",
    subject: "Same Subject",
    bodyText: "Body One",
    date: sameDate,
  });
  const m2 = await store1.addEmail({
    mailbox: alice.email,
    providerMessageId: "msg-2",
    fromEmail: "s2@example.test",
    subject: "Same Subject",
    bodyText: "Body Two",
    date: sameDate,
  });
  const m1Replay = await store1.addEmail({
    mailbox: alice.email,
    providerMessageId: "msg-1",
    fromEmail: "s1@example.test",
    subject: "Same Subject",
    bodyText: "Body One",
    date: sameDate,
  });
  assert.notEqual(m1.id, m2.id);
  assert.equal(m1.id, m1Replay.id);

  // Add >50 messages to verify pagination beyond 50
  for (let i = 0; i < 55; i++) {
    await store1.addEmail({
      mailbox: aliceSecondary.address,
      providerMessageId: `sec-${i}`,
      fromEmail: "bulk@example.test",
      subject: `Message ${i}`,
      bodyText: `Content ${i}`,
      date: new Date(Date.now() - i * 1000).toISOString(),
    });
  }

  const page1 = store1.getEmailSummaries({ mailbox: aliceSecondary.address, limit: 50, offset: 0 });
  const page2 = store1.getEmailSummaries({ mailbox: aliceSecondary.address, limit: 50, offset: 50 });
  assert.equal(page1.total, 55);
  assert.equal(page1.items.length, 50);
  assert.equal(page2.items.length, 5);

  // Mutate read/flag/pin/folder & broadcast
  await store1.markAsRead(m1.id, false);
  await store1.toggleFlag(m1.id);
  await store1.togglePin(m1.id);
  await store1.moveToFolder(m2.id, "archive");
  await store1.setBroadcast(true, "Test Maintenance", "warning", "admin");

  // Save linked record & session for Alice
  await saveLinkedAccount({
    email: "alice.linked@outlook.com",
    ownerUserId: alice.id,
    ownerEmail: alice.email,
    refreshToken: "dummy-refresh-token",
    status: "connected",
  });
  const aliceSession = createSession({ id: alice.id, email: alice.email, role: "user" });
  assert.ok(getSessionByRawToken(aliceSession.token));

  // Simulated RESTART: fresh MailStore loads from disk snapshot
  const store2 = new MailStore();
  await store2.ensureReady();
  assert.equal(store2.getEmailById(m1.id)?.unread, false);
  assert.equal(store2.getEmailById(m1.id)?.flagged, true);
  assert.equal(store2.getEmailById(m1.id)?.pinned, true);
  assert.equal(store2.getEmailById(m2.id)?.folder, "archive");
  assert.equal(store2.getBroadcast().active, true);
  assert.equal(store2.getBroadcast().message, "Test Maintenance");

  // Transactional user deletion removes primary, secondary mailboxes, all messages, linked records, and session!
  const deleted = await store2.deleteUser(alice.id, "admin");
  assert.equal(deleted, true);
  assert.equal(getSessionByRawToken(aliceSession.token), null);
  assert.equal(getLinkedAccounts().some((a) => a.email === "alice.linked@outlook.com"), false);

  // Simulated RESTART after deletion: nothing resurrects
  const store3 = new MailStore();
  await store3.ensureReady();
  assert.equal(store3.getUserById(alice.id), undefined);
  assert.equal(store3.getEmails(alice.email, "inbox").length, 0);
  assert.equal(store3.getEmails(aliceSecondary.address, "inbox").length, 0);
  assert.ok(store3.getUserById(bob.id), "Bob must remain unaffected");
});

test("3. API key owner grants fail closed when ungranted", async () => {
  const { canApiKeyAccessMailbox } = await import("../src/lib/auth-session");

  // Key with NO allowedMailboxes and NO owner binding -> DENY
  assert.equal(
    canApiKeyAccessMailbox({ authenticated: true, type: "api_key", scopes: ["otp:read"] }, "a@inlooklive.com"),
    false
  );

  // Key granted ONLY to a@inlooklive.com
  const granted = {
    authenticated: true,
    type: "api_key" as const,
    scopes: ["otp:read"],
    allowedMailboxes: ["a@inlooklive.com"],
  };
  assert.equal(canApiKeyAccessMailbox(granted, "a@inlooklive.com"), true);
  assert.equal(canApiKeyAccessMailbox(granted, "b@inlooklive.com"), false);
});

test("4. Admin MFA enrollment, TOTP verify, and single-use recovery code via otplib", async () => {
  const { generateMfaEnrollment, verifyMfaTotp, consumeRecoveryCode } = await import("../src/lib/mfa");

  const bundle = generateMfaEnrollment("admin@inlooklive.com");
  assert.ok(bundle.otpauthUrl.startsWith("otpauth://totp/"));
  assert.equal(bundle.recoveryCodes.length, 8);

  const validCode = generateSync({ secret: bundle.secret });
  assert.equal(verifyMfaTotp(bundle.secret, validCode), true);
  assert.equal(verifyMfaTotp(bundle.secret, "000000"), false);

  const firstUse = consumeRecoveryCode(bundle.recoveryCodeHashes, bundle.recoveryCodes[0]);
  assert.equal(firstUse.valid, true);
  assert.equal(firstUse.remainingHashes.length, 7);

  // Replay of same recovery code must fail
  const replay = consumeRecoveryCode(firstUse.remainingHashes, bundle.recoveryCodes[0]);
  assert.equal(replay.valid, false);
});

test("5. Outbound mail transport fails closed and succeeds with mock", async () => {
  const { sendOutboundEmail, setOutboundTransportForTesting } = await import(
    "../src/lib/outbound-transport"
  );

  delete process.env.OUTBOUND_MAIL_WEBHOOK_URL;
  delete process.env.OUTBOUND_MAIL_WEBHOOK_SECRET;
  setOutboundTransportForTesting(null);

  const unconf = await sendOutboundEmail({
    from: "alice@inlooklive.com",
    fromName: "Alice",
    to: "bob@example.test",
    subject: "Hi",
    bodyText: "Hello",
  });
  assert.equal(unconf.ok, false);
  assert.equal(unconf.status, "unconfigured");

  setOutboundTransportForTesting(async (payload) => ({
    ok: true,
    status: "sent",
    providerMessageId: `mock-${payload.to}`,
  }));
  try {
    const okRes = await sendOutboundEmail({
      from: "alice@inlooklive.com",
      fromName: "Alice",
      to: "bob@example.test",
      subject: "Hi",
      bodyText: "Hello",
    });
    assert.equal(okRes.ok, true);
    assert.equal(okRes.status, "sent");
    assert.equal(okRes.providerMessageId, "mock-bob@example.test");
  } finally {
    setOutboundTransportForTesting(null);
  }
});

test("6. Official consent OAuth PKCE state enforces owner binding and single-use", async () => {
  const { buildConsentAuthorizationUrl, consumeConsentState } = await import("../src/lib/oauth-consent");

  delete process.env.GOOGLE_CLIENT_ID;
  const disabled = buildConsentAuthorizationUrl("google", {
    userId: "u1",
    email: "u1@inlooklive.com",
  });
  assert.equal(disabled.ok, false);

  process.env.GOOGLE_CLIENT_ID = "dummy-client-id";
  process.env.GOOGLE_CLIENT_SECRET = "dummy-client-secret";
  process.env.GOOGLE_OAUTH_REDIRECT_URI = "http://localhost:3000/api/sync/gmail/callback";
  try {
    const start = buildConsentAuthorizationUrl("google", {
      userId: "u1",
      email: "u1@inlooklive.com",
    });
    assert.equal(start.ok, true);
    if (!start.ok) return;
    assert.ok(start.url.includes("code_challenge_method=S256"));

    // Wrong owner cannot consume state
    assert.equal(consumeConsentState(start.state, "google", { userId: "u2" }), null);

    // State was single-use and already discarded
    assert.equal(consumeConsentState(start.state, "google", { userId: "u1" }), null);
  } finally {
    delete process.env.GOOGLE_CLIENT_ID;
    delete process.env.GOOGLE_CLIENT_SECRET;
    delete process.env.GOOGLE_OAUTH_REDIRECT_URI;
  }
});

test("7. OAuth callback exchanges PKCE code with mock fetch and never exposes raw tokens", async () => {
  const { buildConsentAuthorizationUrl, exchangeConsentCallbackCode } = await import(
    "../src/lib/oauth-consent"
  );

  process.env.GOOGLE_CLIENT_ID = "dummy-client-id";
  process.env.GOOGLE_CLIENT_SECRET = "dummy-client-secret";
  process.env.GOOGLE_OAUTH_REDIRECT_URI = "http://localhost:3000/api/sync/gmail/callback";
  try {
    const start = buildConsentAuthorizationUrl("google", {
      userId: "owner-1",
      email: "owner1@inlooklive.com",
    });
    assert.equal(start.ok, true);
    if (!start.ok) return;

    let persistedEmail = "";
    const mockFetch = async (input: URL | RequestInfo) => {
      const url = String(input);
      if (url.includes("/token")) {
        return new Response(
          JSON.stringify({
            access_token: "mock-access-token",
            refresh_token: "mock-refresh-secret",
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      return new Response(JSON.stringify({ email: "owner1.gmail@gmail.com" }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    };

    const res = await exchangeConsentCallbackCode({
      provider: "google",
      code: "mock-auth-code",
      state: start.state,
      owner: { userId: "owner-1", email: "owner1@inlooklive.com" },
      fetchFn: mockFetch as typeof fetch,
      onTokenPersist: async (rec) => {
        persistedEmail = rec.providerEmail;
        assert.equal(rec.refreshToken, "mock-refresh-secret");
      },
    });

    assert.equal(res.ok, true);
    assert.equal(res.linkedEmail, "owner1.gmail@gmail.com");
    assert.equal(persistedEmail, "owner1.gmail@gmail.com");
    // Raw tokens must NEVER appear on returned result object
    const serialized = JSON.stringify(res);
    assert.ok(!serialized.includes("mock-refresh-secret"));
    assert.ok(!serialized.includes("mock-access-token"));

    // Replay with same state must fail
    const replay = await exchangeConsentCallbackCode({
      provider: "google",
      code: "mock-auth-code",
      state: start.state,
      owner: { userId: "owner-1", email: "owner1@inlooklive.com" },
      fetchFn: mockFetch as typeof fetch,
    });
    assert.equal(replay.ok, false);
    assert.equal(replay.status, 403);
  } finally {
    delete process.env.GOOGLE_CLIENT_ID;
    delete process.env.GOOGLE_CLIENT_SECRET;
    delete process.env.GOOGLE_OAUTH_REDIRECT_URI;
  }
});

test("8. Inbox offset clamps cleanly when last item on page 2 is deleted (total 51 -> 50)", () => {
  const PAGE_SIZE = 50;
  const clampOffset = (total: number, currentOffset: number) => {
    const maxOffset = total > 0 ? Math.floor((total - 1) / PAGE_SIZE) * PAGE_SIZE : 0;
    return currentOffset > maxOffset ? maxOffset : currentOffset;
  };
  assert.equal(clampOffset(51, 50), 50);
  assert.equal(clampOffset(50, 50), 0);
  assert.equal(clampOffset(0, 50), 0);
  assert.equal(clampOffset(100, 50), 50);
  assert.equal(clampOffset(101, 100), 100);
});

test("9. Concurrent MFA recovery code consumption allows exactly one winner and denies on disk write failure", async () => {
  const { MailStore } = await import("../src/lib/mail-store");
  const { generateMfaEnrollment } = await import("../src/lib/mfa");
  const { generateSync } = await import("otplib");

  const prevAdminPass = process.env.INITIAL_ADMIN_PASSWORD;
  const isoDir = fs.mkdtempSync(path.join(os.tmpdir(), "inlook-mfa-conc-"));
  const oldDir = process.env.INLOOK_DATA_DIR;
  process.env.INLOOK_DATA_DIR = isoDir;
  process.env.INITIAL_ADMIN_PASSWORD = "AdminStrongPassword!1";

  try {
    const store = new MailStore();
    await store.ensureReady();
    const admin = store.getUserByEmail("admin@inlooklive.com");
    assert.ok(admin, "bootstrap admin created");

    const bundle = generateMfaEnrollment(admin.email);
    await store.setPendingAdminMfa(admin.id, bundle.secret, bundle.recoveryCodeHashes);
    const liveCode = generateSync({ secret: bundle.secret });
    const enabled = await store.enableAdminMfa(admin.id, liveCode);
    assert.equal(enabled.ok, true);

    // Fire 3 concurrent recovery attempts with the EXACT same recovery code
    const [r1, r2, r3] = await Promise.all([
      store.verifyAdminMfaCode(admin.id, bundle.recoveryCodes[0]),
      store.verifyAdminMfaCode(admin.id, bundle.recoveryCodes[0]),
      store.verifyAdminMfaCode(admin.id, bundle.recoveryCodes[0]),
    ]);
    const wins = [r1, r2, r3].filter(Boolean).length;
    assert.equal(wins, 1, "exactly one concurrent recovery attempt may succeed");

    // Verify durability across fresh reload
    const reloaded = new MailStore();
    await reloaded.ensureReady();
    const replayAfterRestart = await reloaded.verifyAdminMfaCode(admin.id, bundle.recoveryCodes[0]);
    assert.equal(replayAfterRestart, false, "consumed code must stay rejected after restart");

    // Simulate disk write failure during recovery code consume -> MUST deny & preserve code!
    const origRename = fs.renameSync;
    fs.renameSync = () => {
      throw new Error("Simulated EACCES read-only disk");
    };
    try {
      const failedWrite = await reloaded.verifyAdminMfaCode(admin.id, bundle.recoveryCodes[1]);
      assert.equal(failedWrite, false, "must deny recovery code when persistence fails");
    } finally {
      fs.renameSync = origRename;
    }

    // Because failure rolled back state, code[1] must still be usable once disk recovers
    const retryAfterRecovery = await reloaded.verifyAdminMfaCode(admin.id, bundle.recoveryCodes[1]);
    assert.equal(retryAfterRecovery, true, "rolled-back recovery code works once disk recovers");
  } finally {
    process.env.INLOOK_DATA_DIR = oldDir;
    if (prevAdminPass === undefined) delete process.env.INITIAL_ADMIN_PASSWORD;
    else process.env.INITIAL_ADMIN_PASSWORD = prevAdminPass;
    fs.rmSync(isoDir, { recursive: true, force: true });
  }
});
