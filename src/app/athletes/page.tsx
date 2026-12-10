import Link from "next/link";
import { searchAthletes } from "@/lib/data";

export const metadata = { title: "Athletes — WushuPath" };
export const revalidate = 60;

export default async function AthletesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q = "" } = await searchParams;
  const list = await searchAthletes(q, 48);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--wp-color-vermilion)]">
        Athletes · 运动员
      </p>
      <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-[var(--wp-color-ink)]">
        Find an athlete
      </h1>
      <form className="mt-5 flex max-w-lg gap-2">
        <input
          name="q"
          defaultValue={q}
          placeholder="Search by athlete name…"
          aria-label="Search athletes"
          className="h-11 flex-1 rounded-lg border border-[var(--wp-color-grey)] bg-white px-4 text-sm outline-none focus:border-[var(--wp-color-vermilion)] focus:shadow-[var(--wp-shadow-focus)]"
        />
        <button className="h-11 rounded-lg bg-[var(--wp-color-vermilion)] px-5 text-sm font-semibold text-white hover:bg-[var(--wp-color-vermilion-deep)]">
          Search
        </button>
      </form>

      <p className="mt-6 text-xs text-[var(--wp-color-slate)]">
        Showing {list.length} athlete{list.length === 1 ? "" : "s"}
        {q.trim() ? ` matching “${q.trim()}”` : " (alphabetical)"}
      </p>
      <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {list.map((a) => (
          <Link
            key={a.handle}
            href={`/athletes/${a.handle}`}
            className="rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] p-4 hover:shadow-[var(--wp-shadow-md)]"
          >
            <p className="font-semibold text-[var(--wp-color-ink)]">
              {a.fullName}{" "}
              {a.chineseName ? (
                <span className="font-normal text-[var(--wp-color-slate)]">
                  {a.chineseName}
                </span>
              ) : null}
            </p>
            <p className="mt-0.5 text-xs text-[var(--wp-color-slate)]">
              {a.schoolName}
            </p>
          </Link>
        ))}
      </div>
    </div>
  );
}
