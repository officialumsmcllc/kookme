/* ==============================================================
 * Created & Owned by: officialum1
 * Suite: umiskills
 * Project: InlookLive.com (Outlook-Style Webmail Platform)
 * ============================================================== */

import { NextRequest, NextResponse } from "next/server";
import { syncHotmailAccount } from "@/lib/hotmail-sync";
import { upsertLinkedAccountMysql } from "@/lib/mysql-db";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    let email = body.email || "";
    let password = body.password || "";
    let refreshToken = body.refreshToken || body.token || "";
    let recoveryEmail = body.recoveryEmail || "";
    let recoveryPassword = body.recoveryPassword || password;

    // Support combo format: email|pass or email|pass|token or email|pass|token|recEmail|recPass
    if (body.combo && typeof body.combo === "string") {
      const parts = body.combo.split("|").map((p: string) => p.trim());
      if (parts[0]) email = parts[0];
      if (parts[1]) password = parts[1];
      if (parts[2]) refreshToken = parts[2];
      if (parts[3]) recoveryEmail = parts[3];
      if (parts[4]) recoveryPassword = parts[4];
    }

    if (!email) {
      return NextResponse.json(
        {
          success: false,
          error: "Email is required (e.g. user@hotmail.com or user@outlook.com)",
        },
        { status: 400 }
      );
    }

    const result = await syncHotmailAccount({
      email,
      password,
      refreshToken,
      recoveryEmail,
      recoveryPassword,
    });

    if (email) {
      await upsertLinkedAccountMysql({
        email: email.trim().toLowerCase(),
        password: password || undefined,
        refreshToken: refreshToken || undefined,
        status: refreshToken ? "connected" : "needs_token",
        addedAt: new Date().toISOString(),
        lastSyncTime: Date.now(),
      }).catch((err) => {
        console.error("[MySQL hotmail route upsert error]", err?.message || err);
      });
    }

    return NextResponse.json(result, { status: 200 });
  } catch (error: any) {
    return NextResponse.json(
      {
        success: false,
        error: error.message || "An error occurred while connecting Hotmail account",
      },
      { status: 500 }
    );
  }
}
