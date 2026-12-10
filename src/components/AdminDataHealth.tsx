import Link from "next/link";

export interface AdminHealthReport {
  duplicateAthletes: Array<{
    normalized_name: string;
    copies: number;
    profiles: Array<{
      id: string;
      handle: string;
      fullName: string;
      chineseName: string | null;
    }>;
  }>;
  missingSchoolCount: number;
  missingSchoolSamples: Array<{
    id: string;
    rawSchoolName: string | null;
    athleteName: string;
    athleteHandle: string;
    eventName: string;
    competitionName: string;
  }>;
  emptyEvents: Array<{
    id: string;
    name: string;
    division: string;
    competitionName: string;
    competitionSlug: string;
  }>;
  unusedClubs: Array<{
    id: string;
    slug: string;
    name: string;
  }>;
  competitionsMissingSource: Array<{
    id: string;
    slug: string;
    name: string;
    year: number;
    status: string;
  }>;
}

export function AdminDataHealth({ report }: { report: AdminHealthReport }) {
  return (
    <div className="mt-6 space-y-6">
      {/* Summary strip */}
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {[
          [
            "Likely duplicate athletes",
            String(report.duplicateAthletes.length),
            report.duplicateAthletes.length > 0
              ? "text-[var(--wp-color-vermilion)]"
              : "text-[var(--wp-color-jade)]",
          ],
          [
            "Results missing school",
            report.missingSchoolCount.toLocaleString(),
            report.missingSchoolCount > 0
              ? "text-[var(--wp-color-vermilion)]"
              : "text-[var(--wp-color-jade)]",
          ],
          [
            "Empty events",
            String(report.emptyEvents.length),
            report.emptyEvents.length > 0
              ? "text-[var(--wp-color-vermilion)]"
              : "text-[var(--wp-color-jade)]",
          ],
          [
            "Unused clubs",
            String(report.unusedClubs.length),
            "text-[var(--wp-color-ink)]",
          ],
          [
            "Missing source URL",
            String(report.competitionsMissingSource.length),
            report.competitionsMissingSource.length > 0
              ? "text-[var(--wp-color-vermilion)]"
              : "text-[var(--wp-color-jade)]",
          ],
        ].map(([label, val, cls]) => (
          <div
            key={label}
            className="rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] p-4 shadow-[var(--wp-shadow-sm)]"
          >
            <dt className="text-xs text-[var(--wp-color-slate)]">{label}</dt>
            <dd
              className={`mt-1 font-display text-2xl font-extrabold tabular-nums ${cls}`}
            >
              {val}
            </dd>
          </div>
        ))}
      </dl>

      {/* 1. Duplicate athletes */}
      <section className="rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] p-5 shadow-[var(--wp-shadow-sm)]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-[var(--wp-color-ink)]">
              Likely Duplicate Athletes ({report.duplicateAthletes.length})
            </h2>
            <p className="text-xs text-[var(--wp-color-slate)]">
              Athletes sharing the exact same normalized English name. Use{" "}
              <Link
                href="/admin?tab=athletes"
                className="font-semibold text-[var(--wp-color-jade)] underline"
              >
                Athletes &amp; Merge
              </Link>{" "}
              to inspect and merge true duplicates.
            </p>
          </div>
        </div>

        {report.duplicateAthletes.length === 0 ? (
          <p className="mt-3 text-xs font-medium text-[var(--wp-color-jade)]">
            ✓ No exact-name duplicate athletes detected.
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-[var(--wp-color-veil)]">
            {report.duplicateAthletes.map((d) => (
              <li key={d.normalized_name} className="py-2.5 text-xs">
                <span className="font-semibold text-[var(--wp-color-ink)]">
                  {d.profiles[0]?.fullName}
                </span>{" "}
                <span className="text-[var(--wp-color-slate)]">
                  ({d.copies} profiles):
                </span>
                <div className="mt-1 flex flex-wrap gap-2">
                  {d.profiles.map((p) => (
                    <Link
                      key={p.id}
                      href={`/athletes/${p.handle}`}
                      className="rounded border border-[var(--wp-color-veil)] bg-[var(--wp-color-canvas)] px-2 py-0.5 font-mono text-[11px] text-[var(--wp-color-ink)] hover:border-[var(--wp-color-vermilion)]/40"
                    >
                      {p.handle}
                      {p.chineseName ? ` (${p.chineseName})` : ""}
                    </Link>
                  ))}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* 2. Competitions missing source URL */}
      <section className="rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] p-5 shadow-[var(--wp-shadow-sm)]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold text-[var(--wp-color-ink)]">
            Competitions Missing Original Source URL (
            {report.competitionsMissingSource.length})
          </h2>
          <Link
            href="/admin?tab=competitions"
            className="text-xs font-semibold text-[var(--wp-color-jade)] underline"
          >
            Edit in Competitions →
          </Link>
        </div>
        {report.competitionsMissingSource.length === 0 ? (
          <p className="mt-2 text-xs font-medium text-[var(--wp-color-jade)]">
            ✓ All competitions have a source URL attached.
          </p>
        ) : (
          <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-[var(--wp-color-slate)]">
            {report.competitionsMissingSource.map((c) => (
              <li key={c.id}>
                <Link
                  href={`/competitions/${c.slug}`}
                  className="font-semibold text-[var(--wp-color-ink)] hover:underline"
                >
                  {c.name}
                </Link>{" "}
                ({c.status})
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* 3. Results missing school link */}
      <section className="rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] p-5 shadow-[var(--wp-shadow-sm)]">
        <h2 className="text-base font-bold text-[var(--wp-color-ink)]">
          Results Missing School / Club Link (
          {report.missingSchoolCount.toLocaleString()} total)
        </h2>
        {report.missingSchoolSamples.length === 0 ? (
          <p className="mt-2 text-xs font-medium text-[var(--wp-color-jade)]">
            ✓ Every result row is linked to a school/club.
          </p>
        ) : (
          <ul className="mt-2 divide-y divide-[var(--wp-color-veil)] text-xs">
            {report.missingSchoolSamples.map((r) => (
              <li key={r.id} className="py-2">
                <Link
                  href={`/athletes/${r.athleteHandle}`}
                  className="font-semibold text-[var(--wp-color-ink)] hover:underline"
                >
                  {r.athleteName}
                </Link>{" "}
                · {r.competitionName} ({r.eventName}) — raw school:{" "}
                <code className="rounded bg-[var(--wp-color-canvas)] px-1.5 py-0.5">
                  {r.rawSchoolName || "none"}
                </code>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* 4. Empty events & unused clubs */}
      <div className="grid gap-6 md:grid-cols-2">
        <section className="rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] p-5 shadow-[var(--wp-shadow-sm)]">
          <h2 className="text-base font-bold text-[var(--wp-color-ink)]">
            Empty Events ({report.emptyEvents.length})
          </h2>
          {report.emptyEvents.length === 0 ? (
            <p className="mt-2 text-xs font-medium text-[var(--wp-color-jade)]">
              ✓ No events with 0 results.
            </p>
          ) : (
            <ul className="mt-2 space-y-1.5 text-xs text-[var(--wp-color-slate)]">
              {report.emptyEvents.map((ev) => (
                <li key={ev.id}>
                  <Link
                    href={`/competitions/${ev.competitionSlug}`}
                    className="font-semibold text-[var(--wp-color-ink)] hover:underline"
                  >
                    {ev.competitionName}
                  </Link>{" "}
                  · {ev.division} {ev.name}
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] p-5 shadow-[var(--wp-shadow-sm)]">
          <h2 className="text-base font-bold text-[var(--wp-color-ink)]">
            Unused Clubs ({report.unusedClubs.length})
          </h2>
          {report.unusedClubs.length === 0 ? (
            <p className="mt-2 text-xs font-medium text-[var(--wp-color-jade)]">
              ✓ Every school/club has at least one athlete or result.
            </p>
          ) : (
            <ul className="mt-2 space-y-1 text-xs text-[var(--wp-color-slate)]">
              {report.unusedClubs.map((c) => (
                <li key={c.id}>
                  <Link
                    href={`/clubs/${c.slug}`}
                    className="font-semibold text-[var(--wp-color-ink)] hover:underline"
                  >
                    {c.name}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
