import Link from "next/link";
import { getFeaturedAthletes, searchAthletes } from "@/lib/data";

export const metadata = { title: "Athletes — WushuPath" };
export const revalidate = 60;

export default async function AthletesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q = "" } = await searchParams;
  const trimmed = q.trim();
  const [list, spotlights] = await Promise.all([
    searchAthletes(trimmed, 48),
    trimmed ? Promise.resolve([]) : getFeaturedAthletes(6),
  ]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--wp-color-vermilion)]">
        Athletes · 运动员
      </p>
      <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-[var(--wp-color-ink)]">
        Find an athlete
      </h1>
      <p className="mt-1.5 max-w-2xl text-sm text-[var(--wp-color-slate)]">
        Search across NSG Primary, NSG Secondary/JC, and National Wushu
        Championships by athlete name or school/club.
      </p>

      <form className="mt-5 flex max-w-lg gap-2">
        <input
          name="q"
          defaultValue={q}
          placeholder="Search by athlete name or school…"
          aria-label="Search athletes"
          className="h-11 flex-1 rounded-lg border border-[var(--wp-color-grey)] bg-white px-4 text-sm outline-none focus:border-[var(--wp-color-vermilion)] focus:shadow-[var(--wp-shadow-focus)]"
        />
        <button className="h-11 rounded-lg bg-[var(--wp-color-vermilion)] px-5 text-sm font-semibold text-white transition-colors hover:bg-[var(--wp-color-vermilion-deep)]">
          Search
        </button>
      </form>

      {spotlights.length > 0 ? (
        <section className="mt-10">
          <div className="flex items-baseline justify-between">
            <h2 className="text-lg font-bold text-[var(--wp-color-ink)]">
              Podium &amp; multi-medal athletes
            </h2>
            <span className="text-xs text-[var(--wp-color-slate)]">
              Based on imported official scorecards
            </span>
          </div>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {spotlights.map((a) => {
              const initials = a.fullName
                .split(" ")
                .filter(Boolean)
                .slice(0, 2)
                .map((p) => p[0]?.toUpperCase() ?? "")
                .join("");
              return (
                <Link
                  key={a.handle}
                  href={`/athletes/${a.handle}`}
                  className="group flex flex-col rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] p-4 shadow-[var(--wp-shadow-sm)] transition-all hover:border-[var(--wp-color-vermilion)]/40 hover:shadow-[var(--wp-shadow-md)]"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--wp-color-ink)] font-display text-xs font-bold text-white">
                      {initials}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold text-[var(--wp-color-ink)] group-hover:text-[var(--wp-color-vermilion)]">
                        {a.fullName}
                      </p>
                      <p className="truncate text-xs text-[var(--wp-color-slate)]">
                        {a.schoolName}
                      </p>
                    </div>
                  </div>
                  <div className="mt-3 flex items-center justify-between border-t border-[var(--wp-color-veil)] pt-2.5 text-xs">
                    <div className="flex items-center gap-2 tabular-nums">
                      {(a.goldCount ?? 0) > 0 ? (
                        <span className="rounded-full bg-[var(--wp-color-gold-mist)] px-2 py-0.5 font-semibold text-[var(--wp-color-gold)]">
                          {a.goldCount}G
                        </span>
                      ) : null}
                      {(a.silverCount ?? 0) > 0 ? (
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 font-semibold text-slate-700">
                          {a.silverCount}S
                        </span>
                      ) : null}
                      {(a.bronzeCount ?? 0) > 0 ? (
                        <span className="rounded-full bg-orange-50 px-2 py-0.5 font-semibold text-orange-800">
                          {a.bronzeCount}B
                        </span>
                      ) : null}
                    </div>
                    {a.bestScore ? (
                      <span className="font-display font-bold tabular-nums text-[var(--wp-color-ink)]">
                        PB {a.bestScore}
                      </span>
                    ) : null}
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      ) : null}

      <section className="mt-10">
        <div className="flex items-baseline justify-between">
          <h2 className="text-lg font-bold text-[var(--wp-color-ink)]">
            {trimmed ? "Search results" : "All athletes"}
          </h2>
          <p className="text-xs text-[var(--wp-color-slate)]">
            Showing {list.length} athlete{list.length === 1 ? "" : "s"}
            {trimmed ? ` matching “${trimmed}”` : " (alphabetical)"}
          </p>
        </div>

        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((a) => {
            const initials = a.fullName
              .split(" ")
              .filter(Boolean)
              .slice(0, 2)
              .map((p) => p[0]?.toUpperCase() ?? "")
              .join("");
            return (
              <Link
                key={a.handle}
                href={`/athletes/${a.handle}`}
                className="flex items-center gap-3 rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] p-4 transition-shadow hover:shadow-[var(--wp-shadow-md)]"
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--wp-color-canvas)] font-display text-xs font-bold text-[var(--wp-color-ink)] ring-1 ring-[var(--wp-color-veil)]">
                  {initials}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-[var(--wp-color-ink)]">
                    {a.fullName}{" "}
                    {a.chineseName ? (
                      <span className="font-normal text-[var(--wp-color-slate)]">
                        {a.chineseName}
                      </span>
                    ) : null}
                  </p>
                  <p className="truncate text-xs text-[var(--wp-color-slate)]">
                    {a.schoolName} · {a.schoolType}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
