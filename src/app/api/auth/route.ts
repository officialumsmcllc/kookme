/* ==============================================================
 * Created & Owned by: officialum1
 * Suite: umiskills
 * Project: InlookLive.com (Outlook-Style Webmail Platform)
 * ============================================================== */

import { NextRequest, NextResponse } from "next/server";
import { mailStore } from "@/lib/mail-store";
import { getSettingMysql } from "@/lib/mysql-db";

export async function POST(request: NextRequest) {
  try {
    const clientIp = (request.headers.get("x-forwarded-for") || "").split(",")[0].trim();
    if (clientIp) {
      const blockedIps = (await getSettingMysql<string[]>("blocked_ips").catch(() => [])) || [];
      if (blockedIps.includes(clientIp)) {
        return NextResponse.json(
          { success: false, error: "Access denied: Your IP has been blocked by administrator." },
          { status: 403 }
        );
      }
    }
    const body = await request.json();
    const { action, email, password, name } = body;

    if (action === "login") {
      if (!email) {
        return NextResponse.json(
          { success: false, error: "Please enter your email address." },
          { status: 400 }
        );
      }
      const user = mailStore.authenticate(email, password || "password123");
      if (!user) {
        return NextResponse.json(
          { success: false, error: "Invalid email or password. Please try again." },
          { status: 401 }
        );
      }
      if (user.status === "suspended") {
        return NextResponse.json(
          { success: false, error: "This account has been suspended by system administrator." },
          { status: 403 }
        );
      }
      let adminToken: string | undefined;
      if (user.role === "admin") {
        const dbPass = await getSettingMysql<string>("admin_password").catch(() => null);
        adminToken = (dbPass && dbPass.trim()) || process.env.ADMIN_SECRET || "inlook_sentinel_master_auth";
      }
      return NextResponse.json({
        success: true,
        message: "Sign-in successful",
        user,
        ...(adminToken ? { adminToken } : {}),
      });
    }

    if (action === "signup") {
      if (!email || !password) {
        return NextResponse.json(
          { success: false, error: "Email and password are required." },
          { status: 400 }
        );
      }
      const result = mailStore.registerUser(name || "", email, password);
      if (result.error) {
        return NextResponse.json(
          { success: false, error: result.error },
          { status: 400 }
        );
      }
      return NextResponse.json({
        success: true,
        message: "Account created successfully",
        user: result.user,
      });
    }

    if (action === "quick_access") {
      // Haromail style combo "email:password" or pure email address
      const raw = (email || "").trim();
      let targetEmail = raw;
      let targetPass = "password123";
      if (raw.includes(":")) {
        const parts = raw.split(":");
        targetEmail = parts[0];
        targetPass = parts[1];
      }

      let user = mailStore.authenticate(targetEmail, targetPass);
      if (!user) {
        // Auto-provision if doesn't exist yet (Haromail style instant inbox access)
        const reg = mailStore.registerUser(targetEmail.split("@")[0], targetEmail, targetPass);
        user = reg.user || null;
      }

      return NextResponse.json({
        success: true,
        message: "Instant Webmail access granted",
        user,
      });
    }

    return NextResponse.json(
      { success: false, error: "Invalid action" },
      { status: 400 }
    );
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
