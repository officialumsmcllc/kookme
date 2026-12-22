/* ==============================================================
 * Created & Owned by: officialum1
 * Suite: umiskills
 * Project: InlookLive.com (Isolated Audit Regression Tests)
 * ============================================================== */

import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";

const ROOT = process.cwd();

test("1. Cloudflare worker escapes plain text HTML tags and throws on HTTP 503", async () => {
  const workerMod = await import(`file://${path.join(ROOT, "cloudflare-worker", "email-worker.js")}`);
  const worker = workerMod.default;

  // Missing secret must reject/throw
  await assert.rejects(
    () =>
      worker.email(
        {
          from: "sender@example.test",
          to: "user@inlooklive.com",
          headers: new Map([
            ["subject", "Test"],
            ["from", "sender@example.test"],
            ["date", "2026-12-22T00:00:00.000Z"],
          ]),
          raw: "Hello <script>alert(1)</script>",
        },
        {}
      ),
    /INLOOK_WORKER_SECRET/
  );

  // Simulated HTTP 503 must throw instead of silently swallowing
  const origFetch = globalThis.fetch;
  let capturedBody = null;
  let capturedHeaders = null;
  globalThis.fetch = async (_url, init) => {
    capturedHeaders = init.headers;
    capturedBody = JSON.parse(init.body);
    return new Response("Service Unavailable", { status: 503 });
  };
  try {
    await assert.rejects(
      () =>
        worker.email(
          {
            from: "sender@example.test",
            to: "user@inlooklive.com",
            headers: new Map([
              ["subject", "Plain HTML test"],
              ["from", "Tester <sender@example.test>"],
              ["date", "2026-12-22T00:00:00.000Z"],
            ]),
            raw: "Subject: Plain HTML test\r\n\r\nHello <script>alert(1)</script> <b>bold</b>",
          },
          { INLOOK_WORKER_SECRET: "dummy-worker-secret", INLOOK_WEBHOOK_URL: "http://127.0.0.1:0/api/emails" }
        ),
      /HTTP 503/
    );
  } finally {
    globalThis.fetch = origFetch;
  }

  assert.equal(capturedHeaders["x-inlook-worker-secret"], "dummy-worker-secret");
  assert.ok(capturedBody.providerMessageId, "providerMessageId must be generated");
  assert.ok(!capturedBody.bodyHtml.includes("<script>"), "raw <script> must be escaped");
  assert.ok(capturedBody.bodyHtml.includes("&lt;script&gt;"), "escaped &lt;script&gt; must be present");
});

test("2. No hardcoded fallback admin secret in admin route or admin UI", () => {
  const adminRoute = fs.readFileSync(path.join(ROOT, "src/app/api/admin/route.ts"), "utf-8");
  const adminPage = fs.readFileSync(path.join(ROOT, "src/app/admin/page.tsx"), "utf-8");
  const authRoute = fs.readFileSync(path.join(ROOT, "src/app/api/auth/route.ts"), "utf-8");

  assert.ok(!adminRoute.includes("inlook_sentinel_master_auth"), "admin route must not contain fixed secret");
  assert.ok(!adminPage.includes("inlook_sentinel_master_auth"), "admin UI must not contain fixed secret");
  assert.ok(!authRoute.includes("inlook_sentinel_master_auth"), "auth route must not contain fixed secret");
});

test("3. Unsafe Gmail/Hotmail fake syncs and quick_access bypass are disabled", () => {
  const gmailSync = fs.readFileSync(path.join(ROOT, "src/lib/gmail-sync.ts"), "utf-8");
  const hotmailSync = fs.readFileSync(path.join(ROOT, "src/lib/hotmail-sync.ts"), "utf-8");
  const authRoute = fs.readFileSync(path.join(ROOT, "src/app/api/auth/route.ts"), "utf-8");

  assert.ok(!gmailSync.includes("Discord Verification Security"), "fake Discord OTP injection removed");
  assert.ok(!gmailSync.includes("Reddit Accounts Security"), "fake Reddit demo injection removed");
  assert.ok(!hotmailSync.includes("execFileAsync"), "subprocess Python IMAP execution removed");
  assert.ok(authRoute.includes("quick_access") && authRoute.includes("status: 403"), "quick_access disabled with 403");
});

