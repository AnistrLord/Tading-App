import { SignJWT, jwtVerify } from "jose";
import { ObjectId } from "mongodb";
import { NextResponse, type NextRequest } from "next/server";
import { cookies } from "next/headers";

import { getUsersCollection } from "@/lib/db";

export type UserStatus = "pending" | "active" | "rejected" | "suspended";

export interface UserDoc {
  _id?: ObjectId;
  email: string;
  passwordHash: string;
  // Demo only: plain-text copy so admins can view/edit it. Login uses passwordHash.
  password?: string;
  fullName: string;
  mobile: string;
  gender?: string;
  maritalStatus?: string;
  monthlyIncome?: string;
  employmentType?: string;
  taxPayer?: string;
  dob?: string;
  address?: string;
  aadhaar?: string;
  pan?: string;
  bankName?: string;
  accountNumber?: string;
  ifsc?: string;
  createdAt: Date;
  role?: string;
  status?: UserStatus;
  marginLimit?: number;
  bulktrade?: boolean;
  aadhaarFrontImage?: Buffer;
  aadhaarFrontMimeType?: string;
  aadhaarBackImage?: Buffer;
  aadhaarBackMimeType?: string;
  panCardImage?: Buffer;
  panCardMimeType?: string;
  selfieImage?: Buffer;
  selfieMimeType?: string;
}

export type SafeUser = Omit<UserDoc, "passwordHash" | "password">;

export const AUTH_COOKIE = "token";

/** Sessions end after this long without activity. The client renews the
 *  token through /api/auth/refresh while the user is using the app. */
export const SESSION_TTL_SECONDS = 15 * 60;

function getSecret(): Uint8Array {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("JWT_SECRET is not set in the environment");
  }
  return new TextEncoder().encode(secret);
}

export const USER_AUTH_PROJECTION = {
  aadhaarFrontImage: 0,
  aadhaarBackImage: 0,
  panCardImage: 0,
  selfieImage: 0,
} as const;

export const USER_SAFE_PROJECTION = {
  passwordHash: 0,
  ...USER_AUTH_PROJECTION,
} as const;

export function sanitizeUser(user: UserDoc): SafeUser {
  const {
    passwordHash,
    password,
    aadhaarFrontImage,
    aadhaarBackImage,
    panCardImage,
    selfieImage,
    ...safe
  } = user;
  void passwordHash;
  void password;
  void aadhaarFrontImage;
  void aadhaarBackImage;
  void panCardImage;
  void selfieImage;
  return safe;
}

/** Existing users without status are treated as active. */
export function isUserActive(user: Pick<SafeUser, "status">): boolean {
  return !user.status || user.status === "active";
}

export function isAdminUser(user: Pick<SafeUser, "role" | "email">): boolean {
  return user.role === "admin" || user.email.toLowerCase().includes("admin");
}

export async function signToken(userId: string): Promise<string> {
  return new SignJWT({})
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_TTL_SECONDS}s`)
    .sign(getSecret());
}

export async function verifyToken(token: string): Promise<string | null> {
  try {
    const { payload } = await jwtVerify(token, getSecret());
    return payload.sub ?? null;
  } catch {
    return null;
  }
}

export async function getAuthUser(
  request: NextRequest
): Promise<SafeUser | null> {
  const token = request.cookies.get(AUTH_COOKIE)?.value;
  if (!token) return null;

  const userId = await verifyToken(token);
  if (!userId || !ObjectId.isValid(userId)) return null;

  const users = await getUsersCollection();
  const user = await users.findOne(
    { _id: new ObjectId(userId) },
    { projection: USER_SAFE_PROJECTION }
  );
  if (!user) return null;

  return sanitizeUser(user);
}

export async function requireAuth(
  request: NextRequest
): Promise<SafeUser | NextResponse> {
  const user = await getAuthUser(request);
  if (!user || !user._id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return user;
}

export async function requireActiveUser(
  request: NextRequest
): Promise<SafeUser | NextResponse> {
  const result = await requireAuth(request);
  if (result instanceof NextResponse) return result;

  if (result.status === "rejected" || result.status === "suspended") {
    return NextResponse.json(
      {
        error: "Account is not allowed to access this resource",
        status: result.status,
      },
      { status: 403 }
    );
  }

  if (!isUserActive(result)) {
    return NextResponse.json(
      {
        error: "Account pending approval",
        status: result.status ?? "pending",
      },
      { status: 403 }
    );
  }

  return result;
}

export async function requireAdmin(
  request: NextRequest
): Promise<SafeUser | NextResponse> {
  const result = await requireAuth(request);
  if (result instanceof NextResponse) return result;

  if (!isAdminUser(result)) {
    return NextResponse.json(
      { error: "Forbidden: Admin access required" },
      { status: 403 }
    );
  }

  return result;
}

export function isAuthError(
  value: SafeUser | NextResponse
): value is NextResponse {
  return value instanceof NextResponse;
}

export async function setAuthCookie(token: string): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(AUTH_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.NODE_ENV === "production",
    maxAge: SESSION_TTL_SECONDS,
  });
}

export async function clearAuthCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(AUTH_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.NODE_ENV === "production",
    maxAge: 0,
  });
}
