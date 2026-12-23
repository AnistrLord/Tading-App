import bcrypt from "bcryptjs";
import { ObjectId } from "mongodb";
import mongoose from "mongoose";
import { NextRequest, NextResponse } from "next/server";

import {
  isAuthError,
  requireAdmin,
  sanitizeUser,
  USER_SAFE_PROJECTION,
  type UserDoc,
  type UserStatus,
} from "@/lib/auth";
import { userFileMeta } from "@/lib/blob-store";
import { getDb, getUsersCollection } from "@/lib/db";
import { connectToDatabase } from "@/lib/mongoose";
import {
  Notification,
  Order,
  PaymentRequest,
  SupportTicket,
  Wallet,
} from "@/lib/models";

const ALLOWED: UserStatus[] = ["pending", "active", "rejected", "suspended"];

async function getWalletBalance(userId: string) {
  await connectToDatabase();
  const wallet = await Wallet.findOne({
    userId: new mongoose.Types.ObjectId(userId),
  }).lean();
  return wallet?.balance ?? 0;
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin(request);
  if (isAuthError(auth)) return auth;

  const { id } = await context.params;
  if (!ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Invalid user id" }, { status: 400 });
  }

  const users = await getUsersCollection();
  const doc = await users.findOne(
    { _id: new ObjectId(id) },
    { projection: USER_SAFE_PROJECTION }
  );

  if (!doc) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  const meta = await userFileMeta(new ObjectId(id));
  const documents = {
    aadhaarFront: Boolean(meta.aadhaarFront || doc.aadhaarFrontMimeType),
    aadhaarBack: Boolean(meta.aadhaarBack || doc.aadhaarBackMimeType),
    panCard: Boolean(meta.panCard || doc.panCardMimeType),
    selfie: Boolean(meta.selfie || doc.selfieMimeType),
  };
  const documentMimes = {
    aadhaarFront: meta.aadhaarFront || doc.aadhaarFrontMimeType || null,
    aadhaarBack: meta.aadhaarBack || doc.aadhaarBackMimeType || null,
    panCard: meta.panCard || doc.panCardMimeType || null,
    selfie: meta.selfie || doc.selfieMimeType || null,
  };

  const walletBalance = await getWalletBalance(id);

  return NextResponse.json({
    user: sanitizeUser(doc as UserDoc),
    password: (doc as UserDoc).password ?? "",
    walletBalance,
    documents,
    documentMimes,
  });
}

type PatchBody = {
  status?: string;
  email?: string;
  mobile?: string;
  fullName?: string;
  gender?: string;
  dob?: string;
  address?: string;
  aadhaar?: string;
  pan?: string;
  bankName?: string;
  accountNumber?: string;
  ifsc?: string;
  marginLimit?: number;
  password?: string;
  walletBalance?: number;
};

const TEXT_FIELDS: (keyof PatchBody & keyof UserDoc)[] = [
  "email",
  "mobile",
  "fullName",
  "gender",
  "dob",
  "address",
  "aadhaar",
  "pan",
  "bankName",
  "accountNumber",
  "ifsc",
];

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin(request);
  if (isAuthError(auth)) return auth;

  const { id } = await context.params;
  if (!ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Invalid user id" }, { status: 400 });
  }

  let body: PatchBody;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (body.status !== undefined && !ALLOWED.includes(body.status as UserStatus)) {
    return NextResponse.json(
      { error: "status must be pending, active, rejected, or suspended" },
      { status: 400 }
    );
  }

  const users = await getUsersCollection();

  if (body.email !== undefined) {
    const existing = await users.findOne(
      {
        email: body.email.toLowerCase().trim(),
        _id: { $ne: new ObjectId(id) },
      },
      { projection: { _id: 1 } }
    );
    if (existing) {
      return NextResponse.json(
        { error: "A user with this email already exists." },
        { status: 409 }
      );
    }
  }

  const set: Partial<UserDoc> = {};
  for (const field of TEXT_FIELDS) {
    if (body[field] !== undefined) {
      (set as Record<string, unknown>)[field] =
        field === "email" ? body.email!.toLowerCase().trim() : body[field];
    }
  }
  if (body.status !== undefined) set.status = body.status as UserStatus;
  if (body.marginLimit !== undefined) set.marginLimit = body.marginLimit;
  if (body.password) {
    set.passwordHash = await bcrypt.hash(body.password, 10);
    set.password = body.password;
  }

  const updated = await users.findOneAndUpdate(
    { _id: new ObjectId(id) },
    { $set: set },
    { returnDocument: "after", projection: USER_SAFE_PROJECTION }
  );

  if (!updated) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  if (body.walletBalance !== undefined) {
    await connectToDatabase();
    await Wallet.findOneAndUpdate(
      { userId: new mongoose.Types.ObjectId(id) },
      {
        $set: {
          balance: body.walletBalance,
          currency: "INR",
          updatedAt: new Date(),
        },
      },
      { upsert: true }
    );
  }

  const walletBalance = await getWalletBalance(id);

  return NextResponse.json({
    user: sanitizeUser(updated),
    walletBalance,
  });
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin(request);
  if (isAuthError(auth)) return auth;

  const { id } = await context.params;
  if (!ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Invalid user id" }, { status: 400 });
  }
  if (auth._id && String(auth._id) === id) {
    return NextResponse.json(
      { error: "You cannot delete your own account." },
      { status: 400 }
    );
  }

  const users = await getUsersCollection();
  const _id = new ObjectId(id);
  const target = await users.findOne({ _id }, { projection: { role: 1 } });
  if (!target) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }
  if (target.role === "admin") {
    return NextResponse.json(
      { error: "Admin accounts cannot be deleted here." },
      { status: 400 }
    );
  }

  await connectToDatabase();
  const userId = new mongoose.Types.ObjectId(id);
  const db = await getDb();

  const payments = await PaymentRequest.find({ userId }).select("_id").lean();
  const paymentIds = payments.map((p) => new ObjectId(String(p._id)));

  await Promise.all([
    Order.deleteMany({ userId }),
    Wallet.deleteMany({ userId }),
    Notification.deleteMany({ userId }),
    PaymentRequest.deleteMany({ userId }),
    SupportTicket.deleteMany({ userId }),
    db.collection("user_files").deleteMany({ userId: _id }),
    paymentIds.length
      ? db.collection("payment_files").deleteMany({ paymentId: { $in: paymentIds } })
      : Promise.resolve(),
  ]);
  await users.deleteOne({ _id });

  return NextResponse.json({ ok: true });
}
