import fs from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";

// Load .env.local if present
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
  console.error("Usage: node scripts/import-snwc-2026.mjs <path-to-read-all-json>");
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SERVICE_KEY, {
  auth: { persistSession: false },
});

const DIVISION_MAP = {
  儿童组: { division: "Children", gender: "mixed" },
  公开组: { division: "Open", gender: "mixed" },
  女子儿童组: { division: "Girls Children", gender: "girls" },
  女子公开组: { division: "Women Open", gender: "women" },
  女子少年组: { division: "Girls Junior", gender: "girls" },
  女子青年组: { division: "Girls Youth", gender: "girls" },
  男子儿童组: { division: "Boys Children", gender: "boys" },
  男子公开组: { division: "Men Open", gender: "men" },
  男子少年组: { division: "Boys Junior", gender: "boys" },
  男子青年组: { division: "Boys Youth", gender: "boys" },
  青年和少年组: { division: "Youth & Junior", gender: "mixed" },
};

function mapRoutine(zh) {
  if (zh === "集体") {
    return { name: "Group Event", family: "Group", category: "group", hasAbc: false };
  }
  if (zh.includes("对练")) {
    return { name: "Duilian (Choreographed Sparring)", family: "Duilian", category: "duilian", hasAbc: false };
  }
  const weaponMap = {
    长拳: ["Changquan", "barehand_international"],
    南拳: ["Nanquan", "barehand_international"],
    太极拳: ["Taijiquan", "taiji"],
    刀术: ["Daoshu", "weapon_international"],
    剑术: ["Jianshu", "weapon_international"],
    枪术: ["Qiangshu", "weapon_international"],
    棍术: ["Gunshu", "weapon_international"],
    南刀: ["Nandao", "weapon_international"],
    南棍: ["Nangun", "weapon_international"],
    太极剑: ["Taijijian", "taiji"],
    太极扇: ["Taijishan", "taiji"],
  };
  let family = zh;
  let category = "barehand_international";
  for (const [k, [en, cat]] of Object.entries(weaponMap)) {
    if (zh.endsWith(k)) {
      family = en;
      category = cat;
      break;
    }
  }
  let prefix = "";
  if (zh.startsWith("初级")) prefix = "Elementary ";
  else if (zh.startsWith("第一套")) prefix = "1st Int. ";
  else if (zh.startsWith("第三套")) prefix = "3rd Int. ";
  else if (zh.startsWith("自选")) prefix = "Optional ";
  else if (zh.startsWith("24式")) prefix = "24-Form ";
  else if (zh.startsWith("32式")) prefix = "32-Form ";
  else if (zh.startsWith("42式")) prefix = "42-Form ";

  return {
    name: `${prefix}${family}`.trim(),
    family,
    category,
    hasAbc: !zh.startsWith("初级"),
  };
}

function slugify(str) {
  return str
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function normalizeName(raw) {
  const cleaned = raw.replace(/\s+/g, " ").trim();
  // Convert ALL CAPS or all lowercase names to Title Case; preserve mixed-case names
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
  if (lower.includes("secondary") || lower.includes("high school") || lower.includes("institution")) return "moe_secondary";
  if (lower.includes("junior college") || lower.includes("jc")) return "moe_jc_ci";
  if (lower.includes("polytechnic") || lower.includes("university") || lower.includes("nus") || lower.includes("ntu") || lower.includes("smu")) return "tertiary";
  if (lower.includes("community") || lower.includes(" cc") || lower.includes("rc")) return "community_club";
  return "private_academy";
}

function parseDmy(dmy) {
  const m = dmy.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (!m) return null;
  const [, d, mo, y] = m;
  return `${y}-${mo.padStart(2, "0")}-${d.padStart(2, "0")}`;
}

function parseScore(raw) {
  const s = (raw || "").trim();
  if (!s || s === "-") return { score: null, status: "dns", note: null };
  // Handle typo like "8..44"
  const fixed = s.replace(/\.{2,}/g, ".");
  if (/^\d+(\.\d+)?$/.test(fixed)) {
    const val = Number(fixed);
    if (!Number.isNaN(val) && val >= 0 && val <= 10.5) {
      return {
        score: val.toFixed(3),
        status: "scored",
        note: fixed !== s ? `Normalized from raw score "${s}"` : null,
      };
    }
  }
  return { score: null, status: "dns", note: `Unparsed raw score: "${s}"` };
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
    if (error) {
      throw new Error(`Upsert ${table} failed: ${error.message}`);
    }
    out.push(...(data || []));
  }
  return out;
}

