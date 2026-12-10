import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { logAdminAction } from "@/lib/admin-auth";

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
  const { data, error } = await admin.rpc("process_profile_claim", {
    p_claim_id: id,
    p_action: action,
    p_reviewer_id: user.id,
  });

  if (error) {
    const status =
      error.code === "P0002" ? 404 : error.code === "23505" ? 409 : 400;
    return NextResponse.json({ error: error.message }, { status });
  }

  await logAdminAction(admin, {
    actorUserId: user.id,
    actorEmail: user.email,
    action: `claim.${action}`,
    targetType: "profile_claim",
    targetId: id,
    summary: `Claim ${action}d (status -> ${data?.status ?? action})`,
    metadata: data ?? undefined,
  });

  return NextResponse.json(data);
}
