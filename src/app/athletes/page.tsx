import Link from "next/link";
import { getFeaturedAthletes, searchAthletes } from "@/lib/data";

export const metadata = {
  title: "Athletes Directory — WushuPath",
  description:
    "Search Singapore Wushu athletes across NSG Primary, NSG Secondary/JC, Pesta Sukan, and National Wushu Championships.",
};
export const revalidate = 60;

function buildPageHref(q: string, page: number) {
  const params = new URLSearchParams();
  if (q) params.set("q", q);
  if (page > 1) params.set("page", String(page));
  const qs = params.toString();
  return qs ? `/athletes?${qs}` : "/athletes";
}

export default async function AthletesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string }>;
}) {
  const { q = "", page: rawPage = "1" } = await searchParams;
  const trimmed = q.trim();
  const parsedPage = Number.parseInt(rawPage, 10);
  const currentPage = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1;
  const pageSize = 48;

  const [result, spotlights] = await Promise.all([
    searchAthletes(trimmed, pageSize, currentPage),
    trimmed || currentPage > 1 ? Promise.resolve([]) : getFeaturedAthletes(6),
  ]);

  const list = result.athletes;
  const totalPages = Math.max(1, Math.ceil(result.totalCount / result.pageSize));
  const startIdx = result.totalCount === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const endIdx = Math.min(result.totalCount, (currentPage - 1) * pageSize + list.length);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--wp-color-vermilion)]">
        Athletes · 运动员
      </p>
      <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-[var(--wp-color-ink)]">
        Find an athlete
      </h1>
      <p className="mt-1.5 max-w-2xl text-sm text-[var(--wp-color-slate)]">
        Search across NSG Primary, NSG Secondary/JC, Pesta Sukan, and National
        Wushu Championships by English name, Chinese name, or school/club.
      </p>

      <form action="/athletes" className="mt-5 flex max-w-lg gap-2">
        <input
          name="q"
          defaultValue={q}
          placeholder="Search by athlete name, 中文名, or school…"
          aria-label="Search athletes"
          className="h-11 flex-1 rounded-lg border border-[var(--wp-color-grey)] bg-white px-4 text-sm outline-none focus:border-[var(--wp-color-vermilion)] focus:shadow-[var(--wp-shadow-focus)]"
        />
        <button className="h-11 rounded-lg bg-[var(--wp-color-vermilion)] px-5 text-sm font-semibold text-white transition-colors hover:bg-[var(--wp-color-vermilion-deep)]">
          Search
        </button>
        {trimmed ? (
          <Link
            href="/athletes"
            className="inline-flex h-11 items-center rounded-lg border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] px-3.5 text-sm font-semibold text-[var(--wp-color-slate)] transition-colors hover:text-[var(--wp-color-ink)]"
          >
            Clear
          </Link>
        ) : null}
      </form>

      {spotlights.length > 0 ? (
        <section className="mt-10">
          <div className="flex items-baseline justify-between">
            <h2 className="text-lg font-bold text-[var(--wp-color-ink)]">
              Podium &amp; multi-medal athletes
            </h2>
            <span className="text-xs text-[var(--wp-color-slate)]">
              Based on all imported official scorecards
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
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-lg font-bold text-[var(--wp-color-ink)]">
            {trimmed ? `Search results for “${trimmed}”` : "Athlete directory"}
          </h2>
          {!result.error ? (
            <p className="text-xs tabular-nums text-[var(--wp-color-slate)]">
              {result.totalCount > 0
                ? `Showing ${startIdx.toLocaleString()}–${endIdx.toLocaleString()} of ${result.totalCount.toLocaleString()} athlete${result.totalCount === 1 ? "" : "s"}`
                : "0 matching athletes"}
            </p>
          ) : null}
        </div>

        {result.error ? (
          <div
            role="alert"
            className="mt-4 rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-vermilion)]/30 bg-[var(--wp-color-card)] p-6 text-sm"
          >
            <p className="font-semibold text-[var(--wp-color-vermilion)]">
              Search temporarily unavailable
            </p>
            <p className="mt-1 text-xs text-[var(--wp-color-slate)]">
              {result.error}
            </p>
            <Link
              href={buildPageHref(trimmed, currentPage)}
              className="mt-3 inline-block text-xs font-semibold text-[var(--wp-color-jade)] underline"
            >
              Try again →
            </Link>
          </div>
        ) : list.length === 0 ? (
          <div className="mt-4 rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] p-6 text-sm shadow-[var(--wp-shadow-sm)]">
            <p className="font-semibold text-[var(--wp-color-ink)]">
              No athletes found{trimmed ? ` for “${trimmed}”` : ""}
            </p>
            <p className="mt-1 text-xs leading-relaxed text-[var(--wp-color-slate)]">
              Try searching by surname or given name alone, Chinese name (中文名),
              or a school/club name (e.g.{" "}
              <Link
                href="/athletes?q=Nanyang"
                className="font-medium text-[var(--wp-color-jade)] underline"
              >
                Nanyang
              </Link>
              ,{" "}
              <Link
                href="/athletes?q=Ria+Ng"
                className="font-medium text-[var(--wp-color-jade)] underline"
              >
                Ria Ng
              </Link>
              , or{" "}
              <Link
                href="/clubs"
                className="font-medium text-[var(--wp-color-jade)] underline"
              >
                browse Schools &amp; Clubs
              </Link>
              ).
            </p>
            {trimmed ? (
              <Link
                href="/athletes"
                className="mt-4 inline-flex rounded-lg bg-[var(--wp-color-ink)] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[var(--wp-color-vermilion)]"
              >
                Clear search
              </Link>
            ) : null}
          </div>
        ) : (
          <>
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

            {totalPages > 1 ? (
              <nav
                aria-label="Athlete directory pagination"
                className="mt-6 flex items-center justify-between border-t border-[var(--wp-color-veil)] pt-5"
              >
                <p className="text-xs tabular-nums text-[var(--wp-color-slate)]">
                  Page {currentPage} of {totalPages}
                </p>
                <div className="flex items-center gap-2">
                  {currentPage > 1 ? (
                    <Link
                      href={buildPageHref(trimmed, currentPage - 1)}
                      className="rounded-lg border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] px-3.5 py-2 text-xs font-semibold text-[var(--wp-color-ink)] transition-colors hover:border-[var(--wp-color-vermilion)]/40"
                    >
                      ← Previous
                    </Link>
                  ) : (
                    <span className="rounded-lg border border-[var(--wp-color-veil)] bg-[var(--wp-color-canvas)] px-3.5 py-2 text-xs font-semibold text-[var(--wp-color-slate)]/50">
                      ← Previous
                    </span>
                  )}
                  {currentPage < totalPages ? (
                    <Link
                      href={buildPageHref(trimmed, currentPage + 1)}
                      className="rounded-lg border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] px-3.5 py-2 text-xs font-semibold text-[var(--wp-color-ink)] transition-colors hover:border-[var(--wp-color-vermilion)]/40"
                    >
                      Next →
                    </Link>
                  ) : (
                    <span className="rounded-lg border border-[var(--wp-color-veil)] bg-[var(--wp-color-canvas)] px-3.5 py-2 text-xs font-semibold text-[var(--wp-color-slate)]/50">
                      Next →
                    </span>
                  )}
                </div>
              </nav>
            ) : null}
          </>
        )}
      </section>
    </div>
  );
}