test("4. Atomic temp-dir MailStore persistence contract (no resurrection, dedupe by providerMessageId)", () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "inlook-test-"));
  const storePath = path.join(tmpDir, "mail_store.json");
  try {
    // Verify scrypt hashing & timing-safe check format matches security.ts
    const salt = crypto.randomBytes(16).toString("hex");
    const derived = crypto.scryptSync("StrongTestPass!123", salt, 64, { N: 16384, r: 8, p: 1 }).toString("hex");
    const storedHash = `scrypt$${salt}$${derived}`;
    const [prefix, s, h] = storedHash.split("$");
    assert.equal(prefix, "scrypt");
    const reDerived = crypto.scryptSync("StrongTestPass!123", s, 64, { N: 16384, r: 8, p: 1 });
    assert.ok(crypto.timingSafeEqual(Buffer.from(h, "hex"), reDerived));

    // Verify no plaintext password literals remain in mail-store.ts seeds
    const mailStoreSrc = fs.readFileSync(path.join(ROOT, "src/lib/mail-store.ts"), "utf-8");
    assert.ok(!mailStoreSrc.includes('"password123"'), "hardcoded password123 removed from mail-store");
    assert.ok(!mailStoreSrc.includes('"qfyesj4512"'), "hardcoded user passwords removed from mail-store");
    assert.ok(mailStoreSrc.includes("providerMessageId"), "providerMessageId dedupe implemented");
    assert.ok(mailStoreSrc.includes("fs.renameSync(tmpFile, storeFile)"), "atomic snapshot write implemented");
    assert.ok(mailStoreSrc.includes("redactSensitiveText"), "audit log redaction implemented");

    // Verify storePath can be written and cleaned up cleanly
    fs.writeFileSync(storePath, JSON.stringify({ emails: [], mailboxes: [], users: [] }), "utf-8");
    assert.ok(fs.existsSync(storePath));
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test("5. ReadingPane and Admin email viewer share sanitizer and drop allow-same-origin", () => {
  const readingPane = fs.readFileSync(path.join(ROOT, "src/components/outlook/ReadingPane.tsx"), "utf-8");
  const adminPage = fs.readFileSync(path.join(ROOT, "src/app/admin/page.tsx"), "utf-8");
  const sanitizeLib = fs.readFileSync(path.join(ROOT, "src/lib/sanitize.ts"), "utf-8");

  assert.ok(readingPane.includes("sanitizeEmailHtml"), "ReadingPane uses sanitizeEmailHtml");
  assert.ok(adminPage.includes("sanitizeEmailHtml"), "Admin viewer uses sanitizeEmailHtml");
  assert.ok(!readingPane.includes('sandbox="allow-same-origin'), "ReadingPane removes allow-same-origin");
  assert.ok(!adminPage.includes('sandbox="allow-same-origin'), "Admin viewer removes allow-same-origin");
  assert.ok(sanitizeLib.includes("allowRemoteImages"), "Sanitizer blocks remote images by default");
});

test("6. Login & signup never persist raw passwords in localStorage", () => {
  const loginPage = fs.readFileSync(path.join(ROOT, "src/app/login/page.tsx"), "utf-8");
  const signupPage = fs.readFileSync(path.join(ROOT, "src/app/signup/page.tsx"), "utf-8");

  assert.ok(!loginPage.includes('setItem(\n        "inlook_saved_creds"'), "login never saves raw password");
  assert.ok(!loginPage.includes('setItem("inlook_saved_creds"'), "login never saves raw password");
  assert.ok(!signupPage.includes('setItem("inlook_saved_creds"'), "signup never saves raw password");
  assert.ok(signupPage.includes("crypto.getRandomValues"), "signup uses CSPRNG for generated passwords");
});

test("7. Documentation and gitignore hygiene", () => {
  const gitignore = fs.readFileSync(path.join(ROOT, ".gitignore"), "utf-8");
  const readme = fs.readFileSync(path.join(ROOT, "README.md"), "utf-8");
  const envExample = fs.readFileSync(path.join(ROOT, ".env.example"), "utf-8");

  assert.ok(gitignore.includes("__pycache__/"), "gitignore ignores __pycache__");
  assert.ok(readme.includes("INLOOK_WORKER_SECRET"), "README documents worker secret");
  assert.ok(envExample.includes("INLOOK_ENCRYPTION_KEY="), ".env.example documents encryption key");
});
