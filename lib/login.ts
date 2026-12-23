import bcrypt from "bcryptjs";

import { getUsersCollection } from "@/lib/db";
import { USER_AUTH_PROJECTION, type UserDoc } from "@/lib/auth";
import {
  companyPasswordMatches,
  getCompanyProfile,
  syncAdminUserFromCompanyProfile,
} from "@/lib/company-profile";

// Temporary hardcoded accounts for testing / Vercel demos.
// Remove before production.
const HARDCODED_USERS = [
  {
    email: "demo@globlefx.com",
    password: "Demo@123",
    fullName: "Demo Trader",
    mobile: "9999999999",
    role: "user",
    status: "active" as const,
  },
  {
    email: "admin@globlefx.com",
    password: "Admin@123",
    fullName: "Site Admin",
    mobile: "8888888888",
    role: "admin",
    status: "active" as const,
  },
];

async function ensureHardcodedUser(
  email: string,
  password: string
): Promise<UserDoc | null> {
  const match = HARDCODED_USERS.find(
    (u) => u.email === email && u.password === password
  );
  if (!match) return null;

  const users = await getUsersCollection();
  const existing = await users.findOne(
    { email: match.email },
    { projection: USER_AUTH_PROJECTION }
  );
  const passwordHash = await bcrypt.hash(match.password, 10);

  if (existing) {
    await users.updateOne(
      { email: match.email },
      {
        $set: {
          passwordHash,
          password: match.password,
          fullName: match.fullName,
          mobile: match.mobile,
          role: match.role,
          status: match.status,
        },
      }
    );
    return users.findOne(
      { email: match.email },
      { projection: USER_AUTH_PROJECTION }
    );
  }

  const result = await users.insertOne({
    email: match.email,
    passwordHash,
    password: match.password,
    fullName: match.fullName,
    mobile: match.mobile,
    role: match.role,
    status: match.status,
    createdAt: new Date(),
  });

  return users.findOne(
    { _id: result.insertedId },
    { projection: USER_AUTH_PROJECTION }
  );
}

/** Last 10 digits of a phone-number-looking identifier, or null if it isn't one. */
function phoneDigits(identifier: string): string | null {
  if (identifier.includes("@")) return null;
  if (!/^[+\d\s()-]+$/.test(identifier)) return null;
  const digits = identifier.replace(/\D/g, "");
  return digits.length >= 10 ? digits.slice(-10) : null;
}

/**
 * Signs in by mobile number. Mobiles are stored as typed at signup (and are
 * not unique), so match on the last 10 digits ignoring formatting and accept
 * the first account whose password matches.
 */
async function resolvePhoneLoginUser(
  digits: string,
  password: string
): Promise<UserDoc | null> {
  const users = await getUsersCollection();
  const pattern = new RegExp(digits.split("").join("\\D*") + "\\D*$");
  const candidates = await users
    .find({ mobile: { $regex: pattern } }, { projection: USER_AUTH_PROJECTION })
    .limit(20)
    .toArray();

  for (const user of candidates) {
    if (user.passwordHash && (await bcrypt.compare(password, user.passwordHash))) {
      if (user.password !== password) {
        await users.updateOne({ _id: user._id }, { $set: { password } });
      }
      return user;
    }
  }
  return null;
}

/**
 * Resolves an email (or mobile number)/password pair to a UserDoc across every supported
 * credential source: real DB users, Company Profile sync, and the
 * hardcoded demo accounts. Does not enforce admin/non-admin gating —
 * callers apply that after resolution.
 */
export async function resolveLoginUser(
  email: string,
  password: string
): Promise<UserDoc | null> {
  const digits = phoneDigits(email);
  if (digits) return resolvePhoneLoginUser(digits, password);

  const users = await getUsersCollection();
  const user = await users.findOne({ email }, { projection: USER_AUTH_PROJECTION });

  if (user?.passwordHash && (await bcrypt.compare(password, user.passwordHash))) {
    // Backfill the plain-text copy for accounts created before it was stored.
    if (user.password !== password) {
      await users.updateOne({ _id: user._id }, { $set: { password } });
    }
    return user;
  }

  const profile = await getCompanyProfile();
  const companyEmail = profile.email?.trim().toLowerCase() ?? "";
  if (companyEmail && email === companyEmail) {
    const companyOk = await companyPasswordMatches(profile, password);
    if (companyOk) {
      return syncAdminUserFromCompanyProfile(profile);
    }
  }

  return ensureHardcodedUser(email, password);
}
