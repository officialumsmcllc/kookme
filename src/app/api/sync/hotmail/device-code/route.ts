/* ==============================================================
 * Created & Owned by: officialum1
 * Suite: umiskills
 * Project: InlookLive.com (Microsoft OAuth2 Device Code Token Generator)
 * ============================================================== */

import { NextRequest, NextResponse } from "next/server";
import { DEFAULT_MICROSOFT_CLIENT_ID, saveLinkedAccount, syncHotmailAccount } from "@/lib/hotmail-sync";
import { upsertLinkedAccountMysql } from "@/lib/mysql-db";

const DEVICE_CODE_URL = "https://login.microsoftonline.com/consumers/oauth2/v2.0/devicecode";
const TOKEN_URL = "https://login.microsoftonline.com/consumers/oauth2/v2.0/token";
const SCOPE = "https://graph.microsoft.com/Mail.Read User.Read offline_access";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const action = body.action || "start";

    if (action === "start") {
      const res = await fetch(DEVICE_CODE_URL, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          client_id: DEFAULT_MICROSOFT_CLIENT_ID,
          scope: SCOPE,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.device_code || !data.user_code) {
        return NextResponse.json(
          {
            success: false,
            error: data.error_description || data.error || "Failed to start Microsoft Device Code flow",
          },
          { status: 400 }
        );
      }

      const verificationUri = data.verification_uri || "https://microsoft.com/devicelogin";
      const verificationUriComplete = data.verification_uri_complete || verificationUri;

      return NextResponse.json({
        success: true,
        deviceCode: data.device_code,
        userCode: data.user_code,
        verificationUri,
        verificationUriComplete,
        expiresIn: data.expires_in || 900,
        interval: data.interval || 5,
      });
    }

    if (action === "poll") {
      const deviceCode = (body.deviceCode || "").trim();
      if (!deviceCode) {
        return NextResponse.json(
          { success: false, error: "deviceCode is required for polling" },
          { status: 400 }
        );
      }

      const tokenRes = await fetch(TOKEN_URL, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          client_id: DEFAULT_MICROSOFT_CLIENT_ID,
          grant_type: "urn:ietf:params:oauth:grant-type:device_code",
          device_code: deviceCode,
        }),
      });

      const tokenData = await tokenRes.json();

      if (tokenData.error === "authorization_pending" || tokenData.error === "slow_down") {
        return NextResponse.json({
          success: true,
          status: "pending",
        });
      }

      if (!tokenRes.ok || !tokenData.refresh_token || !tokenData.access_token) {
        return NextResponse.json(
          {
            success: false,
            status: "failed",
            error: tokenData.error_description || tokenData.error || "Microsoft authorization failed or expired",
          },
          { status: 400 }
        );
      }

      // Fetch user's Outlook/Hotmail email from JWT (id_token / access_token) or Microsoft Graph /me
      let detectedEmail = (body.email || "").trim().toLowerCase();
      if (!detectedEmail) {
        for (const jwt of [tokenData.id_token, tokenData.access_token]) {
          if (typeof jwt === "string" && jwt.includes(".")) {
            try {
              const payload = JSON.parse(Buffer.from(jwt.split(".")[1], "base64url").toString("utf8"));
              const jwtEmail = payload.email || payload.preferred_username || payload.upn || payload.unique_name || "";
              if (jwtEmail && String(jwtEmail).includes("@")) {
                detectedEmail = String(jwtEmail).trim().toLowerCase();
                break;
              }
            } catch {
              // ignore non-JWT tokens
            }
          }
        }
      }
      if (!detectedEmail) {
        try {
          const meRes = await fetch("https://graph.microsoft.com/v1.0/me", {
            headers: { Authorization: `Bearer ${tokenData.access_token}` },
          });
          if (meRes.ok) {
            const meData = await meRes.json();
            const graphEmail = meData.mail || meData.userPrincipalName || "";
            if (graphEmail) {
              detectedEmail = graphEmail.trim().toLowerCase();
            }
          }
        } catch {
          // Fallback to provided email if /me fails
        }
      }

      if (!detectedEmail) {
        return NextResponse.json({
          success: true,
          status: "authorized",
          email: "",
          refreshToken: tokenData.refresh_token,
          message: "Token generated! Enter your Outlook email to finish linking.",
        });
      }

      saveLinkedAccount({
        email: detectedEmail,
        refreshToken: tokenData.refresh_token,
        status: "connected",
      });
      await upsertLinkedAccountMysql({
        email: detectedEmail,
        refreshToken: tokenData.refresh_token,
        status: "connected",
        addedAt: new Date().toISOString(),
        lastSyncTime: Date.now(),
      }).catch(() => {});

      // Persist & pull initial live messages into InlookLive (never block returning the token if sync fails)
      let latestOtp: string | undefined;
      let syncedCount = 0;
      let syncMessage = "Token generated & Outlook connected!";
      try {
        const syncRes = await syncHotmailAccount({
          email: detectedEmail,
          refreshToken: tokenData.refresh_token,
        });
        latestOtp = syncRes.latestOtp;
        syncedCount = syncRes.syncedCount;
        syncMessage = syncRes.message;
      } catch (syncErr: any) {
        syncMessage = `Token generated! (Initial sync note: ${syncErr?.message || "ready"})`;
      }

      return NextResponse.json({
        success: true,
        status: "authorized",
        email: detectedEmail,
        refreshToken: tokenData.refresh_token,
        latestOtp,
        syncedCount,
        message: syncMessage,
      });
    }

    return NextResponse.json({ success: false, error: "Invalid action" }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || "Internal server error" },
      { status: 500 }
    );
  }
}
