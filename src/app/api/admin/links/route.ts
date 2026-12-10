import { NextResponse } from "next/server";
import { logAdminAction, requireSuperadmin } from "@/lib/admin-auth";

export async function POST(request: Request) {
  const auth = await requireSuperadmin();
  if ("error" in auth) return auth.error;
  const { user, admin } = auth;

  let body: {
    userEmail?: string;
    userId?: string;
    athleteHandle?: string;
    athleteId?: string;
    relationship?: string;
    schoolClubId?: string | null;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const rel = body.relationship;
  if (rel !== "self" && rel !== "parent" && rel !== "coach") {
    return NextResponse.json(
      { error: "Relationship must be self, parent, or coach." },
      { status: 400 }
    );
  }

  // Resolve target user
  let targetUserId = body.userId?.trim() || "";
  if (!targetUserId && body.userEmail?.trim()) {
    const { data: prof } = await admin
      .from("profiles")
      .select("id")
      .ilike("email", body.userEmail.trim())
      .maybeSingle();
    targetUserId = prof?.id ?? "";
  }
  if (!targetUserId) {
    return NextResponse.json(
      { error: "User account not found. Check the email address." },
      { status: 404 }
    );
  }

  // Resolve target athlete
  let athleteQuery = admin
    .from("athletes")
    .select("id, handle, full_name, claimed_by_user_id, current_school_club_id");
  if (body.athleteId?.trim()) {
    athleteQuery = athleteQuery.eq("id", body.athleteId.trim());
  } else if (body.athleteHandle?.trim()) {
    const rawHandle = body.athleteHandle
      .trim()
      .replace(/^https?:\/\/[^/]+\/athletes\//i, "")
      .replace(/^\/+athletes\//i, "")
      .replace(/\/.*$/, "");
    athleteQuery = athleteQuery.eq("handle", rawHandle);
  } else {
    return NextResponse.json(
      { error: "Provide an athlete handle or ID." },
      { status: 400 }
    );
  }

  const { data: athlete } = await athleteQuery.maybeSingle();
  if (!athlete) {
    return NextResponse.json(
      { error: "Athlete profile not found. Check the handle (e.g. ria-ng)." },
      { status: 404 }
    );
  }

  if (rel === "self") {
    if (
      athlete.claimed_by_user_id &&
      athlete.claimed_by_user_id !== targetUserId
    ) {
      return NextResponse.json(
        {
          error:
            "This athlete is already self-claimed by another user. Unlink the existing owner first.",
        },
        { status: 409 }
      );
    }
    const { error } = await admin
      .from("athletes")
      .update({
        claimed_by_user_id: targetUserId,
        updated_at: new Date().toISOString(),
      })
      .eq("id", athlete.id);
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    await logAdminAction(admin, {
      actorUserId: user.id,
      actorEmail: user.email,
      action: "link.create.self",
      targetType: "athlete",
      targetId: athlete.id,
      summary: `Linked self owner ${targetUserId} -> ${athlete.full_name}`,
    });
    return NextResponse.json({ ok: true, kind: "self", athleteId: athlete.id });
  }

  if (rel === "parent") {
    const { data, error } = await admin
      .from("family_connections")
      .upsert(
        {
          parent_user_id: targetUserId,
          athlete_id: athlete.id,
          status: "approved",
        },
        { onConflict: "parent_user_id,athlete_id" }
      )
      .select("id")
      .single();
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    await logAdminAction(admin, {
      actorUserId: user.id,
      actorEmail: user.email,
      action: "link.create.parent",
      targetType: "family_connection",
      targetId: data.id,
      summary: `Linked parent ${targetUserId} -> ${athlete.full_name}`,
    });
    return NextResponse.json({ ok: true, kind: "parent", id: data.id });
  }

  // coach
  const clubId =
    body.schoolClubId === ""
      ? null
      : body.schoolClubId ?? athlete.current_school_club_id ?? null;
  const { data, error } = await admin
    .from("coach_squad_members")
    .upsert(
      {
        coach_user_id: targetUserId,
        athlete_id: athlete.id,
        school_club_id: clubId,
      },
      { onConflict: "coach_user_id,athlete_id" }
    )
    .select("id")
    .single();
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
  await logAdminAction(admin, {
    actorUserId: user.id,
    actorEmail: user.email,
    action: "link.create.coach",
    targetType: "coach_squad_member",
    targetId: data.id,
    summary: `Linked coach ${targetUserId} -> ${athlete.full_name}`,
  });
  return NextResponse.json({ ok: true, kind: "coach", id: data.id });
}
