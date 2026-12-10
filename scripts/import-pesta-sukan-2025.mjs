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
  console.error("Usage: node scripts/import-pesta-sukan-2025.mjs <path-to-ps2025.json>");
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
  const m = (dmy || "").match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (!m) return null;
  const [, d, mo, y] = m;
  return `${y}-${mo.padStart(2, "0")}-${d.padStart(2, "0")}`;
}

function parsePsTitle(rawTitle) {
  // Examples:
  // "Children MALE 1 international changquan"
  // "Young MALE Children traditional double weapons"
  // "Senior FEMALE 32 taijijian"
  // "Middleage MALE traditional soft weapons"
  let t = rawTitle.replace(/\s+/g, " ").trim();
  let gender = "mixed";
  if (/\bFEMALE\b/i.test(t)) {
    gender = /\b(Open|Senior|Middleage|Elderly)\b/i.test(t) ? "women" : "girls";
    t = t.replace(/\bFEMALE\b/i, " ").replace(/\s+/g, " ").trim();
  } else if (/\bMALE\b/i.test(t)) {
    gender = /\b(Open|Senior|Middleage|Elderly)\b/i.test(t) ? "men" : "boys";
    t = t.replace(/\bMALE\b/i, " ").replace(/\s+/g, " ").trim();
  }

  const agePatterns = [
    [/^Young\s+Children\b/i, "Young Children"],
    [/^Children\b/i, "Children"],
    [/^Junior\b/i, "Junior"],
    [/^Teenage\b/i, "Teenage"],
    [/^Youth\b/i, "Youth"],
    [/^Middle\s*age\b/i, "Middle-Age"],
    [/^Senior\b/i, "Senior"],
    [/^Elderly\b/i, "Elderly"],
    [/^Open\b/i, "Open"],
  ];

  let division = "Open";
  let rawDisc = t;
  for (const [re, label] of agePatterns) {
    if (re.test(t)) {
      division = label;
      rawDisc = t.replace(re, "").trim();
      break;
    }
  }

  let disc = rawDisc
    .replace(/^1\s+international\s+/i, "1st Int. ")
    .replace(/^2\s+international\s+/i, "2nd Int. ")
    .replace(/^3\s+international\s+/i, "3rd Int. ")
    .replace(/^(\d)\s+duan\s+/i, "$1-Duan ")
    .replace(/^24\s+taiji/i, "24-Form Taiji")
    .replace(/^32\s+taiji/i, "32-Form Taiji")
    .replace(/^42\s+taiji/i, "42-Form Taiji")
    .replace(/\bbroadsword\b/gi, "Daoshu")
    .replace(/\bsword\b/gi, "Jianshu")
    .replace(/\bspear\b/gi, "Qiangshu")
    .replace(/\bcudgel\b/gi, "Gunshu")
    .replace(/\s+/g, " ")
    .trim();

  // Title case remaining words
  disc = disc.replace(/\b([a-z])/g, (m) => m.toUpperCase());

  const low = disc.toLowerCase();
  let family = disc;
  let category = "barehand_international";

  if (low.includes("traditional")) {
    if (low.includes("weapon") || low.includes("sword") || low.includes("daoshu") || low.includes("jianshu") || low.includes("qiangshu") || low.includes("gunshu")) {
      category = "traditional_weapon";
      family = "Traditional Weapons";
    } else {
      category = "traditional_barehand";
      family = "Traditional Barehand";
    }
  } else if (low.includes("taiji")) {
    category = "taiji";
    family = low.includes("jian") ? "Taijijian" : low.includes("shan") ? "Taijishan" : "Taijiquan";
  } else if (low.includes("group")) {
    category = "group";
    family = "Group";
  } else if (low.includes("duilian")) {
    category = "duilian";
    family = "Duilian";
  } else {
    const known = ["Changquan", "Nanquan", "Daoshu", "Jianshu", "Qiangshu", "Gunshu", "Nandao", "Nangun", "Wubuquan"];
    const matched = known.find((k) => low.includes(k.toLowerCase()));
    if (matched) family = matched;
    if (["Daoshu", "Jianshu", "Qiangshu", "Gunshu", "Nandao", "Nangun"].includes(family)) {
      category = "weapon_international";
    }
  }

  return {
    division,
    gender,
    discName: disc || "Wushu Routine",
    family,
    category,
    hasAbc: !low.includes("duan") && !low.includes("traditional") && !low.includes("wubuquan"),
  };
}

