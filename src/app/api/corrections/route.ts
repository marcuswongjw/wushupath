import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

const VALID_CATEGORIES = new Set([
  "score_or_name",
  "duplicate_merge",
  "school_transfer",
  "removal",
  "other",
]);

export async function POST(request: Request) {
  let body: {
    category?: string;
    targetUrl?: string;
    requesterName?: string;
    requesterEmail?: string;
    details?: string;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const category = VALID_CATEGORIES.has(body.category ?? "")
    ? body.category!
    : "score_or_name";
  const details = (body.details ?? "").trim().slice(0, 1500);
  if (details.length < 10) {
    return NextResponse.json(
      { error: "Please include at least 10 characters describing the issue." },
      { status: 400 }
    );
  }

  const targetUrl = (body.targetUrl ?? "").trim().slice(0, 400) || null;
  const requesterName = (body.requesterName ?? "").trim().slice(0, 120) || null;
  const requesterEmail =
    (body.requesterEmail ?? "").trim().slice(0, 200) || null;

  const admin = createAdminClient();
  const { data, error } = await admin
    .from("correction_requests")
    .insert({
      category,
      target_url: targetUrl,
      requester_name: requesterName,
      requester_email: requesterEmail,
      details,
      status: "open",
    })
    .select("id")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ ok: true, id: data.id }, { status: 201 });
}
