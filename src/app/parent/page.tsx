import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { LogbookEntryForm } from "@/components/LogbookEntryForm";
import { DeleteLogbookButton } from "@/components/DeleteLogbookButton";

export const metadata = {
  title: "Parent & Family Workspace — WushuPath",
};

function eligibilitySummary(birthYear: number | null, refYear = 2026): string | null {
  if (!birthYear) return null;
  const age = refYear - birthYear;
  const snwc =
    age <= 11
      ? "SNWC Children (≤11)"
      : age <= 14
        ? "SNWC Junior (12–14)"
        : age <= 18
          ? "SNWC Youth (15–18)"
          : "SNWC Open";
  const psTrad =
    age <= 7
      ? "PS Trad T1 (≤7)"
      : age <= 12
        ? "PS Trad T2 (8–12)"
        : age <= 17
          ? "PS Trad T3 (13–17)"
          : "PS Trad T4+";
  return `${snwc} · ${psTrad}`;
}

const READINESS_STYLES: Record<string, { label: string; cls: string }> = {
  learning: {
    label: "Learning",
    cls: "bg-[var(--wp-color-canvas)] text-[var(--wp-color-slate)]",
  },
  polishing: {
    label: "Polishing",
    cls: "bg-[var(--wp-color-gold-mist)] text-[var(--wp-color-gold)]",
  },
  competition_ready: {
    label: "Competition ready",
    cls: "bg-[var(--wp-color-jade-mist)] text-[var(--wp-color-jade-deep)]",
  },
  archived: {
    label: "Archived",
    cls: "bg-[var(--wp-color-veil)] text-[var(--wp-color-slate)]",
  },
};

