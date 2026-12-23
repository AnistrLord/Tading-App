import { NextResponse } from "next/server";

const CODE_PATTERN = /^[a-z]{2,4}$/;

export const dynamic = "force-dynamic";
export const revalidate = 0;

function upstreamUrl(type: string, code: string): string | null {
  if (!CODE_PATTERN.test(code)) return null;
  if (type === "flag") {
    return `https://flagcdn.com/w80/${code}.png`;
  }
  if (type === "crypto") {
    return `https://cdn.jsdelivr.net/gh/spothq/cryptocurrency-icons@master/svg/color/${code}.svg`;
  }
  return null;
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ type: string; code: string }> }
) {
  const { type, code } = await params;
  const url = upstreamUrl(type, code.toLowerCase());
  if (!url) {
    return NextResponse.json({ error: "Unknown icon" }, { status: 404 });
  }

  const upstream = await fetch(url, { next: { revalidate: 60 * 60 * 24 } });
  if (!upstream.ok || !upstream.body) {
    return NextResponse.json({ error: "Icon not found" }, { status: 404 });
  }

  const contentType =
    upstream.headers.get("content-type") ??
    (type === "flag" ? "image/png" : "image/svg+xml");

  return new NextResponse(upstream.body, {
    headers: {
      "Content-Type": contentType,
      "Cache-Control": "public, max-age=86400, immutable",
    },
  });
}
