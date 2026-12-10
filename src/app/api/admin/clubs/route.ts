import { NextResponse } from "next/server";
import { requireSuperadmin } from "@/lib/admin-auth";

export async function GET(request: Request) {
  const auth = await requireSuperadmin();
  if ("error" in auth) return auth.error;
  const { admin } = auth;

  const { searchParams } = new URL(request.url);
  const rawQ = (searchParams.get("q") ?? "").trim();
  const sanitized = rawQ
    .replace(/[,()\\*]/g, " ")
    .replace(/[%_]/g, (m) => `\\${m}`)
    .replace(/\s+/g, " ")
    .trim();

  let query = admin
    .from("schools_clubs")
    .select(
      "id, slug, name, short_name, chinese_name, org_type, region, website_url, results(count)"
    )
    .order("name", { ascending: true })
    .limit(40);

  if (sanitized) {
    query = query.or(
      `name.ilike.%${sanitized}%,short_name.ilike.%${sanitized}%,chinese_name.ilike.%${sanitized}%`
    );
  }

  const { data, error } = await query;
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  const clubs = (data || []).map((c) => {
    const resArr = c.results as Array<{ count: number }> | null;
    return {
      id: c.id,
      slug: c.slug,
      name: c.name,
      shortName: c.short_name ?? "",
      chineseName: c.chinese_name ?? "",
      orgType: c.org_type,
      region: c.region ?? "",
      websiteUrl: c.website_url ?? "",
      resultCount: resArr?.[0]?.count ?? 0,
    };
  });

  return NextResponse.json({ clubs });
}
