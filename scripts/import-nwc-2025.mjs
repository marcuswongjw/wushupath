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
  console.error("Usage: node scripts/import-nwc-2025.mjs <path-to-nwc2025.json>");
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

function normalizeClubName(raw) {
  return raw
    .replace(/\s+Team\s+[A-Z0-9]+$/i, "")
    .replace(/\s+/g, " ")
    .trim();
}

function guessOrgType(name) {
  const lower = name.toLowerCase();
  if (lower.includes("primary")) return "moe_primary";
  if (lower.includes("secondary") || lower.includes("high school") || lower.includes("institution"))
    return "moe_secondary";
  if (lower.includes("junior college") || lower.includes("jc")) return "moe_jc_ci";
  if (lower.includes("polytechnic") || lower.includes("university") || lower.includes("nus") || lower.includes("ntu"))
    return "tertiary";
  if (lower.includes("community") || lower.includes(" cc") || lower.includes(" rc"))
    return "community_club";
  return "private_academy";
}

function parseDmy(dmy) {
  const m = dmy.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (!m) return null;
  const [, d, mo, y] = m;
  return `${y}-${mo.padStart(2, "0")}-${d.padStart(2, "0")}`;
}

function parseEventTitle(title) {
  const parts = title.split(" - ");
  const rawDisc = parts[0].trim();
  const rawDiv = (parts.slice(1).join(" - ") || "Open").trim();

  // Canonicalize routine names so 2025 & 2026 share discipline slugs
  let disc = rawDisc
    .replace(/^1st Set\s+/i, "1st Int. ")
    .replace(/^3rd Set\s+/i, "3rd Int. ")
    .replace(/^24 Movements\s*/i, "24-Form ")
    .replace(/^32 Movements\s*/i, "32-Form ")
    .replace(/^42 Movements\s*/i, "42-Form ")
    .replace(/\s+/g, " ")
    .trim();

  if (disc.toLowerCase().includes("duilian")) {
    disc = "Duilian (Choreographed Sparring)";
  } else if (disc.toLowerCase().includes("group event")) {
    disc = "Group Event";
  }

  const lowerDisc = disc.toLowerCase();
  let family = disc.split(" ").pop() || disc;
  let category = "barehand_international";
  if (lowerDisc.includes("group")) {
    family = "Group";
    category = "group";
  } else if (lowerDisc.includes("duilian")) {
    family = "Duilian";
    category = "duilian";
  } else if (lowerDisc.includes("taiji")) {
    category = "taiji";
  } else if (
    ["daoshu", "jianshu", "qiangshu", "gunshu", "nandao", "nangun"].some((w) =>
      lowerDisc.includes(w)
    )
  ) {
    category = "weapon_international";
  }

  let gender = "mixed";
  const lowerDiv = rawDiv.toLowerCase();
  if (lowerDiv.includes("female")) {
    gender = lowerDiv.includes("open") ? "women" : "girls";
  } else if (lowerDiv.includes("male")) {
    gender = lowerDiv.includes("open") ? "men" : "boys";
  }

  const division = rawDiv
    .replace(/\bGroup\b/gi, "")
    .replace(/\bMale\b/gi, (lowerDiv.includes("open") ? "Men" : "Boys"))
    .replace(/\bFemale\b/gi, (lowerDiv.includes("open") ? "Women" : "Girls"))
    .replace(/\s+/g, " ")
    .trim();

  return {
    discName: disc,
    family,
    category,
    hasAbc: !lowerDisc.startsWith("elementary") && category !== "group" && category !== "duilian",
    division,
    gender,
  };
}

function parseScore(raw) {
  const s = (raw || "").trim();
  if (!s || s === "-") return { score: null, status: "dns" };
  const fixed = s.replace(/\.{2,}/g, ".");
  if (/^\d+(\.\d+)?$/.test(fixed)) {
    return { score: Number(fixed).toFixed(3), status: "scored" };
  }
  return { score: null, status: "dns" };
}

