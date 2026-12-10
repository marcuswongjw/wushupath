import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Verify caller is superadmin
  const { data: callerProfile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();

  if (callerProfile?.role !== "superadmin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  let body: { action?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const action = body.action;
  if (action !== "approve" && action !== "reject") {
    return NextResponse.json(
      { error: "Action must be 'approve' or 'reject'" },
      { status: 400 }
    );
  }

  const admin = createAdminClient();

  const { data: claim, error: claimErr } = await admin
    .from("profile_claims")
    .select("id, athlete_id, requester_user_id, relationship, status")
    .eq("id", id)
    .maybeSingle();

  if (claimErr || !claim) {
    return NextResponse.json({ error: "Claim not found" }, { status: 404 });
  }

  const newStatus = action === "approve" ? "approved" : "rejected";
  const now = new Date().toISOString();

  const { error: updateErr } = await admin
    .from("profile_claims")
    .update({
      status: newStatus,
      reviewed_by_user_id: user.id,
      reviewed_at: now,
    })
    .eq("id", claim.id);

  if (updateErr) {
    return NextResponse.json({ error: updateErr.message }, { status: 400 });
  }

  if (action === "approve") {
    const { data: athlete } = await admin
      .from("athletes")
      .select("id, claimed_by_user_id, current_school_club_id")
      .eq("id", claim.athlete_id)
      .maybeSingle();

    if (athlete) {
      if (claim.relationship === "self") {
        await admin
          .from("athletes")
          .update({
            claimed_by_user_id: claim.requester_user_id,
            updated_at: now,
          })
          .eq("id", athlete.id);
      } else if (claim.relationship === "parent") {
        await admin.from("family_connections").upsert(
          {
            parent_user_id: claim.requester_user_id,
            athlete_id: athlete.id,
            status: "approved",
          },
          { onConflict: "parent_user_id,athlete_id" }
        );
        // Mark profile as claimed/verified if no direct owner is set yet
        if (!athlete.claimed_by_user_id) {
          await admin
            .from("athletes")
            .update({
              claimed_by_user_id: claim.requester_user_id,
              updated_at: now,
            })
            .eq("id", athlete.id);
        }
      } else if (claim.relationship === "coach") {
        await admin.from("coach_squad_members").upsert(
          {
            coach_user_id: claim.requester_user_id,
            athlete_id: athlete.id,
            school_club_id: athlete.current_school_club_id,
          },
          { onConflict: "coach_user_id,athlete_id" }
        );
      }
    }
  }

  return NextResponse.json({ id: claim.id, status: newStatus });
}
