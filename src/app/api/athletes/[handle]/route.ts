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

  const [{ data: athlete }, { data: callerProfile }] = await Promise.all([
    supabase
      .from("athletes")
      .select("id, claimed_by_user_id")
      .eq("handle", handle)
      .maybeSingle(),
    supabase.from("profiles").select("role").eq("id", user.id).maybeSingle(),
  ]);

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

  const canEdit =
    athlete.claimed_by_user_id === user.id ||
    Boolean(fam) ||
    callerProfile?.role === "superadmin";

  if (!canEdit) {
    return NextResponse.json(
      { error: "You do not have permission to edit this profile." },
      { status: 403 }
    );
  }

  let body: {
    chineseName?: string;
    cohortYear?: string | number | null;
    bio?: string;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const chineseName = (body.chineseName ?? "").trim().slice(0, 60) || null;
  const bio = (body.bio ?? "").trim().slice(0, 400) || null;

  let cohortYear: number | null = null;
  if (
    body.cohortYear !== undefined &&
    body.cohortYear !== null &&
    String(body.cohortYear).trim() !== ""
  ) {
    const parsed = Number(body.cohortYear);
    if (!Number.isInteger(parsed) || parsed < 1940 || parsed > 2025) {
      return NextResponse.json(
        { error: "Birth year must be a valid 4-digit year (1940–2025)." },
        { status: 400 }
      );
    }
    cohortYear = parsed;
  }

  const admin = createAdminClient();
  const { error } = await admin
    .from("athletes")
    .update({
      chinese_name: chineseName,
      cohort_year: cohortYear,
      bio,
      updated_at: new Date().toISOString(),
    })
    .eq("id", athlete.id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({
    ok: true,
    chineseName,
    cohortYear,
    bio,
  });
}
