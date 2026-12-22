/* ==============================================================
 * Created & Owned by: officialum1
 * Suite: umiskills
 * Project: InlookLive.com (Authentication & Session API)
 * ============================================================== */

import { NextRequest, NextResponse } from "next/server";
import { mailStore, PRIMARY_DOMAIN } from "@/lib/mail-store";
import {
  createSession,
  setSessionCookie,
  clearSessionCookie,
  resolveAuthContext,
  revokeSessionByRawToken,
  revokeAllUserSessions,
  checkRateLimit,
  isClientIpBlocked,
  SESSION_COOKIE_NAME,
} from "@/lib/auth-session";
import { generateMfaEnrollment } from "@/lib/mfa";
import { getTrustedClientIp } from "@/lib/security";

export async function GET(request: NextRequest) {
  await mailStore.ensureReady();
  const auth = await resolveAuthContext(request);
  if (!auth.authenticated || auth.type !== "session" || !auth.userId) {
    return NextResponse.json({ authenticated: false, user: null }, { status: 401 });
  }
  const user = mailStore.getUserById(auth.userId);
  if (!user || user.status === "suspended") {
    const res = NextResponse.json({ authenticated: false, user: null }, { status: 401 });
    clearSessionCookie(res);
    return res;
  }
  return NextResponse.json({ authenticated: true, user });
}

