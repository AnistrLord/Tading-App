import { NextResponse, type NextRequest } from "next/server";

import { isAdminUser, sanitizeUser, setAuthCookie, signToken } from "@/lib/auth";
import { resolveLoginUser } from "@/lib/login";

export async function POST(request: NextRequest) {
  let body: { email?: string; password?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const email = body.email?.trim().toLowerCase() ?? "";
  const password = body.password ?? "";

  if (!email || !password) {
    return NextResponse.json(
      { error: "Email and password are required" },
      { status: 400 }
    );
  }

  const user = await resolveLoginUser(email, password);

  if (!user || !isAdminUser(user)) {
    return NextResponse.json(
      { error: "No admin account found" },
      { status: 401 }
    );
  }

  const token = await signToken(user._id!.toString());
  await setAuthCookie(token);

  return NextResponse.json({ user: sanitizeUser(user) });
}
