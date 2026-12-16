import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();

test("RLS policies close coach self-insert loophole and protect Coach-only notes", () => {
  const rls = fs.readFileSync(path.join(ROOT, "supabase/rls.sql"), "utf8");
  assert.doesNotMatch(
    rls,
    /create policy "squad own" on coach_squad_members for all/i,
    "coach_squad_members must not allow arbitrary authenticated inserts"
  );
  assert.match(
    rls,
    /create policy "squad read" on coach_squad_members for select/i,
    "coach_squad_members should have read-only select policy"
  );
  assert.match(
    rls,
    /is_shared_with_parent\s+and\s+\(/i,
    "logbook read policy must gate athlete/parent reads behind is_shared_with_parent"
  );
});

test("Transactional claim & merge RPCs are restricted to service_role", () => {
  for (const file of [
    "supabase/claim-transition.sql",
    "supabase/admin-ops.sql",
    "supabase/tier2-admin.sql",
  ]) {
    const sql = fs.readFileSync(path.join(ROOT, file), "utf8");
    assert.match(
      sql,
      /revoke all on function .* from authenticated/i,
      `${file} must revoke execute from authenticated`
    );
    assert.match(
      sql,
      /grant execute on function .* to service_role/i,
      `${file} must grant execute only to service_role`
    );
  }
});

test("Next.js 16 proxy.ts migration is complete (no deprecated middleware.ts)", () => {
  assert.equal(
    fs.existsSync(path.join(ROOT, "src/proxy.ts")),
    true,
    "src/proxy.ts should exist"
  );
  assert.equal(
    fs.existsSync(path.join(ROOT, "src/middleware.ts")),
    false,
    "deprecated src/middleware.ts should be removed"
  );
});

test("Superadmin checks are scoped strictly to /admin and /api/admin", () => {
  const nonAdminFiles = [
    "src/app/api/claims/route.ts",
    "src/app/api/athletes/[handle]/route.ts",
    "src/app/api/logbook/route.ts",
    "src/app/api/logbook/[id]/route.ts",
  ];
  for (const rel of nonAdminFiles) {
    const content = fs.readFileSync(path.join(ROOT, rel), "utf8");
    assert.doesNotMatch(
      content,
      /superadmin/,
      `${rel} must not contain superadmin bypasses`
    );
  }
});

test("Calendar 2027 milestones have valid indicative .ics date spans", () => {
  const calSrc = fs.readFileSync(
    path.join(ROOT, "src/lib/calendar-events.ts"),
    "utf8"
  );
  const starts = [...calSrc.matchAll(/icsStart:\s*"(\d{8})"/g)].map((m) => m[1]);
  const ends = [...calSrc.matchAll(/icsEnd:\s*"(\d{8})"/g)].map((m) => m[1]);
  assert.ok(starts.length >= 4, "Should have at least 4 calendar events");
  assert.equal(starts.length, ends.length);
  for (let i = 0; i < starts.length; i++) {
    assert.ok(
      ends[i] > starts[i],
      `Event ${i} icsEnd (${ends[i]}) must be after icsStart (${starts[i]})`
    );
  }
});
