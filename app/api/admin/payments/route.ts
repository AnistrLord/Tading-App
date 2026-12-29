import { NextRequest, NextResponse } from "next/server";
import { ObjectId } from "mongodb";

import { isAuthError, requireAdmin } from "@/lib/auth";
import { getUsersCollection } from "@/lib/db";
import { connectToDatabase } from "@/lib/mongoose";
import { PaymentRequest } from "@/lib/models";

const PAYMENT_LIST_SELECT = "-screenshotImage";

export async function GET(request: NextRequest) {
  const auth = await requireAdmin(request);
  if (isAuthError(auth)) return auth;

  await connectToDatabase();

  const status = request.nextUrl.searchParams.get("status");
  const type = request.nextUrl.searchParams.get("type");
  const filter: Record<string, unknown> = {};
  if (status) filter.status = status;
  if (type === "deposit" || type === "withdrawal") filter.type = type;
  if (type === "deposit") filter.adminhide = { $ne: true };

  const [payments, pendingCount] = await Promise.all([
    PaymentRequest.find(filter).select(PAYMENT_LIST_SELECT).sort({ createdAt: -1 }).lean().exec(),
    PaymentRequest.countDocuments({ status: "pending" }),
  ]);

  const userIds = [
    ...new Set(
      payments
        .map((p) => (p.userId ? String(p.userId) : ""))
        .filter((id) => ObjectId.isValid(id))
    ),
  ].map((id) => new ObjectId(id));

  const users = await getUsersCollection();
  const userDocs = userIds.length
    ? await users
        .find({ _id: { $in: userIds } })
        .project({ fullName: 1, email: 1, mobile: 1, status: 1 })
        .toArray()
    : [];
  const byId = new Map(userDocs.map((u) => [String(u._id), u]));

  return NextResponse.json({
    payments: payments.map((p) => {
      const user = byId.get(String(p.userId));
      const { screenshotImage, ...rest } = p;
      void screenshotImage;
      return {
        ...rest,
        _id: String(rest._id),
        hasScreenshot: Boolean(p.hasScreenshot || p.screenshotMimeType),
        userId: user
          ? {
              _id: String(user._id),
              fullName: user.fullName,
              email: user.email,
              mobile: user.mobile,
              status: user.status,
            }
          : rest.userId,
      };
    }),
    pendingCount,
  });
}
