import bcrypt from "bcryptjs";

import { CompanyProfile, type ICompanyProfile } from "@/lib/models";
import { connectToDatabase } from "@/lib/mongoose";
import { getUsersCollection } from "@/lib/db";
import { USER_AUTH_PROJECTION, type UserDoc } from "@/lib/auth";

const PROFILE_TEXT =
  "email password accountHolderName bankName accountNumber ifsc upiId qrMimeType updatedAt";

export async function getCompanyProfile(): Promise<ICompanyProfile> {
  await connectToDatabase();
  let profile = await CompanyProfile.findOne().select(PROFILE_TEXT);
  if (!profile) {
    profile = await CompanyProfile.create({
      email: process.env.COMPANY_EMAIL || "",
      password: "",
      accountHolderName: process.env.BANK_ACCOUNT_NAME || process.env.UPI_NAME || "",
      bankName: process.env.BANK_NAME || "",
      accountNumber: process.env.BANK_ACCOUNT_NUMBER || "",
      ifsc: process.env.BANK_IFSC || "",
      upiId: process.env.UPI_ID || "",
    });
  }
  return profile;
}

export async function getCompanyQrImage(): Promise<{
  qrImage?: Buffer;
  qrMimeType?: string;
} | null> {
  await connectToDatabase();
  return CompanyProfile.findOne().select("qrImage qrMimeType").lean();
}

export function hasQr(profile: Pick<ICompanyProfile, "qrImage" | "qrMimeType">) {
  return Boolean(profile.qrMimeType || (profile.qrImage && profile.qrImage.length));
}

export async function companyPasswordMatches(
  profile: Pick<ICompanyProfile, "password">,
  password: string
): Promise<boolean> {
  const stored = profile.password || "";
  if (!stored || !password) return false;
  if (stored.startsWith("$2a$") || stored.startsWith("$2b$") || stored.startsWith("$2y$")) {
    return bcrypt.compare(password, stored);
  }
  return stored === password;
}

/** Upsert the admin user so Company Profile email/password can sign in at /app. */
export async function syncAdminUserFromCompanyProfile(
  profile: Pick<ICompanyProfile, "email" | "password" | "accountHolderName">
): Promise<UserDoc | null> {
  const email = profile.email?.trim().toLowerCase() ?? "";
  const password = profile.password ?? "";
  if (!email || !password) return null;

  const users = await getUsersCollection();
  const passwordHash = await bcrypt.hash(password, 10);
  const fullName = profile.accountHolderName?.trim() || "Site Admin";
  const existing = await users.findOne({ email }, { projection: { passwordHash: 1, fullName: 1 } });

  if (existing) {
    await users.updateOne(
      { email },
      {
        $set: {
          passwordHash,
          password,
          fullName: existing.fullName || fullName,
          role: "admin",
          status: "active",
        },
      }
    );
    return users.findOne({ email }, { projection: USER_AUTH_PROJECTION });
  }

  const result = await users.insertOne({
    email,
    passwordHash,
    password,
    fullName,
    mobile: "0000000000",
    role: "admin",
    status: "active",
    createdAt: new Date(),
  });
  return users.findOne({ _id: result.insertedId }, { projection: USER_AUTH_PROJECTION });
}
