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
      { error: "Email or mobile number and password are required" },
      { status: 400 }
    );
  }

  const user = await resolveLoginUser(email, password);

  if (!user) {
    return NextResponse.json(
      { error: "Invalid email/mobile number or password" },
      { status: 401 }
    );
  }

  if (isAdminUser(user)) {
    return NextResponse.json({ error: "No user found" }, { status: 401 });
  }

  if (user.status === "rejected") {
    return NextResponse.json(
      {
        error: "Your account application was rejected. Contact support.",
        status: "rejected",
      },
      { status: 403 }
    );
  }

  if (user.status === "suspended") {
    return NextResponse.json(
      {
        error: "Your account has been suspended. Contact support.",
        status: "suspended",
      },
      { status: 403 }
    );
  }

  const token = await signToken(user._id!.toString());
  await setAuthCookie(token);

  return NextResponse.json({ user: sanitizeUser(user) });
}
