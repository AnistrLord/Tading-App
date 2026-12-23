import { NextRequest, NextResponse } from "next/server";
import { isAuthError, requireAdmin } from "@/lib/auth";
import { getCompanyProfile, hasQr, syncAdminUserFromCompanyProfile } from "@/lib/company-profile";

const MAX_QR_BYTES = 2 * 1024 * 1024;
const IMAGE_TYPES = new Set(["image/png", "image/jpeg", "image/webp", "image/gif", "image/svg+xml"]);

function publicFields(profile: Awaited<ReturnType<typeof getCompanyProfile>>) {
  return {
    email: profile.email || "",
    password: profile.password || "",
    accountHolderName: profile.accountHolderName || "",
    bankName: profile.bankName || "",
    accountNumber: profile.accountNumber || "",
    ifsc: profile.ifsc || "",
    upiId: profile.upiId || "",
    hasQr: hasQr(profile),
    qrUrl: hasQr(profile) ? `/api/wallet/deposit-qr?t=${profile.updatedAt?.getTime() ?? Date.now()}` : "",
  };
}

export async function GET(request: NextRequest) {
  const auth = await requireAdmin(request);
  if (isAuthError(auth)) return auth;

  const profile = await getCompanyProfile();
  return NextResponse.json(publicFields(profile));
}

export async function PUT(request: NextRequest) {
  const auth = await requireAdmin(request);
  if (isAuthError(auth)) return auth;

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ error: "Invalid form data" }, { status: 400 });
  }

  const profile = await getCompanyProfile();
  profile.email = String(form.get("email") ?? "").trim();
  profile.password = String(form.get("password") ?? "");
  profile.accountHolderName = String(form.get("accountHolderName") ?? "").trim();
  profile.bankName = String(form.get("bankName") ?? "").trim();
  profile.accountNumber = String(form.get("accountNumber") ?? "").trim();
  profile.ifsc = String(form.get("ifsc") ?? "").trim().toUpperCase();
  profile.upiId = String(form.get("upiId") ?? "").trim();

  const file = form.get("qr");
  if (file instanceof File && file.size > 0) {
    if (file.size > MAX_QR_BYTES) {
      return NextResponse.json({ error: "QR image must be under 2MB." }, { status: 400 });
    }
    const type = file.type || "image/png";
    if (!IMAGE_TYPES.has(type)) {
      return NextResponse.json({ error: "QR must be a PNG, JPEG, WebP, GIF, or SVG image." }, { status: 400 });
    }
    profile.qrImage = Buffer.from(await file.arrayBuffer());
    profile.qrMimeType = type;
  }

  profile.updatedAt = new Date();
  await profile.save();
  await syncAdminUserFromCompanyProfile(profile);

  return NextResponse.json(publicFields(profile));
}
