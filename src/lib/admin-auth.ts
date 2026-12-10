import { NextResponse } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function requireSuperadmin() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    } as const;
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();

  if (profile?.role !== "superadmin") {
    return {
      error: NextResponse.json({ error: "Forbidden" }, { status: 403 }),
    } as const;
  }

  return { user, admin: createAdminClient() } as const;
}

export async function logAdminAction(
  admin: SupabaseClient,
  params: {
    actorUserId: string;
    actorEmail?: string | null;
    action: string;
    targetType: string;
    targetId?: string | null;
    summary: string;
    metadata?: Record<string, unknown>;
  }
) {
  try {
    await admin.from("admin_audit_logs").insert({
      actor_user_id: params.actorUserId,
      actor_email: params.actorEmail ?? null,
      action: params.action,
      target_type: params.targetType,
      target_id: params.targetId ?? null,
      summary: params.summary,
      metadata: params.metadata ?? null,
    });
  } catch {
    // Best-effort audit logging; never fail the primary admin operation
  }
}
