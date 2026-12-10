import { NextResponse } from "next/server";
import { logAdminAction, requireSuperadmin } from "@/lib/admin-auth";

const VALID_STATUSES = new Set([
  "upcoming",
  "in_progress",
  "provisional",
  "official",
]);

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireSuperadmin();
  if ("error" in auth) return auth.error;
  const { admin } = auth;
  const { id } = await context.params;

  const { data, error } = await admin
    .from("events")
    .select("id, slug, name, division, gender, entry_count")
    .eq("competition_id", id)
    .order("name", { ascending: true })
    .limit(300);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ events: data ?? [] });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireSuperadmin();
  if ("error" in auth) return auth.error;
  const { user, admin } = auth;
  const { id } = await context.params;

  let body: {
    status?: string;
    sourceLabel?: string | null;
    sourceUrl?: string | null;
    lastImportedAt?: string | null;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const updates: Record<string, string | null> = {};

  if ("status" in body) {
    if (!VALID_STATUSES.has(body.status ?? "")) {
      return NextResponse.json({ error: "Invalid status." }, { status: 400 });
    }
    updates.status = body.status!;
  }

  if ("sourceLabel" in body) {
    updates.source_label =
      typeof body.sourceLabel === "string"
        ? body.sourceLabel.trim().slice(0, 100) || null
        : null;
  }

  if ("sourceUrl" in body) {
    const url =
      typeof body.sourceUrl === "string" ? body.sourceUrl.trim().slice(0, 500) : "";
    if (url && !/^https?:\/\//i.test(url)) {
      return NextResponse.json(
        { error: "Source URL must start with http:// or https://" },
        { status: 400 }
      );
    }
    updates.source_url = url || null;
  }

  if ("lastImportedAt" in body) {
    updates.last_imported_at = body.lastImportedAt || null;
  }

  if (Object.keys(updates).length === 0) {
    return NextResponse.json(
      { error: "No fields provided to update." },
      { status: 400 }
    );
  }

  const { error } = await admin.from("competitions").update(updates).eq("id", id);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  await logAdminAction(admin, {
    actorUserId: user.id,
    actorEmail: user.email,
    action: "competition.update",
    targetType: "competition",
    targetId: id,
    summary: `Updated competition ${id}`,
    metadata: updates as Record<string, unknown>,
  });

  return NextResponse.json({ ok: true });
}
