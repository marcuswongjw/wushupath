import { NextResponse } from "next/server";
import { requireSuperadmin } from "@/lib/admin-auth";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ kind: string; id: string }> }
) {
  const auth = await requireSuperadmin();
  if ("error" in auth) return auth.error;
  const { admin } = auth;
  const { kind, id } = await context.params;

  let body: { status?: string; schoolClubId?: string | null };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (kind === "parent") {
    if (
      body.status !== "approved" &&
      body.status !== "pending" &&
      body.status !== "rejected"
    ) {
      return NextResponse.json(
        { error: "Status must be approved, pending, or rejected." },
        { status: 400 }
      );
    }
    const { error } = await admin
      .from("family_connections")
      .update({ status: body.status })
      .eq("id", id);
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ ok: true });
  }

  if (kind === "coach") {
    const clubId =
      body.schoolClubId === "" || body.schoolClubId === undefined
        ? null
        : body.schoolClubId;
    const { error } = await admin
      .from("coach_squad_members")
      .update({ school_club_id: clubId })
      .eq("id", id);
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json(
    { error: "Unsupported link kind for PATCH." },
    { status: 400 }
  );
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ kind: string; id: string }> }
) {
  const auth = await requireSuperadmin();
  if ("error" in auth) return auth.error;
  const { admin } = auth;
  const { kind, id } = await context.params;

  if (kind === "self") {
    const { error } = await admin
      .from("athletes")
      .update({
        claimed_by_user_id: null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id);
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ ok: true });
  }

  if (kind === "parent") {
    const { error } = await admin
      .from("family_connections")
      .delete()
      .eq("id", id);
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ ok: true });
  }

  if (kind === "coach") {
    const { error } = await admin
      .from("coach_squad_members")
      .delete()
      .eq("id", id);
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json(
    { error: "Invalid link kind. Must be self, parent, or coach." },
    { status: 400 }
  );
}
