import { NextResponse, type NextRequest } from "next/server";

import { connectToDatabase } from "@/lib/mongoose";
import { ContactMessage } from "@/lib/models";

export const CONTACT_TOPICS = [
  "Account opening",
  "Deposits & withdrawals",
  "Trading & orders",
  "KYC & documents",
  "Partnership",
  "Something else",
] as const;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

// Best-effort flood guard. It lives in process memory, so it only protects a
// single instance — enough to stop a browser loop hammering the desk inbox.
const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 5;
const recentByIp = new Map<string, number[]>();

function isFlooding(ip: string): boolean {
  const now = Date.now();
  const hits = (recentByIp.get(ip) ?? []).filter((at) => now - at < WINDOW_MS);
  hits.push(now);
  recentByIp.set(ip, hits);

  if (recentByIp.size > 500) {
    for (const [key, times] of recentByIp) {
      if (times.every((at) => now - at >= WINDOW_MS)) recentByIp.delete(key);
    }
  }

  return hits.length > MAX_PER_WINDOW;
}

export async function POST(request: NextRequest) {
  let body: {
    name?: string;
    email?: string;
    phone?: string;
    topic?: string;
    message?: string;
    website?: string;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  // Honeypot: real people never fill a field they cannot see.
  if (body.website?.trim()) {
    return NextResponse.json({ ok: true });
  }

  const name = body.name?.trim() ?? "";
  const email = body.email?.trim().toLowerCase() ?? "";
  const phone = body.phone?.trim() ?? "";
  const topic = body.topic?.trim() ?? "";
  const message = body.message?.trim() ?? "";

  if (!name || !email || !message) {
    return NextResponse.json(
      { error: "Name, email, and message are required" },
      { status: 400 }
    );
  }
  if (name.length > 80) {
    return NextResponse.json({ error: "Name is too long" }, { status: 400 });
  }
  if (!EMAIL_PATTERN.test(email) || email.length > 160) {
    return NextResponse.json({ error: "Enter a valid email address" }, { status: 400 });
  }
  if (phone.length > 24) {
    return NextResponse.json({ error: "Phone number is too long" }, { status: 400 });
  }
  if (message.length < 10) {
    return NextResponse.json(
      { error: "Please add a little more detail (at least 10 characters)" },
      { status: 400 }
    );
  }
  if (message.length > 2000) {
    return NextResponse.json({ error: "Message is too long (max 2000 characters)" }, { status: 400 });
  }

  const chosenTopic = (CONTACT_TOPICS as readonly string[]).includes(topic)
    ? topic
    : "Something else";

  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "unknown";
  if (isFlooding(ip)) {
    return NextResponse.json(
      { error: "Too many messages from this device. Please try again later." },
      { status: 429 }
    );
  }

  await connectToDatabase();
  await ContactMessage.create({
    name,
    email,
    phone: phone || undefined,
    topic: chosenTopic,
    message,
    status: "new",
    createdAt: new Date(),
  });

  return NextResponse.json({ ok: true });
}
