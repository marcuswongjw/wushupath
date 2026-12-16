import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";

// Load .env.local if present
const envPath = path.join(process.cwd(), ".env.local");
if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, "utf8").split("\n")) {
    const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (m && !process.env[m[1]]) {
      process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
    }
  }
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
if (!url || !anon) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY");
  process.exit(1);
}

const sb = createClient(url, anon, { auth: { persistSession: false } });

async function main() {
  // 1. Reconcile top 5 featured athletes between v_athlete_medal_stats and raw results
  const { data: featured, error: fErr } = await sb
    .from("v_athlete_medal_stats")
    .select("athlete_id, handle, full_name, gold, silver, bronze")
    .order("gold", { ascending: false })
    .limit(5);
  assert.ifError(fErr);
  assert.ok(featured && featured.length > 0, "Expected featured athletes");

  for (const a of featured) {
    const { data: rawRes, error: rErr } = await sb
      .from("results")
      .select("medal, events!inner(disciplines!inner(category))")
      .eq("athlete_id", a.athlete_id);
    assert.ifError(rErr);

    let g = 0, s = 0, b = 0;
    for (const r of rawRes || []) {
      const ev = Array.isArray(r.events) ? r.events[0] : r.events;
      const disc = ev ? (Array.isArray(ev.disciplines) ? ev.disciplines[0] : ev.disciplines) : null;
      if (disc?.category === "group") continue;
      if (r.medal === "gold") g++;
      else if (r.medal === "silver") s++;
      else if (r.medal === "bronze") b++;
    }
    assert.equal(a.gold, g, `Gold mismatch for ${a.handle}: view=${a.gold}, raw=${g}`);
    assert.equal(a.silver, s, `Silver mismatch for ${a.handle}: view=${a.silver}, raw=${s}`);
    assert.equal(a.bronze, b, `Bronze mismatch for ${a.handle}: view=${a.bronze}, raw=${b}`);
  }
  console.log(`✓ Reconciled top ${featured.length} athletes (0 medal drift)`);

  // 2. Verify public org standings RPC returns schools & clubs
  const { data: standings, error: sErr } = await sb.rpc("get_public_org_standings", {
    p_year: null,
    p_competition_slug: null,
  });
  assert.ifError(sErr);
  assert.ok(Array.isArray(standings) && standings.length > 100, "Expected >100 orgs in standings");
  console.log(`✓ get_public_org_standings returned ${standings.length} schools & clubs`);

  // 3. Verify anon cannot execute admin-only RPCs
  const { error: adminRpcErr } = await sb.rpc("get_admin_traffic_stats");
  assert.ok(adminRpcErr, "anon must NOT be able to execute get_admin_traffic_stats");
  console.log("✓ Admin RPCs are properly blocked for anon role");
}

main().catch((err) => {
  console.error("DB reconciliation FAILED:", err);
  process.exit(1);
});