export async function POST(request: NextRequest) {
  try {
    await mailStore.ensureReady();

    if (await isClientIpBlocked(request)) {
      return NextResponse.json(
        { success: false, error: "Access denied: IP is blocked." },
        { status: 403 }
      );
    }

    const clientIp = getTrustedClientIp(request.headers);
    const body = await request.json().catch(() => ({}));
    const action = typeof body.action === "string" ? body.action : "";

    if (action === "logout") {
      const rawToken = request.cookies.get(SESSION_COOKIE_NAME)?.value;
      revokeSessionByRawToken(rawToken);
      const res = NextResponse.json({ success: true, message: "Signed out." });
      clearSessionCookie(res);
      return res;
    }

    // Rate limit login/signup attempts
    const rateKey = `auth:${action}:${clientIp}:${String(body.email || "").toLowerCase().slice(0, 80)}`;
    if (!checkRateLimit(rateKey, 15, 60 * 1000)) {
      return NextResponse.json(
        { success: false, error: "Too many attempts. Please wait a minute and try again." },
        { status: 429 }
      );
    }

    if (action === "login") {
      const email = typeof body.email === "string" ? body.email : "";
      const password = typeof body.password === "string" ? body.password : "";
      if (!email || !password) {
        return NextResponse.json(
          { success: false, error: "Email and password are required." },
          { status: 400 }
        );
      }

      const authResult = mailStore.authenticate(email, password, clientIp);
      if (!authResult.user) {
        return NextResponse.json(
          { success: false, error: authResult.error || "Invalid email or password." },
          { status: authResult.status || 401 }
        );
      }

      // Enforce MFA for admin accounts when enabled (never issue session cookie before MFA passes!)
      if (authResult.user.role === "admin" && mailStore.isUserMfaEnabled(authResult.user.id)) {
        const mfaCode = typeof body.mfaCode === "string" ? body.mfaCode.trim() : "";
        if (!mfaCode) {
          return NextResponse.json(
            {
              success: false,
              mfaRequired: true,
              error: "MFA verification code is required for administrator sign-in.",
            },
            { status: 401 }
          );
        }
        if (!(await mailStore.verifyAdminMfaCode(authResult.user.id, mfaCode))) {
          await mailStore.addAuditLog(
            "Admin MFA Failed",
            `Invalid MFA code for ${authResult.user.email}`,
            authResult.user.email,
            "denied",
            clientIp
          );
          return NextResponse.json(
            { success: false, mfaRequired: true, error: "Invalid MFA verification code." },
            { status: 401 }
          );
        }
      }

      const { token } = createSession({
        id: authResult.user.id,
        email: authResult.user.email,
        role: authResult.user.role,
      });

      const res = NextResponse.json({
        success: true,
        message: "Sign-in successful.",
        user: authResult.user,
      });
      setSessionCookie(res, token, authResult.user.role);
      return res;
    }

    if (action === "signup") {
      const email = typeof body.email === "string" ? body.email : "";
      const password = typeof body.password === "string" ? body.password : "";
      const name = typeof body.name === "string" ? body.name : "";

      if (!email || !password) {
        return NextResponse.json(
          { success: false, error: "Username/email and password are required." },
          { status: 400 }
        );
      }

      const result = await mailStore.registerUser(name, email, password);
      if (result.error || !result.user) {
        return NextResponse.json(
          {
            success: false,
            error: result.error || `Signup failed. Use a valid @${PRIMARY_DOMAIN} handle.`,
          },
          { status: result.status || 400 }
        );
      }

      const { token } = createSession({
        id: result.user.id,
        email: result.user.email,
        role: result.user.role,
      });

      const res = NextResponse.json(
        {
          success: true,
          message: "Account created successfully.",
          user: result.user,
        },
        { status: 201 }
      );
      setSessionCookie(res, token, result.user.role);
      return res;
    }

    if (action === "mfa_setup" || action === "mfa_verify_enable" || action === "mfa_disable") {
      const auth = await resolveAuthContext(request);
      if (!auth.authenticated || auth.type !== "session" || auth.role !== "admin" || !auth.userId) {
        return NextResponse.json(
          { success: false, error: "Unauthorized: Administrator session required." },
          { status: 401 }
        );
      }
      const adminUser = mailStore.getUserById(auth.userId);
      if (!adminUser || adminUser.role !== "admin" || adminUser.status === "suspended") {
        return NextResponse.json(
          { success: false, error: "Forbidden." },
          { status: 403 }
        );
      }

      if (action === "mfa_setup") {
        const bundle = generateMfaEnrollment(adminUser.email);
        await mailStore.setPendingAdminMfa(
          adminUser.id,
          bundle.secret,
          bundle.recoveryCodeHashes
        );
        return NextResponse.json({
          success: true,
          otpauthUrl: bundle.otpauthUrl,
          manualSecret: bundle.secret,
          recoveryCodes: bundle.recoveryCodes,
        });
      }

      if (action === "mfa_verify_enable") {
        const code = typeof body.code === "string" ? body.code.trim() : "";
        const enabled = await mailStore.enableAdminMfa(adminUser.id, code);
        if (!enabled.ok) {
          return NextResponse.json(
            { success: false, error: enabled.error || "MFA verification failed." },
            { status: 400 }
          );
        }
        return NextResponse.json({ success: true, mfaEnabled: true });
      }

      // mfa_disable requires current password AND valid current MFA code
      const currentPassword = typeof body.password === "string" ? body.password : "";
      const code = typeof body.code === "string" ? body.code.trim() : "";
      const passCheck = mailStore.authenticate(adminUser.email, currentPassword, clientIp);
      if (!passCheck.user) {
        return NextResponse.json({ success: false, error: "Invalid current password." }, { status: 401 });
      }
      if (mailStore.isUserMfaEnabled(adminUser.id) && !(await mailStore.verifyAdminMfaCode(adminUser.id, code))) {
        return NextResponse.json({ success: false, error: "Invalid MFA code." }, { status: 401 });
      }
      await mailStore.disableAdminMfa(adminUser.id, adminUser.email);
      revokeAllUserSessions(adminUser.id, auth.sessionTokenHash);
      return NextResponse.json({ success: true, mfaEnabled: false });
    }

    if (action === "quick_access") {
      return NextResponse.json(
        {
          success: false,
          error:
            "Instant unverified quick access is disabled. Please use standard Sign In with your verified account credentials.",
        },
        { status: 403 }
      );
    }

    return NextResponse.json(
      { success: false, error: "Invalid action." },
      { status: 400 }
    );
  } catch (err) {
    return NextResponse.json(
      { success: false, error: err instanceof Error ? err.message : "Authentication error." },
      { status: 500 }
    );
  }
}
