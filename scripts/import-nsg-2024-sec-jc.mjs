import fs from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";

const envPath = path.resolve(process.cwd(), ".env.local");
if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq > 0) {
      const k = trimmed.slice(0, eq).trim();
      const v = trimmed.slice(eq + 1).trim();
      if (!process.env[k]) process.env[k] = v;
    }
  }
}

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!SUPABASE_URL || !SERVICE_KEY) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY");
  process.exit(1);
}

const inputPath = process.argv[2];
if (!inputPath || !fs.existsSync(inputPath)) {
  console.error("Usage: node scripts/import-nsg-2024-sec-jc.mjs <path-to-nsg2024_sec_jc.json>");
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SERVICE_KEY, {
  auth: { persistSession: false },
});

function slugify(str) {
  return str
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function normalizeName(raw) {
  const cleaned = raw.replace(/\s+/g, " ").trim();
  if (cleaned === cleaned.toUpperCase() || cleaned === cleaned.toLowerCase()) {
    return cleaned
      .toLowerCase()
      .replace(/(^|[\s\-'(])([a-z])/g, (_, sep, ch) => sep + ch.toUpperCase());
  }
  return cleaned;
}

function guessOrgType(name) {
  const lower = name.toLowerCase();
  if (lower.includes("primary")) return "moe_primary";
  if (
    lower.includes("junior college") ||
    lower.includes("millennia institute") ||
    lower.includes(" jc")
  ) {
    return "moe_jc_ci";
  }
  return "moe_secondary";
}

function parseDmy(dmy) {
  const m = (dmy || "").match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (!m) return null;
  const [, d, mo, y] = m;
  return `${y}-${mo.padStart(2, "0")}-${d.padStart(2, "0")}`;
}

function parseTitle(title) {
  // e.g. "C Division Boys Formulated 5-Duan Changquan" or "A Division Girls 1st International 42 Style Taiji Sword"
  const divMatch = title.match(/^([ABC] Division (?:Boys|Girls))\s+(.+)$/i);
  const division = divMatch ? normalizeName(divMatch[1]) : "Secondary / JC";
  const rawDisc = divMatch ? divMatch[2].trim() : title.trim();

  let r = rawDisc
    .replace(/^1st International\s+/i, "1st Int. ")
    .replace(/^2nd International\s+/i, "2nd Int. ")
    .replace(/^3rd International\s+/i, "3rd Int. ")
    .replace(/42[- ]Style\s+/i, "42-Form ")
    .replace(/24[- ]Style\s+/i, "24-Form ")
    .replace(/32[- ]Style\s+/i, "32-Form ")
    .replace(/Taiji Sword/i, "Taijijian")
    .replace(/Nanquan \(Southern Fist\)/i, "Nanquan")
    .replace(/\bNan Dao\b/i, "Nandao")
    .replace(/\bNan Gun\b/i, "Nangun")
    .replace(/\bBroadsword\b/i, "Daoshu")
    .replace(/\bSword\b/i, "Jianshu")
    .replace(/\bSpear\b/i, "Qiangshu")
    .replace(/\bCudgel\b/i, "Gunshu")
    .replace(/\s+/g, " ")
    .trim();

  const lower = r.toLowerCase();
  let family = r.split(" ").pop() || r;
  let category = "barehand_international";
  if (lower.includes("group")) {
    family = "Group";
    category = "group";
  } else if (lower.includes("taiji")) {
    category = "taiji";
  } else if (
    ["daoshu", "jianshu", "qiangshu", "gunshu", "nandao", "nangun"].some((w) =>
      lower.includes(w)
    )
  ) {
    category = "weapon_international";
  }

  const gender = division.toLowerCase().includes("girl") ? "girls" : "boys";

  return {
    division,
    gender,
    discName: r,
    family,
    category,
    isGroup: category === "group",
    hasAbc: !lower.includes("duan") && category !== "group",
  };
}

function parseScore(raw) {
  const s = (raw || "").trim();
  if (!s || s === "-" || s.toUpperCase() === "DNS" || s.toUpperCase() === "ABS") {
    return { score: null, status: "dns" };
  }
  if (/^\d+(\.\d+)?$/.test(s)) {
    const v = Number(s);
    if (v > 0 && v <= 10.5) return { score: v.toFixed(3), status: "scored" };
  }
  return { score: null, status: "dns" };
}

function medalForRank(rank) {
  if (rank === 1) return "gold";
  if (rank === 2) return "silver";
  if (rank === 3) return "bronze";
  return null;
}

async function batchUpsert(table, rows, onConflict, chunkSize = 200) {
  const out = [];
  for (let i = 0; i < rows.length; i += chunkSize) {
    const chunk = rows.slice(i, i + chunkSize);
    const { data, error } = await supabase
      .from(table)
      .upsert(chunk, { onConflict })
      .select();
    if (error) throw new Error(`Upsert ${table} failed: ${error.message}`);
    out.push(...(data || []));
  }
  return out;
}

async function fetchAll(table, selectCols) {
  const all = [];
  let from = 0;
  while (true) {
    const { data, error } = await supabase
      .from(table)
      .select(selectCols)
      .range(from, from + 999);
    if (error) throw new Error(`Fetch ${table} failed: ${error.message}`);
    all.push(...(data || []));
    if (!data || data.length < 1000) break;
    from += 1000;
  }
  return all;
}

async function main() {
  const parsedEvents = JSON.parse(fs.readFileSync(inputPath, "utf8"));
  console.log(
    `Loaded ${parsedEvents.length} events, ${parsedEvents.reduce((s, e) => s + e.rows.length, 0)} rows.`
  );

  // 1. Competition
  const { data: comp, error: compErr } = await supabase
    .from("competitions")
    .upsert(
      {
        slug: "2024-nsg-sec-jc",
        name: "2024 National School Games (Sec / JC / CI)",
        chinese_name: "2024年全国校际武术锦标赛（中学 / 初院）",
        organiser: "MOE SSSC",
        year: 2024,
        start_date: "2024-04-02",
        end_date: "2024-04-26",
        venue: "Singapore",
        status: "official",
        source_label: "Official MOE SSSC Day 1–9 Result PDFs",
        source_url: "https://nsg.moe.edu.sg/sssc/wushu",
        last_imported_at: new Date().toISOString(),
      },
      { onConflict: "slug" }
    )
    .select()
    .single();
  if (compErr) throw compErr;

  // 2. Disciplines (only upsert missing ones, reuse existing)
  const existingDiscs = await fetchAll("disciplines", "id, slug");
  const discIdBySlug = new Map(existingDiscs.map((d) => [d.slug, d.id]));
  const newDiscs = new Map();
  for (const ev of parsedEvents) {
    const info = parseTitle(ev.title);
    const slug = slugify(info.discName);
    if (slug && !discIdBySlug.has(slug) && !newDiscs.has(slug)) {
      newDiscs.set(slug, {
        slug,
        name: info.discName,
        family: info.family,
        category: info.category,
        has_abc_scoring: info.hasAbc,
      });
    }
  }
  if (newDiscs.size > 0) {
    const insertedDiscs = await batchUpsert("disciplines", [...newDiscs.values()], "slug");
    for (const d of insertedDiscs) discIdBySlug.set(d.slug, d.id);
  }
  console.log(`Disciplines: ${newDiscs.size} newly created.`);

  // 3. Schools (preserve existing org_type / metadata; only insert genuinely new schools)
  const existingClubs = await fetchAll("schools_clubs", "id, slug");
  const clubIdBySlug = new Map(existingClubs.map((c) => [c.slug, c.id]));
  const newClubs = new Map();
  for (const ev of parsedEvents) {
    for (const r of ev.rows) {
      if (!r.school) continue;
      const canonical = normalizeName(r.school);
      const slug = slugify(canonical);
      if (slug && !clubIdBySlug.has(slug) && !newClubs.has(slug)) {
        newClubs.set(slug, {
          slug,
          name: canonical,
          short_name:
            canonical.length <= 24 ? canonical : canonical.split(" ").slice(0, 3).join(" "),
          org_type: guessOrgType(canonical),
        });
      }
    }
  }
  if (newClubs.size > 0) {
    const insertedClubs = await batchUpsert("schools_clubs", [...newClubs.values()], "slug");
    for (const c of insertedClubs) clubIdBySlug.set(c.slug, c.id);
  }
  console.log(`Schools: ${newClubs.size} newly created.`);

  // 4. Athletes (match existing by exact handle or parenthesis-stripped base handle; don't overwrite 2025/2026 school)
  const existingAthletes = await fetchAll("athletes", "id, handle, full_name");
  const athleteIdByHandle = new Map(existingAthletes.map((a) => [a.handle, a.id]));
  const existingByBaseHandle = new Map();
  for (const a of existingAthletes) {
    const base = slugify(a.full_name.replace(/\([^)]*\)/g, "").trim());
    if (base && !existingByBaseHandle.has(base)) {
      existingByBaseHandle.set(base, a);
    }
  }

  function resolveEntryTarget(evInfo, row) {
    // Group events use the school name as the team entity (matching 2026-nsg-sec-jc)
    const rawLabel = evInfo.isGroup ? row.school : row.name;
    const fullName = normalizeName(rawLabel);
    const exactHandle = slugify(fullName);
    if (athleteIdByHandle.has(exactHandle)) {
      return { handle: exactHandle, fullName, existingId: athleteIdByHandle.get(exactHandle) };
    }
    if (!evInfo.isGroup) {
      const baseHandle = slugify(fullName.replace(/\([^)]*\)/g, "").trim());
      if (baseHandle && athleteIdByHandle.has(baseHandle)) {
        return { handle: baseHandle, fullName, existingId: athleteIdByHandle.get(baseHandle) };
      }
      if (baseHandle && existingByBaseHandle.has(baseHandle)) {
        const match = existingByBaseHandle.get(baseHandle);
        return { handle: match.handle, fullName: match.full_name, existingId: match.id };
      }
    }
    return { handle: exactHandle, fullName, existingId: null };
  }

  const newAthletes = new Map();
  for (const ev of parsedEvents) {
    const info = parseTitle(ev.title);
    for (const r of ev.rows) {
      if (!r.name && !r.school) continue;
      const resolved = resolveEntryTarget(info, r);
      if (!resolved.handle || resolved.existingId || newAthletes.has(resolved.handle)) continue;
      const clubSlug = r.school ? slugify(normalizeName(r.school)) : null;
      newAthletes.set(resolved.handle, {
        handle: resolved.handle,
        full_name: resolved.fullName,
        current_school_club_id: clubSlug ? clubIdBySlug.get(clubSlug) ?? null : null,
      });
    }
  }

  if (newAthletes.size > 0) {
    const rows = [...newAthletes.values()];
    for (let i = 0; i < rows.length; i += 200) {
      const chunk = rows.slice(i, i + 200);
      const { error } = await supabase
        .from("athletes")
        .upsert(chunk, { onConflict: "handle", ignoreDuplicates: true });
      if (error) throw new Error(`Upsert athletes failed: ${error.message}`);
    }
    const newHandles = [...newAthletes.keys()];
    for (let i = 0; i < newHandles.length; i += 200) {
      const chunk = newHandles.slice(i, i + 200);
      const { data, error } = await supabase
        .from("athletes")
        .select("id, handle")
        .in("handle", chunk);
      if (error) throw error;
      for (const row of data || []) athleteIdByHandle.set(row.handle, row.id);
    }
  }
  console.log(`Athletes: ${newAthletes.size} newly created.`);

  // 5. Events
  const eventMap = new Map();
  for (const ev of parsedEvents) {
    const info = parseTitle(ev.title);
    const discSlug = slugify(info.discName);
    const eventSlug = slugify(`${ev.code}-${info.division}-${info.discName}`);
    if (!eventMap.has(eventSlug)) {
      eventMap.set(eventSlug, {
        competition_id: comp.id,
        discipline_id: discIdBySlug.get(discSlug) ?? null,
        slug: eventSlug,
        name: `${info.division} ${info.discName}`,
        division: info.division,
        gender: info.gender,
        scheduled_date: parseDmy(ev.date),
        session_label: `${ev.day} · Ring ${ev.code.replace(/\d+/g, "") || "A"}`,
        entry_count: ev.rows.length,
      });
    }
  }
  const eventRows = await batchUpsert("events", [...eventMap.values()], "competition_id,slug");
  const eventIdBySlug = new Map(eventRows.map((e) => [e.slug, e.id]));

  // 6. Results
  const resultMap = new Map();
  for (const ev of parsedEvents) {
    const info = parseTitle(ev.title);
    const eventSlug = slugify(`${ev.code}-${info.division}-${info.discName}`);
    const eventId = eventIdBySlug.get(eventSlug);
    if (!eventId) continue;

    for (const r of ev.rows) {
      const resolved = resolveEntryTarget(info, r);
      const athleteId = resolved.existingId || athleteIdByHandle.get(resolved.handle);
      if (!athleteId) continue;
      const key = `${eventId}:${athleteId}`;
      if (resultMap.has(key)) continue;

      const clubSlug = r.school ? slugify(normalizeName(r.school)) : null;
      const { score, status } = parseScore(r.score);
      resultMap.set(key, {
        event_id: eventId,
        athlete_id: athleteId,
        school_club_id: clubSlug ? clubIdBySlug.get(clubSlug) ?? null : null,
        rank: status === "scored" ? r.rank : null,
        medal: status === "scored" ? medalForRank(r.rank) : null,
        status,
        final_score: score,
        raw_athlete_name: r.name,
        raw_school_name: r.school || null,
      });
    }
  }
  const inserted = await batchUpsert("results", [...resultMap.values()], "event_id,athlete_id", 250);
  console.log(
    `[2024-nsg-sec-jc] Upserted ${eventRows.length} events, ${inserted.length} results, ${newAthletes.size} new athletes, ${newClubs.size} new schools.`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
