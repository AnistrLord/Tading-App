import { NextRequest, NextResponse } from "next/server";
import { isAuthError, requireActiveUser } from "@/lib/auth";
import { getCompanyQrImage, hasQr } from "@/lib/company-profile";

export async function GET(request: NextRequest) {
  const auth = await requireActiveUser(request);
  if (isAuthError(auth)) return auth;

  const profile = await getCompanyQrImage();
  if (!profile || !hasQr(profile) || !profile.qrImage) {
    return NextResponse.json({ error: "QR code not set" }, { status: 404 });
  }

  const bytes = new Uint8Array(profile.qrImage);
  return new NextResponse(bytes, {
    headers: {
      "Content-Type": profile.qrMimeType || "image/png",
      "Cache-Control": "private, max-age=60",
    },
  });
}
