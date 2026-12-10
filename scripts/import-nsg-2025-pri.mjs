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
  console.error("Usage: node scripts/import-nsg-2025-pri.mjs <path-to-nsg2025_pri.json>");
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

function parseDmy(dmy) {
  const m = (dmy || "").match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (!m) return null;
  const [, d, mo, y] = m;
  return `${y}-${mo.padStart(2, "0")}-${d.padStart(2, "0")}`;
}

function parseTitle(title) {
  // e.g. "Senior Girls 24-Style Taijiquan" or "Junior Boys Group Quanshu"
  const divMatch = title.match(/^(Junior Boys|Junior Girls|Senior Boys|Senior Girls)\s+(.+)$/i);
  const division = divMatch ? normalizeName(divMatch[1]) : "Primary";
  const rawDisc = divMatch ? divMatch[2].trim() : title.trim();

  let r = rawDisc
    .replace(/^1st International\s+/i, "1st Int. ")
    .replace(/^2nd International\s+/i, "2nd Int. ")
    .replace(/^3rd International\s+/i, "3rd Int. ")
    .replace(/42-Style\s+/i, "42-Form ")
    .replace(/24-Style\s+/i, "24-Form ")
    .replace(/32-Style\s+/i, "32-Form ")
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

async function main() {
  const parsedEvents = JSON.parse(fs.readFileSync(inputPath, "utf8"));
  console.log(`Loaded ${parsedEvents.length} events, ${parsedEvents.reduce((s, e) => s + e.rows.length, 0)} rows.`);

  // 1. Competition
  const { data: comp, error: compErr } = await supabase
    .from("competitions")
    .upsert(
      {
        slug: "2025-nsg-primary",
        name: "2025 National School Games (Primary)",
        chinese_name: "2025年全国校际武术锦标赛（小学）",
        organiser: "MOE SPSSC",
        year: 2025,
        start_date: "2025-04-01",
        end_date: "2025-04-24",
        venue: "Singapore",
        status: "official",
        source_label: "Official MOE SPSSC Day 1–9 Result PDFs",
        source_url: "https://nsg.moe.edu.sg/spssc/wushu",
        last_imported_at: new Date().toISOString(),
      },
      { onConflict: "slug" }
    )
    .select()
    .single();
  if (compErr) throw compErr;

  // 2. Disciplines
  const discMap = new Map();
  for (const ev of parsedEvents) {
    const info = parseTitle(ev.title);
    const slug = slugify(info.discName);
    if (slug && !discMap.has(slug)) {
      discMap.set(slug, {
        slug,
        name: info.discName,
        family: info.family,
        category: info.category,
        has_abc_scoring: info.hasAbc,
      });
    }
  }
  const discRows = await batchUpsert("disciplines", [...discMap.values()], "slug");
  const discIdBySlug = new Map(discRows.map((d) => [d.slug, d.id]));

  // 3. Schools
  const clubMap = new Map();
  for (const ev of parsedEvents) {
    for (const r of ev.rows) {
      if (!r.school) continue;
      const canonical = normalizeName(r.school);
      const slug = slugify(canonical);
      if (slug && !clubMap.has(slug)) {
        clubMap.set(slug, {
          slug,
          name: canonical,
          short_name: canonical.length <= 24 ? canonical : canonical.split(" ").slice(0, 3).join(" "),
          org_type: "moe_primary",
        });
      }
    }
  }
  const clubRows = await batchUpsert("schools_clubs", [...clubMap.values()], "slug");
  const clubIdBySlug = new Map(clubRows.map((c) => [c.slug, c.id]));

  // 4. Athletes (don't overwrite current_school_club_id if athlete already exists from 2026)
  const athleteMap = new Map();
  for (const ev of parsedEvents) {
    for (const r of ev.rows) {
      if (!r.name) continue;
      const fullName = normalizeName(r.name);
      const handle = slugify(fullName);
      if (!handle) continue;
      const clubSlug = r.school ? slugify(normalizeName(r.school)) : null;
      if (!athleteMap.has(handle)) {
        athleteMap.set(handle, {
          handle,
          full_name: fullName,
          current_school_club_id: clubSlug ? clubIdBySlug.get(clubSlug) ?? null : null,
        });
      }
    }
  }
  // Use ignoreDuplicates=true so existing 2026 school affiliation isn't overwritten by 2025
  const handles = [...athleteMap.keys()];
  for (let i = 0; i < handles.length; i += 200) {
    const chunk = handles.slice(i, i + 200).map((h) => athleteMap.get(h));
    const { error } = await supabase
      .from("athletes")
      .upsert(chunk, { onConflict: "handle", ignoreDuplicates: true });
    if (error) throw new Error(`Upsert athletes failed: ${error.message}`);
  }
  // Fetch IDs for all handles
  const athleteIdByHandle = new Map();
  for (let i = 0; i < handles.length; i += 200) {
    const chunk = handles.slice(i, i + 200);
    const { data, error } = await supabase
      .from("athletes")
      .select("id, handle")
      .in("handle", chunk);
    if (error) throw error;
    for (const row of data || []) athleteIdByHandle.set(row.handle, row.id);
  }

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
      const handle = slugify(normalizeName(r.name));
      const athleteId = athleteIdByHandle.get(handle);
      if (!athleteId) continue;
      const key = `${eventId}:${athleteId}`;
      if (resultMap.has(key)) continue;

      const clubSlug = r.school ? slugify(normalizeName(r.school)) : null;
      const { score, status } = parseScore(r.score);
      resultMap.set(key, {
        event_id: eventId,
        athlete_id: athleteId,
        school_club_id: clubSlug ? clubIdBySlug.get(clubSlug) ?? null : null,
        rank: r.rank,
        medal: status === "scored" ? medalForRank(r.rank) : null,
        status,
        final_score: score,
        raw_athlete_name: r.name,
        raw_school_name: r.school || null,
      });
    }
  }
  const inserted = await batchUpsert("results", [...resultMap.values()], "event_id,athlete_id", 250);
  console.log(`[2025-nsg-primary] Upserted ${eventRows.length} events, ${inserted.length} results, ${athleteIdByHandle.size} athletes, ${clubRows.length} schools.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
