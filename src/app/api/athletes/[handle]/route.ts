import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ handle: string }> }
) {
  const { handle } = await context.params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data: athlete } = await supabase
    .from("athletes")
    .select("id, claimed_by_user_id")
    .eq("handle", handle)
    .maybeSingle();

  if (!athlete) {
    return NextResponse.json({ error: "Athlete not found" }, { status: 404 });
  }

  const { data: fam } = await supabase
    .from("family_connections")
    .select("id")
    .eq("athlete_id", athlete.id)
    .eq("parent_user_id", user.id)
    .eq("status", "approved")
    .maybeSingle();

  const canEdit = athlete.claimed_by_user_id === user.id || Boolean(fam);

  if (!canEdit) {
    return NextResponse.json(
      { error: "You do not have permission to edit this profile." },
      { status: 403 }
    );
  }

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return NextResponse.json(
      { error: "Request body must be a JSON object." },
      { status: 400 }
    );
  }

  const body = raw as Record<string, unknown>;
  const updates: Record<string, string | number | null> = {
    updated_at: new Date().toISOString(),
  };

  if ("chineseName" in body) {
    if (body.chineseName !== null && typeof body.chineseName !== "string") {
      return NextResponse.json(
        { error: "chineseName must be a string or null." },
        { status: 400 }
      );
    }
    updates.chinese_name =
      typeof body.chineseName === "string"
        ? body.chineseName.trim().slice(0, 60) || null
        : null;
  }

  if ("bio" in body) {
    if (body.bio !== null && typeof body.bio !== "string") {
      return NextResponse.json(
        { error: "bio must be a string or null." },
        { status: 400 }
      );
    }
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
    } else if (
      typeof body.cohortYear === "number" ||
      typeof body.cohortYear === "string"
    ) {
      const parsed = Number(body.cohortYear);
      if (!Number.isInteger(parsed) || parsed < 1940 || parsed > 2025) {
        return NextResponse.json(
          { error: "Birth year must be a valid 4-digit year (1940–2025)." },
          { status: 400 }
        );
      }
      updates.cohort_year = parsed;
    } else {
      return NextResponse.json(
        { error: "cohortYear must be a valid year or null." },
        { status: 400 }
      );
    }
  }

  if (Object.keys(updates).length === 1) {
    return NextResponse.json(
      { error: "No editable fields provided." },
      { status: 400 }
    );
  }

  const admin = createAdminClient();
  const { data: updated, error } = await admin
    .from("athletes")
    .update(updates)
    .eq("id", athlete.id)
    .select("chinese_name, cohort_year, bio")
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({
    ok: true,
    chineseName: updated?.chinese_name ?? null,
    cohortYear: updated?.cohort_year ?? null,
    bio: updated?.bio ?? null,
  });
}