function parseScore(raw, medalCell) {
  const m = (medalCell || "").toUpperCase();
  const s = (raw || "").trim();
  if (m.includes("WALKOVER") || m.includes("DNS") || !s || s === "-" || Number(s) === 0) {
    return { score: null, status: "dns", medal: null };
  }
  const medal = m.includes("GOLD")
    ? "gold"
    : m.includes("SILVER")
      ? "silver"
      : m.includes("BRONZE")
        ? "bronze"
        : null;
  if (/^\d+(\.\d+)?$/.test(s)) {
    return { score: Number(s).toFixed(3), status: "scored", medal };
  }
  return { score: null, status: "dns", medal: null };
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
        slug: "2025-pesta-sukan",
        name: "2025 Pesta Sukan Wushu Championships",
        chinese_name: "2025年Pesta Sukan全国武术赛",
        organiser: "SportSG & SWDLDF",
        year: 2025,
        start_date: "2025-07-12",
        end_date: "2025-07-15",
        venue: "Singapore",
        status: "official",
        source_label: "2025 Pesta Sukan Official Event Result PDFs",
        source_url: "https://drive.google.com/drive/folders/1xAiEBzax5v7xsxucS_kUHnAyFJhefIbN",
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
    const info = parsePsTitle(ev.title);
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

  // 3. Athletes (preserve existing school affiliation if athlete already exists)
  const athleteMap = new Map();
  for (const ev of parsedEvents) {
    for (const r of ev.rows) {
      if (!r.name) continue;
      const fullName = normalizeName(r.name);
      const handle = slugify(fullName);
      if (!handle) continue;
      if (!athleteMap.has(handle)) {
        athleteMap.set(handle, {
          handle,
          full_name: fullName,
        });
      }
    }
  }
  const handles = [...athleteMap.keys()];
  for (let i = 0; i < handles.length; i += 200) {
    const chunk = handles.slice(i, i + 200).map((h) => athleteMap.get(h));
    const { error } = await supabase
      .from("athletes")
      .upsert(chunk, { onConflict: "handle", ignoreDuplicates: true });
    if (error) throw new Error(`Upsert athletes failed: ${error.message}`);
  }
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

  // 4. Events
  const eventMap = new Map();
  for (const ev of parsedEvents) {
    const info = parsePsTitle(ev.title);
    const discSlug = slugify(info.discName);
    const genderLabel =
      info.gender === "girls"
        ? "Girls"
        : info.gender === "boys"
          ? "Boys"
          : info.gender === "women"
            ? "Women"
            : info.gender === "men"
              ? "Men"
              : "Mixed";
    const eventSlug = slugify(`${ev.code}-${info.division}-${genderLabel}-${info.discName}`);
    if (!eventMap.has(eventSlug)) {
      eventMap.set(eventSlug, {
        competition_id: comp.id,
        discipline_id: discIdBySlug.get(discSlug) ?? null,
        slug: eventSlug,
        name: `${info.division} ${genderLabel} ${info.discName}`,
        division: info.division,
        gender: info.gender,
        scheduled_date: parseDmy(ev.date),
        session_label: ev.time ? `Ring ${ev.code.replace(/\d+/g, "") || "A"} · ${ev.time}` : null,
        entry_count: ev.rows.length,
      });
    }
  }
  const eventRows = await batchUpsert("events", [...eventMap.values()], "competition_id,slug");
  const eventIdBySlug = new Map(eventRows.map((e) => [e.slug, e.id]));

  // 5. Results
  const resultMap = new Map();
  for (const ev of parsedEvents) {
    const info = parsePsTitle(ev.title);
    const genderLabel =
      info.gender === "girls"
        ? "Girls"
        : info.gender === "boys"
          ? "Boys"
          : info.gender === "women"
            ? "Women"
            : info.gender === "men"
              ? "Men"
              : "Mixed";
    const eventSlug = slugify(`${ev.code}-${info.division}-${genderLabel}-${info.discName}`);
    const eventId = eventIdBySlug.get(eventSlug);
    if (!eventId) continue;

    for (const r of ev.rows) {
      const handle = slugify(normalizeName(r.name));
      const athleteId = athleteIdByHandle.get(handle);
      if (!athleteId) continue;
      const key = `${eventId}:${athleteId}`;
      if (resultMap.has(key)) continue;

      const { score, status, medal } = parseScore(r.score, r.medal);
      resultMap.set(key, {
        event_id: eventId,
        athlete_id: athleteId,
        rank: status === "scored" ? r.rank : null,
        medal,
        status,
        final_score: score,
        raw_athlete_name: r.name,
      });
    }
  }
  const inserted = await batchUpsert("results", [...resultMap.values()], "event_id,athlete_id", 250);
  console.log(`[2025-pesta-sukan] Upserted ${eventRows.length} events, ${inserted.length} results, ${athleteIdByHandle.size} athletes.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
