import { NextResponse } from "next/server";
import { requireSuperadmin } from "@/lib/admin-auth";

export async function POST(request: Request) {
  const auth = await requireSuperadmin();
  if ("error" in auth) return auth.error;
  const { admin } = auth;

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

  return NextResponse.json(data);
}
