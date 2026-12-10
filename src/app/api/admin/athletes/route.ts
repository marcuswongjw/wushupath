import { NextResponse } from "next/server";
import { requireSuperadmin } from "@/lib/admin-auth";

export async function GET(request: Request) {
  const auth = await requireSuperadmin();
  if ("error" in auth) return auth.error;
  const { admin } = auth;

  const { searchParams } = new URL(request.url);
  const rawQ = (searchParams.get("q") ?? "").trim();
  const sanitized = rawQ
    .replace(/[,()\\*]/g, " ")
    .replace(/[%_]/g, (m) => `\\${m}`)
    .replace(/\s+/g, " ")
    .trim();

  let query = admin
    .from("athletes")
    .select(
      "id, handle, full_name, chinese_name, cohort_year, bio, is_national_squad, current_school_club_id, claimed_by_user_id, schools_clubs(id, name), results(count)"
    )
    .order("full_name", { ascending: true })
    .limit(30);

  if (sanitized) {
    query = query.or(
      `full_name.ilike.%${sanitized}%,chinese_name.ilike.%${sanitized}%,handle.ilike.%${sanitized}%`
    );
  }

  const { data, error } = await query;
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  const athletes = (data || []).map((a) => {
    const club = (
      Array.isArray(a.schools_clubs) ? a.schools_clubs[0] : a.schools_clubs
    ) as { id?: string; name?: string } | null;
    const resCountArr = a.results as Array<{ count: number }> | null;
    return {
      id: a.id,
      handle: a.handle,
      fullName: a.full_name,
      chineseName: a.chinese_name ?? "",
      cohortYear: a.cohort_year ?? null,
      bio: a.bio ?? "",
      isNationalSquad: Boolean(a.is_national_squad),
      currentSchoolClubId: a.current_school_club_id ?? "",
      schoolName: club?.name ?? "Independent",
      claimed: Boolean(a.claimed_by_user_id),
      resultCount: resCountArr?.[0]?.count ?? 0,
    };
  });

  return NextResponse.json({ athletes });
}
