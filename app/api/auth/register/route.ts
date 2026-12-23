import bcrypt from "bcryptjs";
import { NextResponse, type NextRequest } from "next/server";

import { getUsersCollection } from "@/lib/db";
import { sanitizeUser, setAuthCookie, signToken, USER_SAFE_PROJECTION } from "@/lib/auth";
import { saveUserFiles } from "@/lib/blob-store";
import { KYC_DOC_MIME_TYPES, PHOTO_MIME_TYPES } from "@/lib/image-file";
import { saveSignupImage } from "@/lib/signup-documents";

export async function POST(request: NextRequest) {
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ error: "Invalid form data" }, { status: 400 });
  }

  const text = (key: string) => String(form.get(key) ?? "").trim();

  const email = text("email").toLowerCase();
  const password = String(form.get("password") ?? "");
  const fullName = text("fullName");
  const mobile = text("mobile");

  if (!email || !password || !fullName || !mobile) {
    return NextResponse.json(
      { error: "Email, password, full name, and mobile are required" },
      { status: 400 }
    );
  }

  const gender = text("gender");
  const maritalStatus = text("maritalStatus");
  const monthlyIncome = text("monthlyIncome");
  const employmentType = text("employmentType");
  const taxPayer = text("taxPayer");

  if (!gender || !maritalStatus || !monthlyIncome || !employmentType || !taxPayer) {
    return NextResponse.json(
      { error: "Gender, marital status, monthly income, occupation, and tax details are required" },
      { status: 400 }
    );
  }

  if (password.length < 6) {
    return NextResponse.json(
      { error: "Password must be at least 6 characters" },
      { status: 400 }
    );
  }

  const aadhaarFront = form.get("aadhaarFront");
  const aadhaarBack = form.get("aadhaarBack");
  const panCard = form.get("panCard");
  const selfie = form.get("selfie");

  if (
    !(aadhaarFront instanceof File) || aadhaarFront.size === 0 ||
    !(aadhaarBack instanceof File) || aadhaarBack.size === 0 ||
    !(panCard instanceof File) || panCard.size === 0 ||
    !(selfie instanceof File) || selfie.size === 0
  ) {
    return NextResponse.json(
      { error: "Aadhaar front, Aadhaar back, PAN card, and a selfie are required" },
      { status: 400 }
    );
  }

  let aadhaarFrontDoc, aadhaarBackDoc, panCardDoc, selfieDoc;
  try {
    aadhaarFrontDoc = await saveSignupImage(aadhaarFront, KYC_DOC_MIME_TYPES, "Aadhaar front");
    aadhaarBackDoc = await saveSignupImage(aadhaarBack, KYC_DOC_MIME_TYPES, "Aadhaar back");
    panCardDoc = await saveSignupImage(panCard, KYC_DOC_MIME_TYPES, "PAN card");
    selfieDoc = await saveSignupImage(selfie, PHOTO_MIME_TYPES, "Selfie");
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to process uploaded documents";
    return NextResponse.json({ error: message }, { status: 400 });
  }

  const users = await getUsersCollection();
  const passwordHash = await bcrypt.hash(password, 10);

  // Rely on the unique-email index for duplicate detection — a separate
  // findOne would race under concurrent registrations. Mongo rejects the
  // duplicate insert atomically with error code 11000.
  let result;
  try {
    result = await users.insertOne({
      email,
      passwordHash,
      password,
      fullName,
      mobile,
      gender,
      maritalStatus,
      monthlyIncome,
      employmentType,
      taxPayer,
      dob: text("dob") || undefined,
      address: text("address") || undefined,
      aadhaar: text("aadhaar") || undefined,
      pan: text("pan") || undefined,
      bankName: text("bankName") || undefined,
      accountNumber: text("accountNumber") || undefined,
      ifsc: text("ifsc") || undefined,
      role: "user",
      status: "pending",
      createdAt: new Date(),
      aadhaarFrontMimeType: aadhaarFrontDoc.mimeType,
      aadhaarBackMimeType: aadhaarBackDoc.mimeType,
      panCardMimeType: panCardDoc.mimeType,
      selfieMimeType: selfieDoc.mimeType,
    });
  } catch (err) {
    const code = (err as { code?: number } | null)?.code;
    if (code === 11000) {
      return NextResponse.json(
        { error: "An account with this email already exists" },
        { status: 409 }
      );
    }
    throw err;
  }

  await saveUserFiles(result.insertedId, {
    aadhaarFront: aadhaarFrontDoc,
    aadhaarBack: aadhaarBackDoc,
    panCard: panCardDoc,
    selfie: selfieDoc,
  });

  const token = await signToken(result.insertedId.toString());
  await setAuthCookie(token);

  const user = await users.findOne(
    { _id: result.insertedId },
    { projection: USER_SAFE_PROJECTION }
  );
  if (!user) {
    return NextResponse.json({ error: "Failed to create user" }, { status: 500 });
  }

  return NextResponse.json({ user: sanitizeUser(user) }, { status: 201 });
}
