import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const handle = searchParams.get("handle");
  if (!handle) {
    return NextResponse.json({ error: "Missing handle" }, { status: 400 });
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({
      signedIn: false,
      canEdit: false,
      connectionRole: null,
      claim: null,
    });
  }

  const [{ data: athlete }, { data: callerProfile }] = await Promise.all([
    supabase
      .from("athletes")
      .select("id, claimed_by_user_id, chinese_name, cohort_year, bio")
      .eq("handle", handle)
      .maybeSingle(),
    supabase.from("profiles").select("role").eq("id", user.id).maybeSingle(),
  ]);

  if (!athlete) {
    return NextResponse.json({
      signedIn: true,
      canEdit: false,
      connectionRole: null,
      claim: null,
    });
  }

  const [claimRes, famRes, coachRes] = await Promise.all([
    supabase
      .from("profile_claims")
      .select("id, relationship, status, created_at")
      .eq("athlete_id", athlete.id)
      .eq("requester_user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase
      .from("family_connections")
      .select("id, status")
      .eq("athlete_id", athlete.id)
      .eq("parent_user_id", user.id)
      .eq("status", "approved")
      .maybeSingle(),
    supabase
      .from("coach_squad_members")
      .select("id")
      .eq("athlete_id", athlete.id)
      .eq("coach_user_id", user.id)
      .maybeSingle(),
  ]);

  const isSuperadmin = callerProfile?.role === "superadmin";
  const isSelfOwner = athlete.claimed_by_user_id === user.id;
  const isApprovedParent = Boolean(famRes.data);
  const isLinkedCoach = Boolean(coachRes.data);

  const connectionRole = isSelfOwner
    ? "self"
    : isApprovedParent
      ? "parent"
      : isLinkedCoach
        ? "coach"
        : isSuperadmin
          ? "superadmin"
          : null;

  const canEdit = isSelfOwner || isApprovedParent || isSuperadmin;

  return NextResponse.json({
    signedIn: true,
    canEdit,
    connectionRole,
    claim: claimRes.data ?? null,
    editable: canEdit
      ? {
          chineseName: athlete.chinese_name ?? "",
          cohortYear: athlete.cohort_year ? String(athlete.cohort_year) : "",
          bio: athlete.bio ?? "",
        }
      : null,
  });
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Please sign in first." }, { status: 401 });
  }

  let body: {
    handle?: string;
    relationship?: string;
    verificationNote?: string;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const handle = (body.handle || "").trim();
  const relationship = (body.relationship || "").trim();
  const verificationNote = (body.verificationNote || "").trim().slice(0, 500);

  if (!handle) {
    return NextResponse.json({ error: "Missing athlete handle" }, { status: 400 });
  }
  if (!["self", "parent", "coach"].includes(relationship)) {
    return NextResponse.json(
      { error: "Relationship must be self, parent, or coach" },
      { status: 400 }
    );
  }

  const { data: athlete } = await supabase
    .from("athletes")
    .select("id, full_name")
    .eq("handle", handle)
    .maybeSingle();

  if (!athlete) {
    return NextResponse.json({ error: "Athlete not found" }, { status: 404 });
  }

  // Prevent duplicate pending/approved claims by the SAME user for the same athlete
  // (Multiple DIFFERENT users — e.g. self + mum + dad + coach — are allowed!)
  const { data: existing } = await supabase
    .from("profile_claims")
    .select("id, status, relationship, created_at")
    .eq("athlete_id", athlete.id)
    .eq("requester_user_id", user.id)
    .in("status", ["pending", "approved"])
    .limit(1)
    .maybeSingle();

  if (existing) {
    return NextResponse.json({ claim: existing, alreadyExists: true }, { status: 200 });
  }

  const { data: created, error } = await supabase
    .from("profile_claims")
    .insert({
      athlete_id: athlete.id,
      requester_user_id: user.id,
      relationship,
      verification_note: verificationNote || null,
      status: "pending",
    })
    .select("id, relationship, status, created_at")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ claim: created }, { status: 201 });
}
