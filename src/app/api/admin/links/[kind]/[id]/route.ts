import { NextResponse } from "next/server";
import { logAdminAction, requireSuperadmin } from "@/lib/admin-auth";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ kind: string; id: string }> }
) {
  const auth = await requireSuperadmin();
  if ("error" in auth) return auth.error;
  const { user, admin } = auth;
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
    await logAdminAction(admin, {
      actorUserId: user.id,
      actorEmail: user.email,
      action: "link.update.parent",
      targetType: "family_connection",
      targetId: id,
      summary: `Updated parent link ${id} status -> ${body.status}`,
    });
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
    await logAdminAction(admin, {
      actorUserId: user.id,
      actorEmail: user.email,
      action: "link.update.coach",
      targetType: "coach_squad_member",
      targetId: id,
      summary: `Updated coach link ${id} club -> ${clubId ?? "none"}`,
    });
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
  const { user, admin } = auth;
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
    await logAdminAction(admin, {
      actorUserId: user.id,
      actorEmail: user.email,
      action: "link.delete.self",
      targetType: "athlete",
      targetId: id,
      summary: `Unlinked self owner from athlete ${id}`,
    });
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
    await logAdminAction(admin, {
      actorUserId: user.id,
      actorEmail: user.email,
      action: "link.delete.parent",
      targetType: "family_connection",
      targetId: id,
      summary: `Deleted parent link ${id}`,
    });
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
    await logAdminAction(admin, {
      actorUserId: user.id,
      actorEmail: user.email,
      action: "link.delete.coach",
      targetType: "coach_squad_member",
      targetId: id,
      summary: `Deleted coach link ${id}`,
    });
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json(
    { error: "Invalid link kind. Must be self, parent, or coach." },
    { status: 400 }
  );
}
