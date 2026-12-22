/* ==============================================================
 * Created & Owned by: officialum1
 * Suite: umiskills
 * Project: InlookLive.com (Analytics API - Admin Read Protected)
 * ============================================================== */

import { NextRequest, NextResponse } from "next/server";
import { recordPageViewMysql, getAnalyticsSummaryMysql, isMysqlEnabled } from "@/lib/mysql-db";
import { resolveAuthContext } from "@/lib/auth-session";
import { getTrustedClientIp } from "@/lib/security";

export async function POST(request: NextRequest) {
  try {
    if (!isMysqlEnabled()) {
      return NextResponse.json(
        { success: false, available: false, error: "Analytics storage is not configured." },
        { status: 503 }
      );
    }
    const body = await request.json().catch(() => ({}));
    const pagePath = typeof body.path === "string" ? body.path.slice(0, 255) : "/";
    const referrer = typeof body.referrer === "string" ? body.referrer.slice(0, 255) : "";
    const visitorId =
      typeof body.visitorId === "string" && body.visitorId.trim()
        ? body.visitorId.trim().slice(0, 64)
        : getTrustedClientIp(request.headers);

    const recorded = await recordPageViewMysql(pagePath, referrer, visitorId);
    return NextResponse.json({ success: recorded });
  } catch {
    return NextResponse.json({ success: false }, { status: 500 });
  }
}

export async function GET(request: NextRequest) {
  const auth = await resolveAuthContext(request);
  if (!auth.authenticated || auth.type !== "session" || auth.role !== "admin") {
    return NextResponse.json({ success: false, error: "Unauthorized." }, { status: 401 });
  }
  try {
    const summary = await getAnalyticsSummaryMysql();
    return NextResponse.json({ success: true, ...summary });
  } catch {
    return NextResponse.json(
      { success: false, available: false, totalViews: 0, todayViews: 0, liveVisitors: 0, topPages: [] },
      { status: 500 }
    );
  }
}