function medalForAward(award, rank) {
  const a = (award || "").toLowerCase();
  if (a === "gold" || rank === 1) return "gold";
  if (a === "silver" || rank === 2) return "silver";
  if (a === "bronze" || rank === 3) return "bronze";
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
        slug: "2025-national-wushu-championships",
        name: "2025 Singapore National Wushu Championships",
        chinese_name: "2025年新加坡全国武术锦标赛",
        organiser: "SWDLDF",
        year: 2025,
        start_date: "2025-11-22",
        end_date: "2025-11-25",
        venue: "Singapore",
        status: "official",
        source_label: "NWC 2025 Official Results PDF",
        source_url: "https://drive.google.com/file/d/1FCMCPA0aiFCpjf1vl5iMymIYVcFZCksZ/view",
        last_imported_at: new Date().toISOString(),
      },
      { onConflict: "slug" }
    )
    .select()
    .single();
  if (compErr) throw compErr;
  console.log("Competition upserted:", comp.slug);

  // 2. Disciplines
  const discMap = new Map();
  for (const ev of parsedEvents) {
    const info = parseEventTitle(ev.title);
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
  console.log("Disciplines upserted:", discRows.length);

  // 3. Schools / Clubs
  const clubMap = new Map();
  for (const ev of parsedEvents) {
    for (const r of ev.rows) {
      if (!r.school) continue;
      const canonical = normalizeClubName(r.school);
      const slug = slugify(canonical);
      if (slug && !clubMap.has(slug)) {
        clubMap.set(slug, {
          slug,
          name: canonical,
          short_name: canonical.length <= 24 ? canonical : canonical.split(" ").slice(0, 3).join(" "),
          org_type: guessOrgType(canonical),
        });
      }
    }
  }
  const clubRows = await batchUpsert("schools_clubs", [...clubMap.values()], "slug");
  const clubIdBySlug = new Map(clubRows.map((c) => [c.slug, c.id]));
  console.log("Schools/Clubs upserted:", clubRows.length);

  // 4. Athletes (merged by handle across 2025 + 2026)
  const athleteMap = new Map();
  for (const ev of parsedEvents) {
    for (const r of ev.rows) {
      if (!r.name) continue;
      const fullName = normalizeName(r.name);
      const handle = slugify(fullName);
      if (!handle) continue;
      const clubSlug = r.school ? slugify(normalizeClubName(r.school)) : null;
      if (!athleteMap.has(handle)) {
        athleteMap.set(handle, {
          handle,
          full_name: fullName,
          current_school_club_id: clubSlug ? clubIdBySlug.get(clubSlug) ?? null : null,
        });
      }
    }
  }
  const athleteRows = await batchUpsert("athletes", [...athleteMap.values()], "handle");
  const athleteIdByHandle = new Map(athleteRows.map((a) => [a.handle, a.id]));
  console.log("Athletes upserted:", athleteRows.length);

  // 5. Events
  const eventUpserts = parsedEvents.map((ev) => {
    const info = parseEventTitle(ev.title);
    const discSlug = slugify(info.discName);
    const eventSlug = slugify(`${ev.code}-${info.division}-${info.discName}`);
    return {
      competition_id: comp.id,
      discipline_id: discIdBySlug.get(discSlug) ?? null,
      slug: eventSlug,
      name: `${info.division} ${info.discName}`,
      division: info.division,
      gender: info.gender,
      scheduled_date: parseDmy(ev.date),
      session_label: ev.time ? `Ring ${ev.code.replace(/\d+/g, "") || "A"} · ${ev.time}` : null,
      entry_count: ev.rows.length,
    };
  });
  const eventRows = await batchUpsert("events", eventUpserts, "competition_id,slug");
  const eventIdBySlug = new Map(eventRows.map((e) => [e.slug, e.id]));
  console.log("Events upserted:", eventRows.length);

  // 6. Results (dedup within event by athleteId just in case of group-event rows)
  const resultMap = new Map();
  for (const ev of parsedEvents) {
    const info = parseEventTitle(ev.title);
    const eventSlug = slugify(`${ev.code}-${info.division}-${info.discName}`);
    const eventId = eventIdBySlug.get(eventSlug);
    if (!eventId) continue;

    for (const r of ev.rows) {
      const handle = slugify(normalizeName(r.name));
      const athleteId = athleteIdByHandle.get(handle);
      if (!athleteId) continue;
      const key = `${eventId}:${athleteId}`;
      if (resultMap.has(key)) continue;

      const clubSlug = r.school ? slugify(normalizeClubName(r.school)) : null;
      const { score, status } = parseScore(r.score);
      resultMap.set(key, {
        event_id: eventId,
        athlete_id: athleteId,
        school_club_id: clubSlug ? clubIdBySlug.get(clubSlug) ?? null : null,
        rank: r.rank,
        medal: status === "scored" ? medalForAward(r.award, r.rank) : null,
        status,
        final_score: score,
        raw_athlete_name: r.name,
        raw_school_name: r.school || null,
      });
    }
  }
  const inserted = await batchUpsert("results", [...resultMap.values()], "event_id,athlete_id", 250);
  console.log("Results upserted:", inserted.length);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
