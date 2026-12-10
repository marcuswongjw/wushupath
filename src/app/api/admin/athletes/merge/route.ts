import { NextResponse } from "next/server";
import { logAdminAction, requireSuperadmin } from "@/lib/admin-auth";

export async function POST(request: Request) {
  const auth = await requireSuperadmin();
  if ("error" in auth) return auth.error;
  const { user, admin } = auth;

  let body: { sourceId?: string; targetId?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (!body.sourceId || !body.targetId) {
    return NextResponse.json(
      { error: "Both sourceId and targetId are required." },
      { status: 400 }
    );
  }

  const { data, error } = await admin.rpc("merge_athletes", {
    p_source_id: body.sourceId,
    p_target_id: body.targetId,
  });

  if (error) {
    const status = error.code === "P0002" ? 404 : 400;
    return NextResponse.json({ error: error.message }, { status });
  }

  await logAdminAction(admin, {
    actorUserId: user.id,
    actorEmail: user.email,
    action: "athlete.merge",
    targetType: "athlete",
    targetId: body.targetId,
    summary: `Merged duplicate athlete ${body.sourceId} -> ${data?.targetHandle ?? body.targetId} (${data?.resultsMoved ?? 0} results moved)`,
    metadata: data ?? undefined,
  });

  return NextResponse.json(data);
}
