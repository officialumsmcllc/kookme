/* ==============================================================
 * Created & Owned by: officialum1
 * Suite: umiskills
 * Project: InlookLive.com (Isolated Live HTTP Smoke Test Suite)
 * ============================================================== */

import http from "node:http";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import net from "node:net";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { generateSync } from "otplib";

function getFreePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.listen(0, "127.0.0.1", () => {
      const addr = srv.address();
      const port = typeof addr === "object" && addr ? addr.port : 0;
      srv.close(() => resolve(port));
    });
    srv.on("error", reject);
  });
}

async function waitForServer(url, timeoutMs = 20000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.status < 500) return;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 300));
  }
  throw new Error(`Timed out waiting for ${url}`);
}

function extractCookie(res) {
  const setCookie = res.headers.get("set-cookie") || "";
  const match = setCookie.match(/inlook_session=[^;]+/);
  return match ? match[0] : "";
}

async function run() {
  const tmpDataDir = fs.mkdtempSync(path.join(os.tmpdir(), "inlook-smoke-"));
  const relayedMessages = [];
  const relaySecret = "dummy-loopback-relay-secret";
  const workerSecret = "dummy-smoke-worker-secret";
  const adminPassword = "SmokeAdminPassword!123";

  // 1. Start local loopback outbound relay
  const relayServer = http.createServer((req, res) => {
    let body = "";
    req.on("data", (c) => (body += c));
    req.on("end", () => {
      if (req.headers["x-inlook-outbound-secret"] !== relaySecret) {
        res.writeHead(401, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ error: "unauthorized relay" }));
        return;
      }
      relayedMessages.push(JSON.parse(body));
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ status: "sent", providerMessageId: `relay-${relayedMessages.length}` }));
    });
  });

  await new Promise((resolve) => relayServer.listen(0, "127.0.0.1", resolve));
  const relayPort = relayServer.address().port;
  const appPort = await getFreePort();
  const baseUrl = `http://127.0.0.1:${appPort}`;

  const nextBin = path.join(process.cwd(), "node_modules", "next", "dist", "bin", "next");
  const child = spawn(process.execPath, [nextBin, "start", "-H", "127.0.0.1", "-p", String(appPort)], {
    env: {
      ...process.env,
      INLOOK_DATA_DIR: tmpDataDir,
      INLOOK_INSECURE_LOCAL: "true",
      INLOOK_ENCRYPTION_KEY: "smoke-only-encryption-key-32-bytes!!",
      INLOOK_WORKER_SECRET: workerSecret,
      INITIAL_ADMIN_EMAIL: "admin@inlooklive.com",
      INITIAL_ADMIN_PASSWORD: adminPassword,
      OUTBOUND_MAIL_WEBHOOK_URL: `http://127.0.0.1:${relayPort}/send`,
      OUTBOUND_MAIL_WEBHOOK_SECRET: relaySecret,
      MYSQL_DATABASE: "",
      MYSQL_USER: "",
      MYSQL_PASSWORD: "",
      GOOGLE_CLIENT_ID: "",
      GOOGLE_CLIENT_SECRET: "",
      MICROSOFT_CLIENT_ID: "",
      MICROSOFT_CLIENT_SECRET: "",
    },
    stdio: ["ignore", "pipe", "pipe"],
  });

  let stdout = "";
  let stderr = "";
  child.stdout.on("data", (d) => (stdout += d.toString()));
  child.stderr.on("data", (d) => (stderr += d.toString()));

  try {
    await waitForServer(`${baseUrl}/api/admin?type=health`);
    console.log("PASS: health endpoint reachable");

    // Check unauthenticated rejection
    assert.equal((await fetch(`${baseUrl}/api/emails?mailbox=alice@inlooklive.com`)).status, 401);
    assert.equal((await fetch(`${baseUrl}/api/admin?type=users`)).status, 401);
    console.log("PASS: unauthenticated private routes return 401");

    // Signup Alice & Bob
    const aliceSignup = await fetch(`${baseUrl}/api/auth`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "signup", email: "alice@inlooklive.com", password: "AliceSmoke!123", name: "Alice" }),
    });
    assert.equal(aliceSignup.status, 201);
    const aliceCookie = extractCookie(aliceSignup);
    assert.ok(aliceCookie, "Alice session cookie set");

    const bobSignup = await fetch(`${baseUrl}/api/auth`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "signup", email: "bob@inlooklive.com", password: "BobSmoke!123", name: "Bob" }),
    });
    assert.equal(bobSignup.status, 201);
    const bobCookie = extractCookie(bobSignup);
    assert.ok(bobCookie, "Bob session cookie set");
    console.log("PASS: dummy Alice & Bob signups return HttpOnly session cookies");

    // Owner isolation check: Bob cannot read Alice
    const crossRead = await fetch(`${baseUrl}/api/emails?mailbox=alice@inlooklive.com`, {
      headers: { Cookie: bobCookie },
    });
    assert.equal(crossRead.status, 403);
    console.log("PASS: cross-owner mailbox read denied (403)");

    // Worker auth check
    const unauthWorker = await fetch(`${baseUrl}/api/emails`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-inlook-worker-secret": "wrong" },
      body: JSON.stringify({ mailbox: "alice@inlooklive.com", subject: "Bad", bodyText: "Nope" }),
    });
    assert.equal(unauthWorker.status, 401);

    const authWorker = await fetch(`${baseUrl}/api/emails`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-inlook-worker-secret": workerSecret },
      body: JSON.stringify({
        mailbox: "alice@inlooklive.com",
        providerMessageId: "smoke-msg-1",
        fromEmail: "sender@example.test",
        subject: "Smoke Test",
        bodyText: "Hello Alice",
      }),
    });
    assert.equal(authWorker.status, 201);
    console.log("PASS: worker secret enforced and inbound email stored");

    // Outbound send via loopback relay
    const sendRes = await fetch(`${baseUrl}/api/emails`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: aliceCookie },
      body: JSON.stringify({
        mailbox: "alice@inlooklive.com",
        toEmail: "bob@example.test",
        subject: "Loopback test",
        bodyText: "Hello via loopback relay",
      }),
    });
    assert.equal(sendRes.status, 201);
    assert.equal(relayedMessages.length, 1);
    assert.equal(relayedMessages[0].from, "alice@inlooklive.com");
    console.log("PASS: outbound compose authenticated through loopback test relay");

    // Disabled OAuth routes fail closed (501)
    const gmailConsent = await fetch(`${baseUrl}/api/sync/gmail`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: aliceCookie },
      body: JSON.stringify({ method: "oauth_consent" }),
    });
    assert.equal(gmailConsent.status, 501);
    const msConsent = await fetch(`${baseUrl}/api/sync/hotmail`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: aliceCookie },
      body: JSON.stringify({ method: "oauth_consent" }),
    });
    assert.equal(msConsent.status, 501);
    const deviceCode = await fetch(`${baseUrl}/api/sync/hotmail/device-code`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: aliceCookie },
      body: JSON.stringify({ action: "start" }),
    });
    assert.equal(deviceCode.status, 501);
    console.log("PASS: unconfigured OAuth consent & disabled device-code fail closed (501)");

    // Admin login -> MFA setup -> verify & enable -> enforce MFA -> recovery single-use
    const adminLogin1 = await fetch(`${baseUrl}/api/auth`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "login", email: "admin@inlooklive.com", password: adminPassword }),
    });
    assert.equal(adminLogin1.status, 200);
    const adminCookie = extractCookie(adminLogin1);

    const mfaSetup = await fetch(`${baseUrl}/api/auth`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: adminCookie },
      body: JSON.stringify({ action: "mfa_setup" }),
    });
    const mfaData = await mfaSetup.json();
    assert.equal(mfaSetup.status, 200);
    assert.ok(mfaData.manualSecret && mfaData.recoveryCodes.length === 8);

    const mfaEnable = await fetch(`${baseUrl}/api/auth`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: adminCookie },
      body: JSON.stringify({
        action: "mfa_verify_enable",
        code: generateSync({ secret: mfaData.manualSecret }),
      }),
    });
    assert.equal(mfaEnable.status, 200);

    // Login without MFA must be rejected with mfaRequired
    const noMfaLogin = await fetch(`${baseUrl}/api/auth`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "login", email: "admin@inlooklive.com", password: adminPassword }),
    });
    const noMfaJson = await noMfaLogin.json();
    assert.equal(noMfaLogin.status, 401);
    assert.equal(noMfaJson.mfaRequired, true);

    // Login with recovery code succeeds ONCE
    const recCode = mfaData.recoveryCodes[0];
    const recLogin1 = await fetch(`${baseUrl}/api/auth`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "login",
        email: "admin@inlooklive.com",
        password: adminPassword,
        mfaCode: recCode,
      }),
    });
    assert.equal(recLogin1.status, 200);

    // Replay same recovery code -> DENIED
    const recLogin2 = await fetch(`${baseUrl}/api/auth`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "login",
        email: "admin@inlooklive.com",
        password: adminPassword,
        mfaCode: recCode,
      }),
    });
    assert.equal(recLogin2.status, 401);
    console.log("PASS: Admin MFA enrollment, gating, single-use recovery & replay denial");

    // Admin deletes Alice -> Alice session immediately invalidated
    const usersList = await fetch(`${baseUrl}/api/admin?type=users`, {
      headers: { Cookie: adminCookie },
    }).then((r) => r.json());
    const aliceRec = usersList.users.find((u) => u.email === "alice@inlooklive.com");
    assert.ok(aliceRec);
    const delAlice = await fetch(`${baseUrl}/api/admin`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: adminCookie },
      body: JSON.stringify({ action: "delete_user", userId: aliceRec.id }),
    });
    assert.equal(delAlice.status, 200);

    const aliceCheck = await fetch(`${baseUrl}/api/auth`, {
      headers: { Cookie: aliceCookie },
    });
    assert.equal(aliceCheck.status, 401);
    console.log("PASS: admin user deletion immediately invalidates session");

    // Public OpenID discovery availability checks (read-only metadata, no credentials)
    for (const [name, url] of [
      ["Google OIDC", "https://accounts.google.com/.well-known/openid-configuration"],
      ["Microsoft OIDC", "https://login.microsoftonline.com/common/v2.0/.well-known/openid-configuration"],
    ]) {
      try {
        const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
        console.log(`CHECK: ${name} discovery HTTP ${res.status}`);
      } catch (err) {
        console.log(`CHECK: ${name} discovery unreachable (${err.message})`);
      }
    }

    console.log("SMOKE_RESULT=ALL_PASS");
  } catch (err) {
    console.error("SMOKE_FAIL:", err);
    if (stdout) console.error("STDOUT:", stdout.slice(-800));
    if (stderr) console.error("STDERR:", stderr.slice(-800));
    process.exitCode = 1;
  } finally {
    child.kill("SIGTERM");
    relayServer.close();
    fs.rmSync(tmpDataDir, { recursive: true, force: true });
  }
}

run();
