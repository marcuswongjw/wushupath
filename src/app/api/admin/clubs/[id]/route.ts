import { NextResponse } from "next/server";
import { logAdminAction, requireSuperadmin } from "@/lib/admin-auth";

const VALID_ORG_TYPES = new Set([
  "moe_primary",
  "moe_secondary",
  "moe_jc_ci",
  "tertiary",
  "private_academy",
  "community_club",
  "national_team",
]);

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireSuperadmin();
  if ("error" in auth) return auth.error;
  const { user, admin } = auth;
  const { id } = await context.params;

  let body: {
    name?: string;
    shortName?: string | null;
    chineseName?: string | null;
    orgType?: string;
    region?: string | null;
    websiteUrl?: string | null;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const updates: Record<string, string | null> = {};

  if ("name" in body) {
    const name = (body.name ?? "").trim().slice(0, 160);
    if (!name) {
      return NextResponse.json(
        { error: "Club/school name cannot be empty." },
        { status: 400 }
      );
    }
    updates.name = name;
  }

  if ("shortName" in body) {
    updates.short_name =
      typeof body.shortName === "string"
        ? body.shortName.trim().slice(0, 60) || null
        : null;
  }

  if ("chineseName" in body) {
    updates.chinese_name =
      typeof body.chineseName === "string"
        ? body.chineseName.trim().slice(0, 80) || null
        : null;
  }

  if ("orgType" in body) {
    if (!VALID_ORG_TYPES.has(body.orgType ?? "")) {
      return NextResponse.json({ error: "Invalid orgType." }, { status: 400 });
    }
    updates.org_type = body.orgType!;
  }

  if ("region" in body) {
    updates.region =
      typeof body.region === "string"
        ? body.region.trim().slice(0, 40) || null
        : null;
  }

  if ("websiteUrl" in body) {
    const url =
      typeof body.websiteUrl === "string" ? body.websiteUrl.trim().slice(0, 300) : "";
    if (url && !/^https?:\/\//i.test(url)) {
      return NextResponse.json(
        { error: "Website URL must start with http:// or https://" },
        { status: 400 }
      );
    }
    updates.website_url = url || null;
  }

  if (Object.keys(updates).length === 0) {
    return NextResponse.json(
      { error: "No editable fields provided." },
      { status: 400 }
    );
  }

  const { error } = await admin.from("schools_clubs").update(updates).eq("id", id);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  await logAdminAction(admin, {
    actorUserId: user.id,
    actorEmail: user.email,
    action: "club.update",
    targetType: "school_club",
    targetId: id,
    summary: `Edited club ${id}`,
    metadata: updates as Record<string, unknown>,
  });

  return NextResponse.json({ ok: true });
}