async function main() {
  const raw = fs.readFileSync(inputPath, "utf8");
  const parts = raw.split(/^--- (.+?) ---\s*$/m);
  const parsedEvents = [];

  for (let idx = 1; idx < parts.length; idx += 2) {
    const sheetName = parts[idx].trim();
    const body = parts[idx + 1].trim();
    if (!body) continue;
    const rows = JSON.parse(body);

    let i = 0;
    while (i < rows.length) {
      const row = (rows[i] || []).map((c) => String(c ?? "").trim());
      if (i + 1 < rows.length) {
        const nxt = (rows[i + 1] || []).map((c) => String(c ?? "").trim());
        if (nxt.length >= 4 && nxt[0].toLowerCase() === "no" && nxt[2].toLowerCase() === "name") {
          const code = row[0] || "";
          const ring = row[1] || "";
          const divZh = row[2] || "";
          const routZh = row[3] || "";
          const dateStr = row[4] || "";
          const timeStr = row[5] || "";
          const entries = [];
          i += 2;
          while (i < rows.length) {
            const r = (rows[i] || []).map((c) => String(c ?? "").trim());
            if (!r.some(Boolean) || !/^\d+$/.test(r[0])) break;
            entries.push({
              startOrder: Number(r[0]),
              name: r[2] || "",
              school: r[3] || "",
              scoreRaw: r[4] || "",
              posRaw: r[5] || "",
            });
            i++;
          }
          parsedEvents.push({
            sheetName,
            code,
            ring,
            divZh,
            routZh,
            dateIso: parseDmy(dateStr),
            timeStr,
            entries,
          });
          continue;
        }
      }
      i++;
    }
  }

  console.log(`Parsed ${parsedEvents.length} events, ${parsedEvents.reduce((a, e) => a + e.entries.length, 0)} entries.`);

  // 1. Upsert Competition
  const { data: comp, error: compErr } = await supabase
    .from("competitions")
    .upsert(
      {
        slug: "2026-national-wushu-championships",
        name: "2026 Singapore National Wushu Championships",
        chinese_name: "2026年新加坡全国武术锦标赛",
        organiser: "SWDLDF",
        year: 2026,
        start_date: "2026-11-21",
        end_date: "2026-11-24",
        venue: "Singapore",
        status: "official",
        source_label: "SNWC 2026 Fixtures & Results Sheet",
        source_url:
          "https://docs.google.com/spreadsheets/d/1SKbpPQv0qNrP8BZO7Z_ucXIANTWd77rCsB2B9yZytVo/edit",
        last_imported_at: new Date().toISOString(),
      },
      { onConflict: "slug" }
    )
    .select()
    .single();
  if (compErr) throw compErr;
  console.log("Competition upserted:", comp.slug);

  // 2. Upsert Disciplines
  const discMap = new Map();
  for (const ev of parsedEvents) {
    const mapped = mapRoutine(ev.routZh);
    const slug = slugify(mapped.name) || slugify(ev.code);
    if (!discMap.has(slug)) {
      discMap.set(slug, {
        slug,
        name: mapped.name,
        chinese_name: ev.routZh,
        family: mapped.family,
        category: mapped.category,
        has_abc_scoring: mapped.hasAbc,
      });
    }
  }
  const discRows = await batchUpsert("disciplines", [...discMap.values()], "slug");
  const discIdBySlug = new Map(discRows.map((d) => [d.slug, d.id]));
  console.log("Disciplines upserted:", discRows.length);

  // 3. Upsert Schools / Clubs
  const clubMap = new Map();
  for (const ev of parsedEvents) {
    for (const en of ev.entries) {
      if (!en.school) continue;
      const canonical = normalizeClubName(en.school);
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

  // 4. Upsert Athletes (case-insensitive dedup by handle)
  const athleteMap = new Map();
  for (const ev of parsedEvents) {
    for (const en of ev.entries) {
      if (!en.name) continue;
      const fullName = normalizeName(en.name);
      const handle = slugify(fullName);
      if (!handle) continue;
      const clubSlug = en.school ? slugify(normalizeClubName(en.school)) : null;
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

  // 5. Upsert Events
  const eventUpserts = parsedEvents.map((ev) => {
    const divInfo = DIVISION_MAP[ev.divZh] || { division: ev.divZh || "Open", gender: "mixed" };
    const routInfo = mapRoutine(ev.routZh);
    const discSlug = slugify(routInfo.name) || slugify(ev.code);
    const eventSlug = slugify(`${ev.code}-${divInfo.division}-${routInfo.name}`);
    return {
      competition_id: comp.id,
      discipline_id: discIdBySlug.get(discSlug) ?? null,
      slug: eventSlug,
      name: `${divInfo.division} ${routInfo.name}`,
      division: divInfo.division,
      gender: divInfo.gender,
      scheduled_date: ev.dateIso,
      session_label: `${ev.sheetName}${ev.ring ? ` · Carpet ${ev.ring}` : ""}${ev.timeStr ? ` · ${ev.timeStr}` : ""}`,
      entry_count: ev.entries.length,
    };
  });
  const eventRows = await batchUpsert("events", eventUpserts, "competition_id,slug");
  const eventIdBySlug = new Map(eventRows.map((e) => [e.slug, e.id]));
  console.log("Events upserted:", eventRows.length);

  // 6. Upsert Results
  const resultUpserts = [];
  for (const ev of parsedEvents) {
    const divInfo = DIVISION_MAP[ev.divZh] || { division: ev.divZh || "Open", gender: "mixed" };
    const routInfo = mapRoutine(ev.routZh);
    const eventSlug = slugify(`${ev.code}-${divInfo.division}-${routInfo.name}`);
    const eventId = eventIdBySlug.get(eventSlug);
    if (!eventId) continue;

    for (const en of ev.entries) {
      const handle = slugify(normalizeName(en.name));
      const athleteId = athleteIdByHandle.get(handle);
      if (!athleteId) continue;
      const clubSlug = en.school ? slugify(normalizeClubName(en.school)) : null;
      const { score, status, note } = parseScore(en.scoreRaw);
      const rank = /^\d+$/.test(en.posRaw) ? Number(en.posRaw) : null;
      resultUpserts.push({
        event_id: eventId,
        athlete_id: athleteId,
        school_club_id: clubSlug ? clubIdBySlug.get(clubSlug) ?? null : null,
        start_order: en.startOrder,
        rank,
        medal: status === "scored" ? medalForRank(rank) : null,
        status,
        final_score: score,
        raw_athlete_name: en.name,
        raw_school_name: en.school || null,
        notes: note,
      });
    }
  }
  const insertedResults = await batchUpsert("results", resultUpserts, "event_id,athlete_id", 250);
  console.log("Results upserted:", insertedResults.length);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
