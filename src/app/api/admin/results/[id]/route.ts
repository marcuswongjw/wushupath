import { NextResponse } from "next/server";
import { logAdminAction, requireSuperadmin } from "@/lib/admin-auth";

const VALID_STATUSES = new Set(["scored", "dns", "dnf", "dq", "withdrawn"]);
const VALID_MEDALS = new Set(["", "gold", "silver", "bronze"]);

function parseDecimalOrNull(val: unknown): string | null | "INVALID" {
  if (val === undefined || val === null || String(val).trim() === "") {
    return null;
  }
  const n = Number(val);
  if (!Number.isFinite(n) || n < 0 || n > 15) return "INVALID";
  return n.toFixed(3);
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireSuperadmin();
  if ("error" in auth) return auth.error;
  const { user, admin } = auth;
  const { id } = await context.params;

  let body: {
    rank?: string | number | null;
    medal?: string | null;
    status?: string;
    scoreA?: string | number | null;
    scoreB?: string | number | null;
    scoreC?: string | number | null;
    deduction?: string | number | null;
    finalScore?: string | number | null;
    schoolClubId?: string | null;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const updates: Record<string, string | number | null> = {};

  if ("rank" in body) {
    if (body.rank === null || String(body.rank).trim() === "") {
      updates.rank = null;
    } else {
      const r = Number(body.rank);
      if (!Number.isInteger(r) || r < 1 || r > 999) {
        return NextResponse.json({ error: "Invalid rank." }, { status: 400 });
      }
      updates.rank = r;
    }
  }

  if ("medal" in body) {
    const m = (body.medal ?? "").trim();
    if (!VALID_MEDALS.has(m)) {
      return NextResponse.json({ error: "Invalid medal." }, { status: 400 });
    }
    updates.medal = m || null;
  }

  if ("status" in body) {
    if (!VALID_STATUSES.has(body.status ?? "")) {
      return NextResponse.json({ error: "Invalid status." }, { status: 400 });
    }
    updates.status = body.status!;
  }

  for (const [key, col] of [
    ["scoreA", "score_a"],
    ["scoreB", "score_b"],
    ["scoreC", "score_c"],
    ["deduction", "deduction"],
    ["finalScore", "final_score"],
  ] as const) {
    if (key in body) {
      const parsed = parseDecimalOrNull(body[key]);
      if (parsed === "INVALID") {
        return NextResponse.json(
          { error: `Invalid decimal value for ${key}.` },
          { status: 400 }
        );
      }
      updates[col] = parsed;
    }
  }

  if ("schoolClubId" in body) {
    updates.school_club_id = body.schoolClubId || null;
  }

  if (Object.keys(updates).length === 0) {
    return NextResponse.json(
      { error: "No fields provided to update." },
      { status: 400 }
    );
  }

  const { error } = await admin.from("results").update(updates).eq("id", id);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  await logAdminAction(admin, {
    actorUserId: user.id,
    actorEmail: user.email,
    action: "result.update",
    targetType: "result",
    targetId: id,
    summary: `Corrected result row ${id}`,
    metadata: updates as Record<string, unknown>,
  });

  return NextResponse.json({ ok: true });
}
