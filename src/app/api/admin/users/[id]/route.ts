import { NextResponse } from "next/server";
import { logAdminAction, requireSuperadmin } from "@/lib/admin-auth";

const VALID_ROLES = new Set(["athlete", "parent", "coach", "superadmin"]);

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireSuperadmin();
  if ("error" in auth) return auth.error;
  const { user, admin } = auth;
  const { id } = await context.params;

  let body: { role?: string; displayName?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const updates: Record<string, string> = {
    updated_at: new Date().toISOString(),
  };

  if (body.role !== undefined) {
    if (!VALID_ROLES.has(body.role)) {
      return NextResponse.json({ error: "Invalid role." }, { status: 400 });
    }
    if (id === user.id && body.role !== "superadmin") {
      // Ensure at least one other superadmin exists before self-demotion
      const { count } = await admin
        .from("profiles")
        .select("id", { count: "exact", head: true })
        .eq("role", "superadmin")
        .neq("id", user.id);
      if (!count || count < 1) {
        return NextResponse.json(
          { error: "Cannot demote the only superadmin account." },
          { status: 409 }
        );
      }
    }
    updates.role = body.role;
  }

  if (body.displayName !== undefined) {
    const trimmed = body.displayName.trim().slice(0, 80);
    if (!trimmed) {
      return NextResponse.json(
        { error: "Display name cannot be empty." },
        { status: 400 }
      );
    }
    updates.display_name = trimmed;
  }

  if (Object.keys(updates).length === 1) {
    return NextResponse.json(
      { error: "No fields provided to update." },
      { status: 400 }
    );
  }

  const { error } = await admin.from("profiles").update(updates).eq("id", id);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  await logAdminAction(admin, {
    actorUserId: user.id,
    actorEmail: user.email,
    action: "user.update",
    targetType: "profile",
    targetId: id,
    summary: `Updated user ${id}${body.role ? ` (role -> ${body.role})` : ""}`,
    metadata: body as Record<string, unknown>,
  });

  return NextResponse.json({ ok: true });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireSuperadmin();
  if ("error" in auth) return auth.error;
  const { user, admin } = auth;
  const { id } = await context.params;

  if (id === user.id) {
    return NextResponse.json(
      { error: "You cannot delete your own signed-in account." },
      { status: 409 }
    );
  }

  const { error } = await admin.auth.admin.deleteUser(id);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  await logAdminAction(admin, {
    actorUserId: user.id,
    actorEmail: user.email,
    action: "user.delete",
    targetType: "profile",
    targetId: id,
    summary: `Deleted user account ${id}`,
  });

  return NextResponse.json({ ok: true });
}
