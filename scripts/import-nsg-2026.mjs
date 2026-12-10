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

function normalizeSchoolName(raw) {
  return normalizeName(raw.replace(/\s+/g, " ").trim());
}

function guessOrgType(name, fallback) {
  const lower = name.toLowerCase();
  if (lower.includes("primary")) return "moe_primary";
  if (lower.includes("junior college") || lower.includes("institute") || lower.includes("jc"))
    return "moe_jc_ci";
  if (lower.includes("secondary") || lower.includes("high school") || lower.includes("institution") || lower.includes("girls' school") || lower.includes("boys' school"))
    return "moe_secondary";
  return fallback;
}

function parseDateFlexible(raw) {
  if (!raw) return null;
  const s = raw.trim();
  // "30/04/2026 09:00 AM" or "30/04/2026"
  let m = s.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (m) return `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`;
  // "29-04-26"
  m = s.match(/(\d{1,2})-(\d{1,2})-(\d{2,4})/);
  if (m) {
    const yr = m[3].length === 2 ? `20${m[3]}` : m[3];
    return `${yr}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`;
  }
  return null;
}

function canonicalRoutine(raw) {
  let r = raw.replace(/\s+/g, " ").trim();
  r = r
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
    .replace(/\bCudgel\b/i, "Gunshu");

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

  return {
    name: r,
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

function medalFor(rank, medalCell) {
  const m = (medalCell || "").toLowerCase();
  if (m.includes("gold") || rank === 1) return "gold";
  if (m.includes("silver") || rank === 2) return "silver";
  if (m.includes("bronze") || rank === 3) return "bronze";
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

async function importNsg({ inputPath, compMeta, defaultOrgType }) {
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
      const r = (rows[i] || []).map((c) => String(c ?? "").trim());
      if (i + 1 < rows.length) {
        const nxt = (rows[i + 1] || []).map((c) => String(c ?? "").trim());
        if (nxt.length >= 5 && nxt[0].toLowerCase() === "no" && nxt[2].toLowerCase() === "name") {
          const code = r[0] || "";
          const ring = r[1] || "";
          const division = r[2] || "";
          const routineRaw = r[3] || "";
          const dateIso = parseDateFlexible(r[4] || "");
          const timeStr = r[5] || "";
          const entries = [];
          i += 2;
          while (i < rows.length) {
            const rr = (rows[i] || []).map((c) => String(c ?? "").trim());
            if (!rr.some(Boolean) || !/^\d+(\.0+)?$/.test(rr[0])) break;
            entries.push({
              startOrder: Math.round(Number(rr[0])),
              name: rr[2] || "",
              school: rr[3] || "",
              scoreRaw: rr[4] || "",
              posRaw: rr[5] || "",
              medalRaw: rr[7] || "",
            });
            i++;
          }
          if (entries.length > 0 && division && routineRaw) {
            parsedEvents.push({
              sheetName,
              code,
              ring,
              division,
              routineRaw,
              dateIso,
              timeStr,
              entries,
            });
          }
          continue;
        }
      }
      i++;
    }
  }

  console.log(`[${compMeta.slug}] Parsed ${parsedEvents.length} events, ${parsedEvents.reduce((s, e) => s + e.entries.length, 0)} entries.`);

  const { data: comp, error: compErr } = await supabase
    .from("competitions")
    .upsert({ ...compMeta, last_imported_at: new Date().toISOString() }, { onConflict: "slug" })
    .select()
    .single();
  if (compErr) throw compErr;

  // Disciplines
  const discMap = new Map();
  for (const ev of parsedEvents) {
    const info = canonicalRoutine(ev.routineRaw);
    const slug = slugify(info.name);
    if (slug && !discMap.has(slug)) {
      discMap.set(slug, {
        slug,
        name: info.name,
        family: info.family,
        category: info.category,
        has_abc_scoring: info.hasAbc,
      });
    }
  }
  const discRows = await batchUpsert("disciplines", [...discMap.values()], "slug");
  const discIdBySlug = new Map(discRows.map((d) => [d.slug, d.id]));

  // Schools
  const clubMap = new Map();
  for (const ev of parsedEvents) {
    for (const en of ev.entries) {
      if (!en.school) continue;
      const canonical = normalizeSchoolName(en.school);
      const slug = slugify(canonical);
      if (slug && !clubMap.has(slug)) {
        clubMap.set(slug, {
          slug,
          name: canonical,
          short_name: canonical.length <= 24 ? canonical : canonical.split(" ").slice(0, 3).join(" "),
          org_type: guessOrgType(canonical, defaultOrgType),
        });
      }
    }
  }
  const clubRows = await batchUpsert("schools_clubs", [...clubMap.values()], "slug");
  const clubIdBySlug = new Map(clubRows.map((c) => [c.slug, c.id]));

  // Athletes (skip group-event school rows where name === school)
  const athleteMap = new Map();
  for (const ev of parsedEvents) {
    for (const en of ev.entries) {
      if (!en.name) continue;
      const fullName = normalizeName(en.name);
      const handle = slugify(fullName);
      if (!handle) continue;
      const clubSlug = en.school ? slugify(normalizeSchoolName(en.school)) : null;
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

  // Events
  const eventMap = new Map();
  for (const ev of parsedEvents) {
    const info = canonicalRoutine(ev.routineRaw);
    const discSlug = slugify(info.name);
    const eventSlug = slugify(`${ev.code}-${ev.division}-${info.name}`);
    const gender = ev.division.toLowerCase().includes("girl") ? "girls" : "boys";
    if (!eventMap.has(eventSlug)) {
      eventMap.set(eventSlug, {
        competition_id: comp.id,
        discipline_id: discIdBySlug.get(discSlug) ?? null,
        slug: eventSlug,
        name: `${ev.division} ${info.name}`,
        division: ev.division,
        gender,
        scheduled_date: ev.dateIso,
        session_label: `${ev.sheetName}${ev.ring ? ` · Carpet ${ev.ring}` : ""}`,
        entry_count: ev.entries.length,
      });
    }
  }
  const eventRows = await batchUpsert("events", [...eventMap.values()], "competition_id,slug");
  const eventIdBySlug = new Map(eventRows.map((e) => [e.slug, e.id]));

  // Results
  const resultMap = new Map();
  for (const ev of parsedEvents) {
    const info = canonicalRoutine(ev.routineRaw);
    const eventSlug = slugify(`${ev.code}-${ev.division}-${info.name}`);
    const eventId = eventIdBySlug.get(eventSlug);
    if (!eventId) continue;

    for (const en of ev.entries) {
      const handle = slugify(normalizeName(en.name));
      const athleteId = athleteIdByHandle.get(handle);
      if (!athleteId) continue;
      const key = `${eventId}:${athleteId}`;
      if (resultMap.has(key)) continue;
      const clubSlug = en.school ? slugify(normalizeSchoolName(en.school)) : null;
      const { score, status } = parseScore(en.scoreRaw);
      const rank = /^\d+(\.0+)?$/.test(en.posRaw) ? Math.round(Number(en.posRaw)) : null;
      resultMap.set(key, {
        event_id: eventId,
        athlete_id: athleteId,
        school_club_id: clubSlug ? clubIdBySlug.get(clubSlug) ?? null : null,
        start_order: en.startOrder,
        rank,
        medal: status === "scored" ? medalFor(rank, en.medalRaw) : null,
        status,
        final_score: score,
        raw_athlete_name: en.name,
        raw_school_name: en.school || null,
      });
    }
  }
  const inserted = await batchUpsert("results", [...resultMap.values()], "event_id,athlete_id", 250);
  console.log(`[${compMeta.slug}] Upserted ${eventRows.length} events, ${inserted.length} results, ${athleteRows.length} athletes, ${clubRows.length} schools.`);
}

async function main() {
  const base = process.argv[2];
  if (!base) {
    console.error("Usage: node scripts/import-nsg-2026.mjs <scratch-dir>");
    process.exit(1);
  }
  await importNsg({
    inputPath: path.join(base, "nsg2026_pri.json"),
    defaultOrgType: "moe_primary",
    compMeta: {
      slug: "2026-nsg-primary",
      name: "2026 National School Games (Primary)",
      chinese_name: "2026年全国校际武术锦标赛（小学）",
      organiser: "MOE SPSSC",
      year: 2026,
      start_date: "2026-03-30",
      end_date: "2026-04-29",
      venue: "Singapore",
      status: "official",
      source_label: "2026 NSG Wushu (PRI) Results Sheet",
      source_url: "https://docs.google.com/spreadsheets/d/1HLjrbkUbOb8DrgyQXKNirJ-PVMSiDcfZHW5_D4BD1oY/edit",
    },
  });

  await importNsg({
    inputPath: path.join(base, "nsg2026_sec.json"),
    defaultOrgType: "moe_secondary",
    compMeta: {
      slug: "2026-nsg-sec-jc",
      name: "2026 National School Games (Sec / JC / CI)",
      chinese_name: "2026年全国校际武术锦标赛（中学/初院）",
      organiser: "MOE SSSC",
      year: 2026,
      start_date: "2026-04-06",
      end_date: "2026-04-30",
      venue: "Singapore",
      status: "official",
      source_label: "2026 NSG Wushu (Sec) Results Sheet",
      source_url: "https://docs.google.com/spreadsheets/d/1xB9HVbzqvLapjBKxzjzJIvE-4tFvN8fq/edit",
    },
  });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