export default async function ParentWorkspacePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?next=/parent");
  }

  const admin = createAdminClient();

  // Fetch all athletes linked via approved family_connections OR direct claimed_by_user_id
  const [famRes, ownedRes, discRes] = await Promise.all([
    admin
      .from("family_connections")
      .select(
        "athlete_id, athletes(id, handle, full_name, chinese_name, cohort_year, schools_clubs(name))"
      )
      .eq("parent_user_id", user.id)
      .eq("status", "approved"),
    admin
      .from("athletes")
      .select("id, handle, full_name, chinese_name, cohort_year, schools_clubs(name)")
      .eq("claimed_by_user_id", user.id),
    admin
      .from("disciplines")
      .select("id, name")
      .order("name", { ascending: true })
      .limit(120),
  ]);

  type RawAthlete = {
    id: string;
    handle: string;
    full_name: string;
    chinese_name: string | null;
    cohort_year: number | null;
    schools_clubs?: { name?: string } | Array<{ name?: string }> | null;
  };

  const athleteMap = new Map<string, RawAthlete>();
  for (const row of famRes.data || []) {
    const a = (Array.isArray(row.athletes) ? row.athletes[0] : row.athletes) as RawAthlete | null;
    if (a?.id) athleteMap.set(a.id, a);
  }
  for (const a of (ownedRes.data || []) as RawAthlete[]) {
    if (a?.id) athleteMap.set(a.id, a);
  }

  const linkedAthletes = [...athleteMap.values()];
  const athleteIds = linkedAthletes.map((a) => a.id);

  // Fetch results & logbook entries for linked athletes
  let resultsByAthlete = new Map<
    string,
    { bestScore: string | null; latestEvent: string | null; latestScore: string | null; medals: number }
  >();
  let logEntries: Array<{
    id: string;
    athleteId: string;
    athleteName: string;
    athleteHandle: string;
    authorId: string;
    authorName: string;
    authorRole: string;
    disciplineName: string | null;
    entryDate: string;
    title: string;
    readiness: string;
    nanduChecklist: Array<{ code: string; name: string; landed: boolean }> | null;
    videoUrl: string | null;
    notes: string | null;
    isSharedWithParent: boolean;
    isSharedWithCoach: boolean;
  }> = [];

  if (athleteIds.length > 0) {
    const [resRows, lbRows] = await Promise.all([
      admin
        .from("results")
        .select("athlete_id, final_score, medal, events(name, competitions(year))")
        .in("athlete_id", athleteIds),
      admin
        .from("logbook_entries")
        .select(
          "id, athlete_id, author_user_id, entry_date, title, readiness, nandu_checklist, video_url, notes, is_shared_with_parent, is_shared_with_coach, disciplines(name), author:profiles!logbook_entries_author_user_id_profiles_id_fk(display_name, role)"
        )
        .in("athlete_id", athleteIds)
        .order("entry_date", { ascending: false })
        .order("created_at", { ascending: false })
        .limit(60),
    ]);

    resultsByAthlete = new Map();
    for (const r of resRows.data || []) {
      const cur = resultsByAthlete.get(r.athlete_id) ?? {
        bestScore: null,
        latestEvent: null,
        latestScore: null,
        medals: 0,
      };
      if (r.medal) cur.medals++;
      if (r.final_score) {
        const s = Number(r.final_score);
        if (!cur.bestScore || s > Number(cur.bestScore)) {
          cur.bestScore = s.toFixed(3);
        }
        const ev = (Array.isArray(r.events) ? r.events[0] : r.events) as {
          name?: string;
        } | null;
        if (!cur.latestEvent && ev?.name) {
          cur.latestEvent = ev.name;
          cur.latestScore = s.toFixed(3);
        }
      }
      resultsByAthlete.set(r.athlete_id, cur);
    }

    logEntries = (lbRows.data || [])
      .filter((l) => l.author_user_id === user.id || l.is_shared_with_parent)
      .map((l) => {
        const ath = athleteMap.get(l.athlete_id);
        const disc = (
          Array.isArray(l.disciplines) ? l.disciplines[0] : l.disciplines
        ) as { name?: string } | null;
        const auth = (
          Array.isArray(l.author) ? l.author[0] : l.author
        ) as { display_name?: string; role?: string } | null;
        return {
          id: l.id,
          athleteId: l.athlete_id,
          athleteName: ath?.full_name ?? "Athlete",
          athleteHandle: ath?.handle ?? "",
          authorId: l.author_user_id,
          authorName: auth?.display_name ?? "Member",
          authorRole: auth?.role ?? "athlete",
          disciplineName: disc?.name ?? null,
          entryDate: l.entry_date,
          title: l.title,
          readiness: l.readiness,
          nanduChecklist:
            (l.nandu_checklist as Array<{
              code: string;
              name: string;
              landed: boolean;
            }> | null) ?? null,
          videoUrl: l.video_url,
          notes: l.notes,
          isSharedWithParent: l.is_shared_with_parent,
          isSharedWithCoach: l.is_shared_with_coach,
        };
      });
  }

  const familyLogs = logEntries.filter(
    (l) => l.authorId === user.id || l.authorRole !== "coach"
  );
  const coachNotes = logEntries.filter(
    (l) => l.authorId !== user.id && l.authorRole === "coach"
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--wp-color-veil)] pb-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--wp-color-vermilion)]">
            Parent &amp; Family Workspace · 家长专区
          </p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-[var(--wp-color-ink)]">
            My Children &amp; Training Logbook
          </h1>
          <p className="mt-1 text-sm text-[var(--wp-color-slate)]">
            Follow your child&apos;s age-group eligibility, routine readiness,
            training videos, and shared coach notes in one private view.
          </p>
        </div>
        <Link
          href="/athletes"
          className="rounded-lg border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] px-3.5 py-2 text-xs font-semibold text-[var(--wp-color-ink)] hover:bg-white"
        >
          + Link another child
        </Link>
      </div>

      {/* 1. My Children Overview */}
      <section className="mt-8">
        <h2 className="text-lg font-bold text-[var(--wp-color-ink)]">
          1. Linked Athletes ({linkedAthletes.length})
        </h2>

        {linkedAthletes.length === 0 ? (
          <div className="mt-3 rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-veil)] border-l-4 border-l-[var(--wp-color-vermilion)] bg-[var(--wp-color-card)] p-6 shadow-[var(--wp-shadow-sm)]">
            <p className="font-bold text-[var(--wp-color-ink)]">
              No linked children yet
            </p>
            <p className="mt-1 text-sm text-[var(--wp-color-slate)]">
              Find your child in the Athlete Directory and submit a{" "}
              <strong>Parent or Guardian</strong> claim. Once approved, their
              cards, logbook, and coach notes will appear here automatically.
            </p>
            <div className="mt-4 flex gap-3">
              <Link
                href="/athletes"
                className="rounded-lg bg-[var(--wp-color-vermilion)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--wp-color-vermilion-deep)]"
              >
                Find my child&apos;s profile →
              </Link>
              <Link
                href="/account"
                className="rounded-lg border border-[var(--wp-color-veil)] bg-white px-4 py-2 text-xs font-semibold text-[var(--wp-color-ink)]"
              >
                Check pending claims
              </Link>
            </div>
          </div>
        ) : (
          <div className="mt-3 grid gap-4 md:grid-cols-2">
            {linkedAthletes.map((a) => {
              const club = Array.isArray(a.schools_clubs)
                ? a.schools_clubs[0]
                : a.schools_clubs;
              const stats = resultsByAthlete.get(a.id);
              const elig = eligibilitySummary(a.cohort_year);
              return (
                <div
                  key={a.id}
                  className="rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] p-5 shadow-[var(--wp-shadow-sm)]"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <Link
                        href={`/athletes/${a.handle}`}
                        className="text-lg font-extrabold text-[var(--wp-color-ink)] hover:text-[var(--wp-color-vermilion)] hover:underline"
                      >
                        {a.full_name}
                      </Link>
                      {a.chinese_name ? (
                        <span className="ml-2 text-sm text-[var(--wp-color-slate)]">
                          {a.chinese_name}
                        </span>
                      ) : null}
                      <p className="mt-0.5 text-xs text-[var(--wp-color-slate)]">
                        {club?.name ?? "Independent"}
                        {a.cohort_year ? ` · Born ${a.cohort_year}` : ""}
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                      <Link
                        href={`/athletes/${a.handle}/portfolio`}
                        className="rounded-lg bg-[var(--wp-color-ink)] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[var(--wp-color-vermilion)]"
                      >
                        DSA PDF
                      </Link>
                      <Link
                        href={`/athletes/${a.handle}`}
                        className="rounded-lg border border-[var(--wp-color-veil)] bg-[var(--wp-color-canvas)] px-3 py-1.5 text-xs font-semibold text-[var(--wp-color-ink)] hover:bg-white"
                      >
                        View / Edit →
                      </Link>
                    </div>
                  </div>

                  {elig ? (
                    <p className="mt-3 rounded-md bg-[var(--wp-color-canvas)] px-3 py-1.5 text-xs font-medium text-[var(--wp-color-ink)]">
                      2026 Eligibility: {elig}
                    </p>
                  ) : (
                    <p className="mt-3 rounded-md bg-[var(--wp-color-canvas)] px-3 py-1.5 text-xs text-[var(--wp-color-slate)]">
                      Add birth year on the profile to auto-calculate SNWC &amp;
                      Pesta Sukan age-group eligibility.
                    </p>
                  )}

                  <dl className="mt-4 grid grid-cols-3 gap-2 border-t border-[var(--wp-color-veil)] pt-3 text-center tabular-nums">
                    <div>
                      <dt className="text-[11px] text-[var(--wp-color-slate)]">
                        Personal best
                      </dt>
                      <dd className="font-display text-base font-extrabold text-[var(--wp-color-vermilion)]">
                        {stats?.bestScore ?? "—"}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[11px] text-[var(--wp-color-slate)]">
                        Podiums
                      </dt>
                      <dd className="font-display text-base font-extrabold text-[var(--wp-color-ink)]">
                        {stats?.medals ?? 0}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[11px] text-[var(--wp-color-slate)]">
                        Latest score
                      </dt>
                      <dd className="font-display text-base font-extrabold text-[var(--wp-color-jade)]">
                        {stats?.latestScore ?? "—"}
                      </dd>
                    </div>
                  </dl>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {linkedAthletes.length > 0 ? (
        <div className="mt-10 grid gap-8 lg:grid-cols-[1.45fr_1fr]">
          {/* 2. Routine & Training Logbook */}
          <section className="space-y-4">
            <h2 className="text-lg font-bold text-[var(--wp-color-ink)]">
              2. Routine &amp; Training Logbook
            </h2>

            <LogbookEntryForm
              athletes={linkedAthletes.map((a) => ({
                id: a.id,
                fullName: a.full_name,
              }))}
              disciplines={(discRes.data || []).map((d) => ({
                id: d.id,
                name: d.name,
              }))}
              mode="parent"
            />

            {familyLogs.length === 0 ? (
              <div className="rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] p-5 text-sm text-[var(--wp-color-slate)]">
                No training logs recorded yet. Add your first routine milestone
                above.
              </div>
            ) : (
              <ul className="space-y-3">
                {familyLogs.map((entry) => {
                  const badge =
                    READINESS_STYLES[entry.readiness] ??
                    READINESS_STYLES.learning;
                  return (
                    <li
                      key={entry.id}
                      className="rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] p-4 shadow-[var(--wp-shadow-sm)]"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-semibold text-[var(--wp-color-ink)]">
                              {entry.title}
                            </span>
                            <span
                              className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${badge.cls}`}
                            >
                              {badge.label}
                            </span>
                          </div>
                          <p className="mt-0.5 text-xs text-[var(--wp-color-slate)]">
                            {entry.athleteName}
                            {entry.disciplineName
                              ? ` · ${entry.disciplineName}`
                              : ""}{" "}
                            · {entry.entryDate}
                            {entry.isSharedWithCoach
                              ? " · Shared with coach"
                              : " · Private"}
                          </p>
                        </div>
                        {entry.authorId === user.id ? (
                          <DeleteLogbookButton id={entry.id} />
                        ) : null}
                      </div>

                      {entry.notes ? (
                        <p className="mt-2 text-sm leading-relaxed text-[var(--wp-color-charcoal)]">
                          {entry.notes}
                        </p>
                      ) : null}

                      {entry.nanduChecklist && entry.nanduChecklist.length > 0 ? (
                        <div className="mt-2.5 flex flex-wrap gap-1.5">
                          {entry.nanduChecklist.map((n) => (
                            <span
                              key={n.code + n.name}
                              className="rounded-md border border-[var(--wp-color-veil)] bg-[var(--wp-color-canvas)] px-2 py-0.5 text-xs text-[var(--wp-color-ink)]"
                            >
                              {n.landed ? "✓ " : "○ "}
                              {n.name}
                            </span>
                          ))}
                        </div>
                      ) : null}

                      {entry.videoUrl ? (
                        <a
                          href={entry.videoUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-2.5 inline-block text-xs font-semibold text-[var(--wp-color-jade)] underline"
                        >
                          Watch run-through video ↗
                        </a>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          {/* 3. Coach Notes Feed */}
          <section>
            <h2 className="text-lg font-bold text-[var(--wp-color-ink)]">
              3. Coach Notes Feed
            </h2>
            <p className="mt-0.5 text-xs text-[var(--wp-color-slate)]">
              Feedback shared by linked coaches after trials or competitions.
            </p>

            {coachNotes.length === 0 ? (
              <div className="mt-3 rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] p-5 text-sm text-[var(--wp-color-slate)]">
                No shared coach notes yet. When a linked coach shares a debrief
                note, it will appear here automatically.
              </div>
            ) : (
              <ul className="mt-3 space-y-3">
                {coachNotes.map((n) => (
                  <li
                    key={n.id}
                    className="rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-veil)] border-l-4 border-l-[var(--wp-color-jade)] bg-[var(--wp-color-card)] p-4 shadow-[var(--wp-shadow-sm)]"
                  >
                    <p className="text-xs font-semibold text-[var(--wp-color-jade)]">
                      Coach {n.authorName} · {n.entryDate}
                    </p>
                    <p className="mt-1 font-semibold text-[var(--wp-color-ink)]">
                      {n.title}
                    </p>
                    <p className="text-xs text-[var(--wp-color-slate)]">
                      {n.athleteName}
                      {n.disciplineName ? ` · ${n.disciplineName}` : ""}
                    </p>
                    {n.notes ? (
                      <p className="mt-2 text-sm leading-relaxed text-[var(--wp-color-charcoal)]">
                        {n.notes}
                      </p>
                    ) : null}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      ) : null}
    </div>
  );
}
