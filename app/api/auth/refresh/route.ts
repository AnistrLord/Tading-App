import { NextResponse, type NextRequest } from "next/server";

import { getAuthUser, setAuthCookie, signToken } from "@/lib/auth";

/** Re-issues the session token so an active user isn't logged out. Only
 *  works while the current token is still valid. */
export async function POST(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user || !user._id) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const token = await signToken(user._id.toString());
  await setAuthCookie(token);

  return NextResponse.json({ ok: true });
}
