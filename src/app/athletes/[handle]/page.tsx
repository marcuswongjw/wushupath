import Link from "next/link";
import { notFound } from "next/navigation";
import { getAthleteProfile } from "@/lib/data";
import { RankBadge } from "@/components/ui";

export const revalidate = 60;

export default async function AthleteProfilePage({
  params,
}: {
  params: Promise<{ handle: string }>;
}) {
  const { handle } = await params;
  const a = await getAthleteProfile(handle);
  if (!a) notFound();

  const initials = a.fullName
    .split(" ")
    .slice(0, 2)
    .map((p) => p[0])
    .join("");
  const medals = a.history.reduce(
    (acc, h) => (h.medal ? { ...acc, [h.medal]: acc[h.medal] + 1 } : acc),
    { gold: 0, silver: 0, bronze: 0 }
  );

  // Progression chart for scored entries
  const series = [...a.history]
    .reverse()
    .filter((h) => !Number.isNaN(parseFloat(h.finalScore)));
  const scores = series.map((h) => parseFloat(h.finalScore));
  const min = scores.length ? Math.min(...scores) - 0.1 : 0;
  const max = scores.length ? Math.max(...scores) + 0.1 : 10;
  const W = 520,
    H = 120,
    P = 16;
  const pts = scores.map((s, i) => {
    const x =
      series.length === 1
        ? W / 2
        : P + (i * (W - 2 * P)) / (series.length - 1);
    const y = H - P - ((s - min) / (max - min || 1)) * (H - 2 * P);
    return [x, y] as const;
  });

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <Link
        href="/athletes"
        className="text-xs font-semibold text-[var(--wp-color-jade)] hover:underline"
      >
        ← Athlete directory
      </Link>

      {/* Profile header */}
      <header className="mt-4 flex flex-col gap-5 rounded-[var(--wp-radius-xl)] border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] p-6 shadow-[var(--wp-shadow-sm)] sm:flex-row sm:items-center">
        <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-[var(--wp-color-ink)] font-display text-xl font-bold text-white">
          {initials}
        </div>
        <div className="flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-extrabold tracking-tight text-[var(--wp-color-ink)]">
              {a.fullName}
            </h1>
            {a.chineseName ? (
              <span className="text-lg text-[var(--wp-color-slate)]">
                {a.chineseName}
              </span>
            ) : null}
            {a.isNationalSquad ? (
              <span className="rounded-full bg-[var(--wp-color-vermilion-mist)] px-2.5 py-0.5 text-xs font-semibold text-[var(--wp-color-vermilion-deep)]">
                National squad
              </span>
            ) : null}
            {a.claimed ? (
              <span className="rounded-full bg-[var(--wp-color-jade-mist)] px-2.5 py-0.5 text-xs font-semibold text-[var(--wp-color-jade-deep)]">
                ✓ Verified profile
              </span>
            ) : null}
          </div>
          <p className="mt-1 text-sm text-[var(--wp-color-slate)]">
            {a.schoolName} · {a.schoolType}
          </p>
          {a.primaryDisciplines.length > 0 ? (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {a.primaryDisciplines.map((d) => (
                <span
                  key={d}
                  className="rounded-md border border-[var(--wp-color-veil)] bg-[var(--wp-color-canvas)] px-2 py-0.5 text-xs text-[var(--wp-color-ink)]"
                >
                  {d}
                </span>
              ))}
            </div>
          ) : null}
        </div>
        <div className="flex gap-4 text-center tabular-nums">
          {(["gold", "silver", "bronze"] as const).map((m) => (
            <div key={m}>
              <p className="font-display text-2xl font-extrabold text-[var(--wp-color-ink)]">
                {medals[m]}
              </p>
              <p className="text-xs capitalize text-[var(--wp-color-slate)]">
                {m}
              </p>
            </div>
          ))}
        </div>
      </header>

      {!a.claimed ? (
        <div className="mt-4 flex flex-col items-start justify-between gap-3 rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-jade)]/30 bg-[var(--wp-color-jade-mist)]/60 p-4 sm:flex-row sm:items-center">
          <p className="text-sm text-[var(--wp-color-ink)]">
            Is this you or your child? Claim this profile to add a logbook and
            manage sharing.
          </p>
          <Link
            href="/login"
            className="rounded-lg bg-[var(--wp-color-jade)] px-4 py-2 text-sm font-semibold text-white hover:bg-[var(--wp-color-jade-deep)]"
          >
            Claim profile
          </Link>
        </div>
      ) : null}

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_1.5fr]">
        {/* Personal bests */}
        <section>
          <h2 className="text-lg font-bold text-[var(--wp-color-ink)]">
            Personal bests
          </h2>
          <div className="mt-3 space-y-2.5">
            {a.personalBests.map((pb) => (
              <div
                key={pb.discipline}
                className="flex items-center justify-between rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] px-4 py-3"
              >
                <div>
                  <p className="font-semibold text-[var(--wp-color-ink)]">
                    {pb.discipline}
                  </p>
                  <p className="text-xs text-[var(--wp-color-slate)]">
                    {pb.chineseName ? `${pb.chineseName} · ` : ""}
                    {pb.competition}
                  </p>
                </div>
                <span className="font-display text-xl font-bold tabular-nums text-[var(--wp-color-vermilion)]">
                  {pb.score}
                </span>
              </div>
            ))}
          </div>

          {pts.length > 0 ? (
            <>
              <h2 className="mt-6 text-lg font-bold text-[var(--wp-color-ink)]">
                Score progression
              </h2>
              <div className="mt-3 rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] p-3">
                <svg
                  viewBox={`0 0 ${W} ${H}`}
                  className="h-auto w-full"
                  role="img"
                  aria-label="Final score progression across competitions"
                >
                  <polyline
                    points={pts.map((p) => p.join(",")).join(" ")}
                    fill="none"
                    stroke="var(--wp-color-jade)"
                    strokeWidth="2.5"
                    strokeLinejoin="round"
                  />
                  {pts.map(([x, y], i) => (
                    <g key={i}>
                      <circle
                        cx={x}
                        cy={y}
                        r="4.5"
                        fill="var(--wp-color-card)"
                        stroke="var(--wp-color-vermilion)"
                        strokeWidth="2.5"
                      />
                      <text
                        x={x}
                        y={y - 9}
                        textAnchor="middle"
                        fontSize="11"
                        fill="var(--wp-color-slate)"
                        className="tabular-nums"
                      >
                        {series[i].finalScore}
                      </text>
                    </g>
                  ))}
                </svg>
                <p className="px-1 text-xs text-[var(--wp-color-slate)]">
                  Across disciplines, oldest → newest.
                </p>
              </div>
            </>
          ) : null}
        </section>

        {/* Competition timeline */}
        <section>
          <h2 className="text-lg font-bold text-[var(--wp-color-ink)]">
            Competition record
          </h2>
          <ol className="mt-3 overflow-hidden rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)]">
            {a.history.map((h, i) => (
              <li
                key={i}
                className="flex items-center gap-4 border-b border-[var(--wp-color-veil)] px-4 py-3.5 last:border-b-0"
              >
                {h.rank ? (
                  <RankBadge rank={h.rank} medal={h.medal} />
                ) : (
                  <span className="inline-flex h-7 w-7 items-center justify-center text-xs text-[var(--wp-color-slate)]">
                    —
                  </span>
                )}
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-[var(--wp-color-ink)]">
                    {h.eventName}
                  </p>
                  <Link
                    href={`/competitions/${h.competitionSlug}`}
                    className="text-xs text-[var(--wp-color-slate)] hover:text-[var(--wp-color-jade)] hover:underline"
                  >
                    {h.competitionName} · {h.division}
                  </Link>
                  {h.scoreA !== "—" ? (
                    <p className="mt-0.5 text-xs tabular-nums text-[var(--wp-color-slate)]">
                      A {h.scoreA} · B {h.scoreB} · C {h.scoreC}
                    </p>
                  ) : null}
                </div>
                <div className="text-right">
                  <p className="font-display text-lg font-bold tabular-nums text-[var(--wp-color-ink)]">
                    {h.finalScore}
                  </p>
                  <p className="text-xs text-[var(--wp-color-slate)]">
                    {h.year}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </div>
  );
}
