import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Please sign in first." }, { status: 401 });
  }

  let body: {
    athleteId?: string;
    disciplineId?: string | null;
    entryDate?: string;
    title?: string;
    readiness?: string;
    nanduChecklist?: Array<{ code: string; name: string; landed: boolean }>;
    videoUrl?: string;
    notes?: string;
    isSharedWithParent?: boolean;
    isSharedWithCoach?: boolean;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const athleteId = (body.athleteId || "").trim();
  const title = (body.title || "").trim().slice(0, 160);
  const readiness = body.readiness || "learning";
  const entryDate =
    body.entryDate && /^\d{4}-\d{2}-\d{2}$/.test(body.entryDate)
      ? body.entryDate
      : new Date().toISOString().slice(0, 10);
  const videoUrl = (body.videoUrl || "").trim().slice(0, 500) || null;
  const notes = (body.notes || "").trim().slice(0, 2000) || null;

  if (!athleteId || !title) {
    return NextResponse.json(
      { error: "Athlete and title are required." },
      { status: 400 }
    );
  }
  if (
    !["learning", "polishing", "competition_ready", "archived"].includes(
      readiness
    )
  ) {
    return NextResponse.json({ error: "Invalid readiness status" }, { status: 400 });
  }
  if (videoUrl && !/^https?:\/\//i.test(videoUrl)) {
    return NextResponse.json(
      { error: "Video URL must start with http:// or https://" },
      { status: 400 }
    );
  }

  // Verify caller is connected to this athlete (or superadmin)
  const admin = createAdminClient();
  const [{ data: profile }, { data: athlete }, { data: fam }, { data: coach }] =
    await Promise.all([
      admin.from("profiles").select("role").eq("id", user.id).maybeSingle(),
      admin
        .from("athletes")
        .select("id, claimed_by_user_id")
        .eq("id", athleteId)
        .maybeSingle(),
      admin
        .from("family_connections")
        .select("id")
        .eq("athlete_id", athleteId)
        .eq("parent_user_id", user.id)
        .eq("status", "approved")
        .maybeSingle(),
      admin
        .from("coach_squad_members")
        .select("id")
        .eq("athlete_id", athleteId)
        .eq("coach_user_id", user.id)
        .maybeSingle(),
    ]);

  if (!athlete) {
    return NextResponse.json({ error: "Athlete not found" }, { status: 404 });
  }

  const allowed =
    profile?.role === "superadmin" ||
    athlete.claimed_by_user_id === user.id ||
    Boolean(fam) ||
    Boolean(coach);

  if (!allowed) {
    return NextResponse.json(
      { error: "You are not connected to this athlete." },
      { status: 403 }
    );
  }

  const { data: created, error } = await admin
    .from("logbook_entries")
    .insert({
      athlete_id: athleteId,
      author_user_id: user.id,
      discipline_id: body.disciplineId || null,
      entry_date: entryDate,
      title,
      readiness,
      nandu_checklist: Array.isArray(body.nanduChecklist)
        ? body.nanduChecklist.slice(0, 20)
        : null,
      video_url: videoUrl,
      notes,
      is_shared_with_parent: body.isSharedWithParent ?? true,
      is_shared_with_coach: body.isSharedWithCoach ?? false,
    })
    .select("id")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ id: created.id }, { status: 201 });
}
