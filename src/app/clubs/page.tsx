import Link from "next/link";
import { getClubsDirectory, ORG_TYPE_LABELS } from "@/lib/data";

export const metadata = {
  title: "Schools & Clubs — WushuPath",
  description:
    "Browse Singapore MOE primary & secondary schools, JCs, Wushu academies, and community clubs.",
};
export const revalidate = 60;

const FILTER_TYPES = [
  { key: "all", label: "All" },
  { key: "moe_primary", label: ORG_TYPE_LABELS.moe_primary },
  { key: "moe_secondary", label: ORG_TYPE_LABELS.moe_secondary },
  { key: "moe_jc_ci", label: ORG_TYPE_LABELS.moe_jc_ci },
  { key: "private_academy", label: ORG_TYPE_LABELS.private_academy },
  { key: "community_club", label: ORG_TYPE_LABELS.community_club },
];

export default async function ClubsDirectoryPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; type?: string }>;
}) {
  const { q = "", type = "all" } = await searchParams;
  const clubs = await getClubsDirectory(q, type);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--wp-color-vermilion)]">
        Schools &amp; Clubs · 学校与武馆
      </p>
      <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-[var(--wp-color-ink)]">
        Schools &amp; Wushu Clubs
      </h1>
      <p className="mt-1.5 max-w-2xl text-sm text-[var(--wp-color-slate)]">
        Explore Singapore MOE school CCAs, academies, and community clubs — view
        coaches, medal histories, and athletes by year represented.
      </p>

      <form className="mt-5 flex max-w-lg gap-2">
        {type !== "all" ? <input type="hidden" name="type" value={type} /> : null}
        <input
          name="q"
          defaultValue={q}
          placeholder="Search school or club name…"
          aria-label="Search schools and clubs"
          className="h-11 flex-1 rounded-lg border border-[var(--wp-color-grey)] bg-white px-4 text-sm outline-none focus:border-[var(--wp-color-vermilion)] focus:shadow-[var(--wp-shadow-focus)]"
        />
        <button className="h-11 rounded-lg bg-[var(--wp-color-vermilion)] px-5 text-sm font-semibold text-white transition-colors hover:bg-[var(--wp-color-vermilion-deep)]">
          Search
        </button>
      </form>

      {/* Org type filter pills */}
      <div className="mt-4 flex flex-wrap gap-2">
        {FILTER_TYPES.map((f) => {
          const active = type === f.key;
          const qs = new URLSearchParams();
          if (q.trim()) qs.set("q", q.trim());
          if (f.key !== "all") qs.set("type", f.key);
          const href = qs.toString() ? `/clubs?${qs.toString()}` : "/clubs";
          return (
            <Link
              key={f.key}
              href={href}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                active
                  ? "bg-[var(--wp-color-ink)] text-white"
                  : "border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] text-[var(--wp-color-slate)] hover:border-[var(--wp-color-ink)]/30 hover:text-[var(--wp-color-ink)]"
              }`}
            >
              {f.label}
            </Link>
          );
        })}
      </div>

      <p className="mt-6 text-xs text-[var(--wp-color-slate)]">
        Showing {clubs.length} organisation{clubs.length === 1 ? "" : "s"}
      </p>

      <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {clubs.map((c) => (
          <Link
            key={c.slug}
            href={`/clubs/${c.slug}`}
            className="group rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] p-4 shadow-[var(--wp-shadow-sm)] transition-all hover:border-[var(--wp-color-vermilion)]/40 hover:shadow-[var(--wp-shadow-md)]"
          >
            <p className="font-semibold text-[var(--wp-color-ink)] group-hover:text-[var(--wp-color-vermilion)]">
              {c.name}
            </p>
            {c.chineseName ? (
              <p className="text-xs text-[var(--wp-color-slate)]">
                {c.chineseName}
              </p>
            ) : null}
            <div className="mt-2 flex items-center gap-2 text-xs text-[var(--wp-color-slate)]">
              <span className="rounded-md bg-[var(--wp-color-canvas)] px-2 py-0.5 font-medium">
                {c.orgType}
              </span>
              {c.region ? <span>{c.region}</span> : null}
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
