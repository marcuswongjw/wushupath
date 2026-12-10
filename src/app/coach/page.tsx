import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { LogbookEntryForm } from "@/components/LogbookEntryForm";
import { DeleteLogbookButton } from "@/components/DeleteLogbookButton";

export const metadata = {
  title: "Coach & Squad Workspace — WushuPath",
};

export default async function CoachWorkspacePage({
  searchParams,
}: {
  searchParams: Promise<{ club?: string }>;
}) {
  const { club: clubFilter } = await searchParams;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?next=/coach");
  }

  const admin = createAdminClient();

  const [squadRes, discRes] = await Promise.all([
    admin
      .from("coach_squad_members")
      .select(
        "id, division_tag, athletes(id, handle, full_name, chinese_name, cohort_year), schools_clubs(slug, name)"
      )
      .eq("coach_user_id", user.id),
    admin
      .from("disciplines")
      .select("id, name")
      .order("name", { ascending: true })
      .limit(120),
  ]);

  type SquadItem = {
    athleteId: string;
    handle: string;
    fullName: string;
    chineseName: string | null;
    cohortYear: number | null;
    divisionTag: string | null;
    clubSlug: string | null;
    clubName: string;
  };

  const squad: SquadItem[] = (squadRes.data || [])
    .map((row) => {
      const a = (Array.isArray(row.athletes) ? row.athletes[0] : row.athletes) as {
        id?: string;
        handle?: string;
        full_name?: string;
        chinese_name?: string | null;
        cohort_year?: number | null;
      } | null;
      const c = (
        Array.isArray(row.schools_clubs)
          ? row.schools_clubs[0]
          : row.schools_clubs
      ) as { slug?: string; name?: string } | null;
      if (!a?.id || !a.handle || !a.full_name) return null;
      return {
        athleteId: a.id,
        handle: a.handle,
        fullName: a.full_name,
        chineseName: a.chinese_name ?? null,
        cohortYear: a.cohort_year ?? null,
        divisionTag: row.division_tag ?? null,
        clubSlug: c?.slug ?? null,
        clubName: c?.name ?? "Independent",
      };
    })
    .filter((x): x is SquadItem => x !== null);

  const clubsInSquad = [...new Set(squad.map((s) => s.clubName))].sort();
  const filteredSquad = clubFilter
    ? squad.filter((s) => s.clubName === clubFilter)
    : squad;

  const athleteIds = filteredSquad.map((s) => s.athleteId);

  // Pull squad results + compute live podium benchmarks for their disciplines
  const squadStats = new Map<
    string,
    {
      bestScore: number | null;
      topDisciplineId: string | null;
      topDisciplineName: string | null;
      families: string[];
      medals: number;
    }
  >();
  const benchmarkByDisc = new Map<
    string,
    { podiumAvg: number; top8Avg: number; sampleSize: number }
  >();
  let debriefs: Array<{
    id: string;
    athleteName: string;
    disciplineName: string | null;
    entryDate: string;
    title: string;
    readiness: string;
    notes: string | null;
    videoUrl: string | null;
    isSharedWithParent: boolean;
  }> = [];

  if (athleteIds.length > 0) {
    const [resRows, debRows] = await Promise.all([
      admin
        .from("results")
        .select(
          "athlete_id, final_score, medal, events(discipline_id, disciplines(id, name, family))"
        )
        .in("athlete_id", athleteIds),
      admin
        .from("logbook_entries")
        .select(
          "id, athlete_id, entry_date, title, readiness, notes, video_url, is_shared_with_parent, disciplines(name)"
        )
        .eq("author_user_id", user.id)
        .in("athlete_id", athleteIds)
        .order("entry_date", { ascending: false })
        .order("created_at", { ascending: false })
        .limit(40),
    ]);

    const discIdsToBenchmark = new Set<string>();
    for (const r of resRows.data || []) {
      const ev = (Array.isArray(r.events) ? r.events[0] : r.events) as {
        discipline_id?: string | null;
        disciplines?:
          | { id?: string; name?: string; family?: string }
          | Array<{ id?: string; name?: string; family?: string }>;
      } | null;
      const disc = ev
        ? Array.isArray(ev.disciplines)
          ? ev.disciplines[0]
          : ev.disciplines
        : null;

      const cur = squadStats.get(r.athlete_id) ?? {
        bestScore: null,
        topDisciplineId: null,
        topDisciplineName: null,
        families: [],
        medals: 0,
      };
      if (r.medal) cur.medals++;
      if (disc?.family && !cur.families.includes(disc.family)) {
        cur.families.push(disc.family);
      }
      if (r.final_score) {
        const s = Number(r.final_score);
        if (cur.bestScore === null || s > cur.bestScore) {
          cur.bestScore = s;
          cur.topDisciplineId = disc?.id ?? ev?.discipline_id ?? null;
          cur.topDisciplineName = disc?.name ?? null;
        }
      }
      squadStats.set(r.athlete_id, cur);
    }

    for (const st of squadStats.values()) {
      if (st.topDisciplineId) discIdsToBenchmark.add(st.topDisciplineId);
    }

    if (discIdsToBenchmark.size > 0) {
      const { data: benchRows } = await admin
        .from("results")
        .select("rank, final_score, events!inner(discipline_id)")
        .in("events.discipline_id", [...discIdsToBenchmark])
        .not("final_score", "is", null)
        .lte("rank", 8)
        .limit(500);

      const grouped = new Map<string, { podium: number[]; top8: number[] }>();
      for (const b of benchRows || []) {
        const ev = (Array.isArray(b.events) ? b.events[0] : b.events) as {
          discipline_id?: string;
        } | null;
        const did = ev?.discipline_id;
        if (!did || !b.final_score) continue;
        const g = grouped.get(did) ?? { podium: [], top8: [] };
        const val = Number(b.final_score);
        g.top8.push(val);
        if (b.rank && b.rank <= 3) g.podium.push(val);
        grouped.set(did, g);
      }

      for (const [did, g] of grouped.entries()) {
        const avg = (arr: number[]) =>
          arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : 0;
        benchmarkByDisc.set(did, {
          podiumAvg: avg(g.podium),
          top8Avg: avg(g.top8),
          sampleSize: g.top8.length,
        });
      }
    }

    const nameById = new Map(filteredSquad.map((s) => [s.athleteId, s.fullName]));
    debriefs = (debRows.data || []).map((d) => {
      const disc = (
        Array.isArray(d.disciplines) ? d.disciplines[0] : d.disciplines
      ) as { name?: string } | null;
      return {
        id: d.id,
        athleteName: nameById.get(d.athlete_id) ?? "Athlete",
        disciplineName: disc?.name ?? null,
        entryDate: d.entry_date,
        title: d.title,
        readiness: d.readiness,
        notes: d.notes,
        videoUrl: d.video_url,
        isSharedWithParent: d.is_shared_with_parent,
      };
    });
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--wp-color-veil)] pb-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--wp-color-vermilion)]">
            Coach &amp; School CCA Workspace · 教练专区
          </p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-[var(--wp-color-ink)]">
            Squad Roster, Benchmarks &amp; Debriefs
          </h1>
          <p className="mt-1 text-sm text-[var(--wp-color-slate)]">
            Track your linked squad across disciplines, benchmark PBs against
            historical podium scores, and log private or parent-shared debriefs.
          </p>
        </div>
        <Link
          href="/athletes"
          className="rounded-lg border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] px-3.5 py-2 text-xs font-semibold text-[var(--wp-color-ink)] hover:bg-white"
        >
          + Link squad athlete
        </Link>
      </div>

      {/* 1. Squad Roster & Benchmark Matrix */}
      <section className="mt-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-[var(--wp-color-ink)]">
            1. Squad Roster &amp; Podium Benchmark Matrix ({filteredSquad.length})
          </h2>

          {clubsInSquad.length > 1 ? (
            <div className="flex flex-wrap gap-1.5">
              <Link
                href="/coach"
                className={`rounded-full px-3 py-1 text-xs font-semibold ${
                  !clubFilter
                    ? "bg-[var(--wp-color-ink)] text-white"
                    : "border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] text-[var(--wp-color-slate)]"
                }`}
              >
                All clubs
              </Link>
              {clubsInSquad.map((cn) => (
                <Link
                  key={cn}
                  href={`/coach?club=${encodeURIComponent(cn)}`}
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${
                    clubFilter === cn
                      ? "bg-[var(--wp-color-ink)] text-white"
                      : "border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] text-[var(--wp-color-slate)]"
                  }`}
                >
                  {cn}
                </Link>
              ))}
            </div>
          ) : null}
        </div>

        {filteredSquad.length === 0 ? (
          <div className="mt-3 rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-veil)] border-l-4 border-l-[var(--wp-color-vermilion)] bg-[var(--wp-color-card)] p-6 shadow-[var(--wp-shadow-sm)]">
            <p className="font-bold text-[var(--wp-color-ink)]">
              No squad athletes linked yet
            </p>
            <p className="mt-1 text-sm text-[var(--wp-color-slate)]">
              Open any athlete&apos;s profile and submit a{" "}
              <strong>Coach / CCA Teacher</strong> claim. Once approved, they
              appear here with live podium benchmarks and debrief tools.
            </p>
            <Link
              href="/athletes"
              className="mt-4 inline-block rounded-lg bg-[var(--wp-color-vermilion)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--wp-color-vermilion-deep)]"
            >
              Browse athletes →
            </Link>
          </div>
        ) : (
          <div className="mt-3 overflow-x-auto rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] shadow-[var(--wp-shadow-sm)]">
            <table className="w-full text-sm">
              <thead className="bg-[var(--wp-color-canvas)] text-left text-xs text-[var(--wp-color-slate)]">
                <tr>
                  <th className="px-4 py-2.5 font-medium">Athlete</th>
                  <th className="py-2.5 font-medium">Club / School</th>
                  <th className="py-2.5 font-medium">Specialties</th>
                  <th className="py-2.5 text-right font-medium">Athlete PB</th>
                  <th className="py-2.5 text-right font-medium">
                    Podium Avg
                  </th>
                  <th className="px-4 py-2.5 text-right font-medium">
                    vs. Podium
                  </th>
                </tr>
              </thead>
              <tbody className="tabular-nums">
                {filteredSquad.map((s) => {
                  const st = squadStats.get(s.athleteId);
                  const bench = st?.topDisciplineId
                    ? benchmarkByDisc.get(st.topDisciplineId)
                    : undefined;
                  const gap =
                    st?.bestScore && bench?.podiumAvg
                      ? st.bestScore - bench.podiumAvg
                      : null;
                  return (
                    <tr
                      key={s.athleteId}
                      className="border-t border-[var(--wp-color-veil)] hover:bg-[var(--wp-color-canvas)]/60"
                    >
                      <td className="px-4 py-3">
                        <Link
                          href={`/athletes/${s.handle}`}
                          className="font-semibold text-[var(--wp-color-ink)] hover:text-[var(--wp-color-vermilion)] hover:underline"
                        >
                          {s.fullName}
                        </Link>
                        {s.cohortYear ? (
                          <span className="ml-1.5 text-xs text-[var(--wp-color-slate)]">
                            (b. {s.cohortYear})
                          </span>
                        ) : null}
                      </td>
                      <td className="py-3 text-xs text-[var(--wp-color-slate)]">
                        {s.clubName}
                      </td>
                      <td className="py-3 text-xs text-[var(--wp-color-slate)]">
                        {st?.families.slice(0, 3).join(" · ") || "—"}
                      </td>
                      <td className="py-3 text-right font-display font-bold text-[var(--wp-color-ink)]">
                        {st?.bestScore ? st.bestScore.toFixed(3) : "—"}
                        {st?.topDisciplineName ? (
                          <span className="block font-sans text-[11px] font-normal text-[var(--wp-color-slate)]">
                            {st.topDisciplineName}
                          </span>
                        ) : null}
                      </td>
                      <td className="py-3 text-right text-xs text-[var(--wp-color-slate)]">
                        {bench?.podiumAvg ? (
                          <>
                            <span className="font-semibold text-[var(--wp-color-ink)]">
                              {bench.podiumAvg.toFixed(3)}
                            </span>
                            <span className="block text-[11px] text-[var(--wp-color-slate)]">
                              n={bench.sampleSize} (2025–26)
                            </span>
                          </>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td className="px-4 py-3 text-right text-xs font-semibold">
                        {gap !== null ? (
                          <span
                            className={
                              gap >= 0
                                ? "text-[var(--wp-color-jade)]"
                                : "text-[var(--wp-color-vermilion)]"
                            }
                          >
                            {gap >= 0 ? "+" : ""}
                            {gap.toFixed(3)}
                          </span>
                        ) : (
                          "—"
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* 2. Athlete Debrief Notes */}
      {filteredSquad.length > 0 ? (
        <section className="mt-10 space-y-4">
          <h2 className="text-lg font-bold text-[var(--wp-color-ink)]">
            2. Athlete Debrief Notes
          </h2>

          <LogbookEntryForm
            athletes={filteredSquad.map((s) => ({
              id: s.athleteId,
              fullName: s.fullName,
            }))}
            disciplines={(discRes.data || []).map((d) => ({
              id: d.id,
              name: d.name,
            }))}
            mode="coach"
          />

          {debriefs.length === 0 ? (
            <div className="rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] p-5 text-sm text-[var(--wp-color-slate)]">
              No debrief notes logged yet.
            </div>
          ) : (
            <ul className="space-y-3">
              {debriefs.map((d) => (
                <li
                  key={d.id}
                  className="rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] p-4 shadow-[var(--wp-shadow-sm)]"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-[var(--wp-color-ink)]">
                          {d.title}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                            d.isSharedWithParent
                              ? "bg-[var(--wp-color-jade-mist)] text-[var(--wp-color-jade-deep)]"
                              : "bg-[var(--wp-color-canvas)] text-[var(--wp-color-slate)]"
                          }`}
                        >
                          {d.isSharedWithParent
                            ? "Shared with family"
                            : "Coach-only"}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-[var(--wp-color-slate)]">
                        {d.athleteName}
                        {d.disciplineName ? ` · ${d.disciplineName}` : ""} ·{" "}
                        {d.entryDate}
                      </p>
                    </div>
                    <DeleteLogbookButton id={d.id} />
                  </div>
                  {d.notes ? (
                    <p className="mt-2 text-sm leading-relaxed text-[var(--wp-color-charcoal)]">
                      {d.notes}
                    </p>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : null}
    </div>
  );
}
