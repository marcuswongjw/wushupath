import { NextResponse } from "next/server";
import { requireSuperadmin } from "@/lib/admin-auth";

export async function GET(request: Request) {
  const auth = await requireSuperadmin();
  if ("error" in auth) return auth.error;
  const { admin } = auth;

  const { searchParams } = new URL(request.url);
  const eventId = searchParams.get("eventId")?.trim();
  if (!eventId) {
    return NextResponse.json({ error: "Missing eventId" }, { status: 400 });
  }

  const { data, error } = await admin
    .from("results")
    .select(
      "id, rank, medal, status, score_a, score_b, score_c, deduction, final_score, school_club_id, athletes(handle, full_name), schools_clubs(id, name)"
    )
    .eq("event_id", eventId)
    .order("rank", { ascending: true, nullsFirst: false })
    .limit(200);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  const rows = (data || []).map((r) => {
    const ath = (
      Array.isArray(r.athletes) ? r.athletes[0] : r.athletes
    ) as { handle?: string; full_name?: string } | null;
    const club = (
      Array.isArray(r.schools_clubs) ? r.schools_clubs[0] : r.schools_clubs
    ) as { id?: string; name?: string } | null;
    return {
      id: r.id,
      rank: r.rank,
      medal: r.medal ?? "",
      status: r.status,
      scoreA: r.score_a ?? "",
      scoreB: r.score_b ?? "",
      scoreC: r.score_c ?? "",
      deduction: r.deduction ?? "",
      finalScore: r.final_score ?? "",
      schoolClubId: r.school_club_id ?? "",
      schoolName: club?.name ?? "Independent",
      athleteHandle: ath?.handle ?? "",
      athleteName: ath?.full_name ?? "Unknown",
    };
  });

  return NextResponse.json({ results: rows });
}
