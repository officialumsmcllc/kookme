/* ==============================================================
 * Created & Owned by: officialum1
 * Suite: umiskills
 * Project: InlookLive.com (Microsoft Device Code API - Disabled)
 * ============================================================== */

import { NextRequest, NextResponse } from "next/server";
import { resolveAuthContext } from "@/lib/auth-session";

export async function POST(request: NextRequest) {
  const auth = await resolveAuthContext(request);
  if (!auth.authenticated || auth.type !== "session") {
    return NextResponse.json(
      { success: false, error: "Authentication required." },
      { status: 401 }
    );
  }

  return NextResponse.json(
    {
      success: false,
      disabled: true,
      error:
        "Microsoft Device Code token generation is disabled to prevent unverified account linking and returning provider refresh tokens to the browser.",
    },
    { status: 501 }
  );
}
