import { createHash } from "crypto";
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

const BOT_RE =
  /bot|crawler|spider|slurp|bingpreview|headless|lighthouse|pingdom|uptimerobot|curl|wget|python-requests/i;

export async function POST(request: Request) {
  const ua = request.headers.get("user-agent") ?? "";
  if (!ua || BOT_RE.test(ua)) {
    return NextResponse.json({ ok: true, skipped: true });
  }

  let body: { path?: string; referrer?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const rawPath = (body.path ?? "").trim();
  if (
    !rawPath.startsWith("/") ||
    rawPath.startsWith("/admin") ||
    rawPath.startsWith("/api") ||
    rawPath.startsWith("/_next")
  ) {
    return NextResponse.json({ ok: true, skipped: true });
  }

  const path = rawPath.split("?")[0].slice(0, 200) || "/";

  let referrerHost: string | null = null;
  if (body.referrer) {
    try {
      const host = new URL(body.referrer).hostname.replace(/^www\./, "");
      if (
        host &&
        host !== "wushupath.com" &&
        host !== "wushupath.vercel.app" &&
        host !== "localhost"
      ) {
        referrerHost = host.slice(0, 120);
      }
    } catch {
      // Ignore malformed referrer
    }
  }

  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "unknown";

  // Daily rotating anonymous hash (Singapore date) — never stores raw IPs
  const sgDay = new Date().toLocaleDateString("en-CA", {
    timeZone: "Asia/Singapore",
  });
  const visitorHash = createHash("sha256")
    .update(`${ip}|${ua}|${sgDay}`)
    .digest("hex")
    .slice(0, 24);

  const deviceType = /mobile|android|iphone|ipad|ipod/i.test(ua)
    ? "mobile"
    : "desktop";

  try {
    const admin = createAdminClient();
    await admin.from("page_views").insert({
      path,
      visitor_hash: visitorHash,
      referrer_host: referrerHost,
      device_type: deviceType,
    });
  } catch {
    // Never block user experience if tracking fails
  }

  return NextResponse.json({ ok: true });
}
