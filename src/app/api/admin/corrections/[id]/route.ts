import { NextResponse } from "next/server";
import { logAdminAction, requireSuperadmin } from "@/lib/admin-auth";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireSuperadmin();
  if ("error" in auth) return auth.error;
  const { user, admin } = auth;
  const { id } = await context.params;

  let body: { status?: string; adminNote?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (
    body.status !== "open" &&
    body.status !== "resolved" &&
    body.status !== "dismissed"
  ) {
    return NextResponse.json(
      { error: "Status must be open, resolved, or dismissed." },
      { status: 400 }
    );
  }

  const adminNote =
    body.adminNote !== undefined
      ? body.adminNote.trim().slice(0, 500) || null
      : undefined;

  const updates: Record<string, string | null> = {
    status: body.status,
    reviewed_by_user_id: user.id,
    reviewed_at: new Date().toISOString(),
  };
  if (adminNote !== undefined) {
    updates.admin_note = adminNote;
  }

  const { error } = await admin
    .from("correction_requests")
    .update(updates)
    .eq("id", id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  await logAdminAction(admin, {
    actorUserId: user.id,
    actorEmail: user.email,
    action: `correction.${body.status}`,
    targetType: "correction_request",
    targetId: id,
    summary: `Marked correction request ${id} as ${body.status}`,
    metadata: updates as Record<string, unknown>,
  });

  return NextResponse.json({ ok: true });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireSuperadmin();
  if ("error" in auth) return auth.error;
  const { admin } = auth;
  const { id } = await context.params;

  const { error } = await admin
    .from("correction_requests")
    .delete()
    .eq("id", id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ ok: true });
}
