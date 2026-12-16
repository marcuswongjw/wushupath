import { NextResponse } from "next/server";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { formatOrgType, isTeamPlaceholderName } from "@/lib/data";

function sanitize(raw: string) {
  return raw
    .trim()
    .replace(/[,()\\*]/g, " ")
    .replace(/[%_]/g, (m) => `\\${m}`)
    .replace(/\s+/g, " ")
    .trim();
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const q = sanitize(searchParams.get("q") ?? "");

  if (q.length < 2) {
    return NextResponse.json({ athletes: [], clubs: [], competitions: [] });
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anon) {
    return NextResponse.json({ athletes: [], clubs: [], competitions: [] });
  }

  const sb = createSupabaseClient(url, anon, {
    auth: { persistSession: false },
  });

  const [athRes, clubRes, compRes] = await Promise.all([
    sb
      .from("athletes")
      .select("handle, full_name, chinese_name, schools_clubs(name)")
      .or(`full_name.ilike.%${q}%,chinese_name.ilike.%${q}%`)
      .order("full_name", { ascending: true })
      .limit(10),
    sb
      .from("schools_clubs")
      .select("slug, name, chinese_name, org_type")
      .or(`name.ilike.%${q}%,chinese_name.ilike.%${q}%`)
      .order("name", { ascending: true })
      .limit(5),
    sb
      .from("competitions")
      .select("slug, name, year, organiser")
      .or(`name.ilike.%${q}%,organiser.ilike.%${q}%`)
      .order("start_date", { ascending: false })
      .limit(4),
  ]);

  const athletes = (athRes.data || [])
    .map((a) => {
      const club = (
        Array.isArray(a.schools_clubs) ? a.schools_clubs[0] : a.schools_clubs
      ) as { name?: string } | null;
      return {
        handle: a.handle,
        fullName: a.full_name,
        chineseName: a.chinese_name ?? null,
        schoolName: club?.name ?? "Independent",
      };
    })
    .filter((a) => !isTeamPlaceholderName(a.fullName, a.schoolName))
    .slice(0, 6);

  const clubs = (clubRes.data || []).map((c) => ({
    slug: c.slug,
    name: c.name,
    chineseName: c.chinese_name ?? null,
    orgType: formatOrgType(c.org_type),
  }));

  const competitions = (compRes.data || []).map((c) => ({
    slug: c.slug,
    name: c.name,
    year: c.year,
    organiser: c.organiser,
  }));

  return NextResponse.json({ athletes, clubs, competitions });
}
