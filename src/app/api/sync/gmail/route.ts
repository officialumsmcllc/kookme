/* ==============================================================
 * Created & Owned by: officialum1
 * Suite: umiskills
 * Project: InlookLive.com (Outlook-Style Webmail Platform)
 * ============================================================== */

import { NextRequest, NextResponse } from "next/server";
import {
  syncGmailWithOAuth,
  syncGmailWithAppPassword,
} from "@/lib/gmail-sync";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const method = body.method || "oauth";

    if (method === "oauth") {
      const { email, clientId, clientSecret, refreshToken } = body;
      if (!email || !refreshToken) {
        return NextResponse.json(
          {
            success: false,
            error: "Parameters 'email' and 'refreshToken' are required for Google OAuth2 sync",
          },
          { status: 400 }
        );
      }

      const result = await syncGmailWithOAuth({
        email,
        clientId: clientId || "",
        clientSecret: clientSecret || "",
        refreshToken,
      });

      return NextResponse.json(result, { status: 200 });
    } else if (method === "app_password") {
      const { email, appPassword } = body;
      if (!email || !appPassword) {
        return NextResponse.json(
          {
            success: false,
            error: "Parameters 'email' and 'appPassword' are required for App Password sync",
          },
          { status: 400 }
        );
      }

      const result = await syncGmailWithAppPassword({
        email,
        appPassword,
      });

      return NextResponse.json(result, { status: 200 });
    } else {
      return NextResponse.json(
        { success: false, error: "Invalid sync method. Choose 'oauth' or 'app_password'." },
        { status: 400 }
      );
    }
  } catch (error: any) {
    return NextResponse.json(
      {
        success: false,
        error: error.message || "An error occurred during Gmail synchronization",
      },
      { status: 500 }
    );
  }
}
