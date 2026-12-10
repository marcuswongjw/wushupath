import { NextResponse } from "next/server";
import { logAdminAction, requireSuperadmin } from "@/lib/admin-auth";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireSuperadmin();
  if ("error" in auth) return auth.error;
  const { user, admin } = auth;
  const { id } = await context.params;

  let body: {
    fullName?: string;
    chineseName?: string | null;
    cohortYear?: string | number | null;
    currentSchoolClubId?: string | null;
    isNationalSquad?: boolean;
    bio?: string | null;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const updates: Record<string, string | number | boolean | null> = {
    updated_at: new Date().toISOString(),
  };

  if ("fullName" in body) {
    const name = (body.fullName ?? "").trim().slice(0, 120);
    if (!name) {
      return NextResponse.json(
        { error: "Full name cannot be empty." },
        { status: 400 }
      );
    }
    updates.full_name = name;
  }

  if ("chineseName" in body) {
    updates.chinese_name =
      typeof body.chineseName === "string"
        ? body.chineseName.trim().slice(0, 60) || null
        : null;
  }

  if ("bio" in body) {
    updates.bio =
      typeof body.bio === "string"
        ? body.bio.trim().slice(0, 400) || null
        : null;
  }

  if ("cohortYear" in body) {
    if (
      body.cohortYear === null ||
      (typeof body.cohortYear === "string" && body.cohortYear.trim() === "")
    ) {
      updates.cohort_year = null;
    } else {
      const parsed = Number(body.cohortYear);
      if (!Number.isInteger(parsed) || parsed < 1940 || parsed > 2025) {
        return NextResponse.json(
          { error: "Birth year must be a valid 4-digit year (1940–2025)." },
          { status: 400 }
        );
      }
      updates.cohort_year = parsed;
    }
  }

  if ("currentSchoolClubId" in body) {
    updates.current_school_club_id = body.currentSchoolClubId || null;
  }

  if ("isNationalSquad" in body) {
    updates.is_national_squad = Boolean(body.isNationalSquad);
  }

  const { error } = await admin.from("athletes").update(updates).eq("id", id);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  await logAdminAction(admin, {
    actorUserId: user.id,
    actorEmail: user.email,
    action: "athlete.update",
    targetType: "athlete",
    targetId: id,
    summary: `Edited athlete ${id}`,
    metadata: updates as Record<string, unknown>,
  });

  return NextResponse.json({ ok: true });
}
