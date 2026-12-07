/* ==============================================================
 * Created & Owned by: officialum1
 * Suite: umiskills
 * Project: InlookLive.com (Outlook-Style Webmail Platform)
 * ============================================================== */

import { NextRequest, NextResponse } from "next/server";
import { recordPageViewMysql, getAnalyticsSummaryMysql } from "@/lib/mysql-db";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const pagePath = typeof body.path === "string" ? body.path : "/";
    const referrer = typeof body.referrer === "string" ? body.referrer : "";
    const visitorId =
      typeof body.visitorId === "string" && body.visitorId
        ? body.visitorId
        : request.headers.get("x-forwarded-for") || "anon";

    await recordPageViewMysql(pagePath, referrer, visitorId);
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ success: false }, { status: 500 });
  }
}

export async function GET() {
  try {
    const summary = await getAnalyticsSummaryMysql();
    return NextResponse.json({ success: true, ...summary });
  } catch {
    return NextResponse.json({ success: false, totalViews: 0, todayViews: 0, liveVisitors: 0, topPages: [] });
  }
}
