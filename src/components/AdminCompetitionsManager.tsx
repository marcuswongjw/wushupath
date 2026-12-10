"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ClubOption } from "./AdminLinksManager";

export interface AdminCompetitionItem {
  id: string;
  slug: string;
  name: string;
  year: number;
  status: string;
  sourceLabel: string;
  sourceUrl: string;
  lastImportedAt: string;
}

interface EventOption {
  id: string;
  slug: string;
  name: string;
  division: string;
  entry_count: number;
}

interface AdminResultRow {
  id: string;
  rank: number | null;
  medal: string;
  status: string;
  scoreA: string;
  scoreB: string;
  scoreC: string;
  deduction: string;
  finalScore: string;
  schoolClubId: string;
  schoolName: string;
  athleteHandle: string;
  athleteName: string;
}

export function AdminCompetitionsManager({
  competitions,
  clubs,
}: {
  competitions: AdminCompetitionItem[];
  clubs: ClubOption[];
}) {
  const router = useRouter();
  const [editingComp, setEditingComp] = useState<AdminCompetitionItem | null>(
    null
  );
  const [savingComp, setSavingComp] = useState(false);

  // Result correction drill-down
  const [selectedCompId, setSelectedCompId] = useState(
    competitions[0]?.id ?? ""
  );
  const [events, setEvents] = useState<EventOption[]>([]);
  const [loadingEvents, setLoadingEvents] = useState(false);
  const [selectedEventId, setSelectedEventId] = useState("");
  const [results, setResults] = useState<AdminResultRow[]>([]);
  const [loadingResults, setLoadingResults] = useState(false);

  const [editingResult, setEditingResult] = useState<AdminResultRow | null>(
    null
  );
  const [savingResult, setSavingResult] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function saveComp(e: React.FormEvent) {
    e.preventDefault();
    if (!editingComp) return;
    setError(null);
    setNotice(null);
    setSavingComp(true);
    try {
      const res = await fetch(`/api/admin/competitions/${editingComp.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: editingComp.status,
          sourceLabel: editingComp.sourceLabel,
          sourceUrl: editingComp.sourceUrl,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not update competition");
      setNotice(`Updated ${editingComp.name}.`);
      setEditingComp(null);
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not update competition"
      );
    } finally {
      setSavingComp(false);
    }
  }

  async function loadEvents(compId: string) {
    setSelectedCompId(compId);
    setSelectedEventId("");
    setResults([]);
    setEvents([]);
    if (!compId) return;
    setLoadingEvents(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/competitions/${compId}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not load events");
      setEvents(data.events ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load events");
    } finally {
      setLoadingEvents(false);
    }
  }

  async function loadResults(eventId: string) {
    setSelectedEventId(eventId);
    setResults([]);
    setEditingResult(null);
    if (!eventId) return;
    setLoadingResults(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/admin/results?eventId=${encodeURIComponent(eventId)}`
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not load results");
      setResults(data.results ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load results");
    } finally {
      setLoadingResults(false);
    }
  }

  async function saveResult(e: React.FormEvent) {
    e.preventDefault();
    if (!editingResult) return;
    setError(null);
    setNotice(null);
    setSavingResult(true);
    try {
      const res = await fetch(`/api/admin/results/${editingResult.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rank: editingResult.rank,
          medal: editingResult.medal,
          status: editingResult.status,
          scoreA: editingResult.scoreA,
          scoreB: editingResult.scoreB,
          scoreC: editingResult.scoreC,
          deduction: editingResult.deduction,
          finalScore: editingResult.finalScore,
          schoolClubId: editingResult.schoolClubId || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not update result");
      setNotice(`Saved result correction for ${editingResult.athleteName}.`);
      setEditingResult(null);
      await loadResults(selectedEventId);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update result");
    } finally {
      setSavingResult(false);
    }
  }

  return (
    <div className="mt-6 space-y-8">
      {error ? (
        <div
          role="alert"
          className="rounded-lg border border-[var(--wp-color-error)]/30 bg-[var(--wp-color-vermilion-mist)]/60 p-3 text-xs font-medium text-[var(--wp-color-error)]"
        >
          {error}
        </div>
      ) : null}
      {notice ? (
        <div
          role="status"
          className="rounded-lg border border-[var(--wp-color-jade)]/30 bg-[var(--wp-color-jade-mist)]/60 p-3 text-xs font-medium text-[var(--wp-color-jade-deep)]"
        >
          {notice}
        </div>
      ) : null}

      {/* Competitions metadata */}
      <section>
        <h2 className="text-lg font-bold text-[var(--wp-color-ink)]">
          Competitions &amp; Source Provenance ({competitions.length})
        </h2>

        {editingComp ? (
          <form
            onSubmit={saveComp}
            className="mt-3 rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-jade)]/40 bg-[var(--wp-color-card)] p-5 shadow-[var(--wp-shadow-sm)]"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[var(--wp-color-ink)]">
                Editing: {editingComp.name}
              </h3>
              <button
                type="button"
                onClick={() => setEditingComp(null)}
                className="text-xs font-semibold text-[var(--wp-color-slate)]"
              >
                Close
              </button>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-semibold text-[var(--wp-color-ink)]">
                  Status
                </label>
                <select
                  value={editingComp.status}
                  onChange={(e) =>
                    setEditingComp({ ...editingComp, status: e.target.value })
                  }
                  className="mt-1 h-9 w-full rounded-lg border border-[var(--wp-color-grey)] bg-white px-3 text-sm outline-none focus:border-[var(--wp-color-jade)]"
                >
                  <option value="upcoming">upcoming</option>
                  <option value="in_progress">in_progress</option>
                  <option value="provisional">provisional</option>
                  <option value="official">official</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[var(--wp-color-ink)]">
                  Source badge label
                </label>
                <input
                  type="text"
                  value={editingComp.sourceLabel}
                  onChange={(e) =>
                    setEditingComp({
                      ...editingComp,
                      sourceLabel: e.target.value,
                    })
                  }
                  placeholder="Official NSG PDF"
                  className="mt-1 h-9 w-full rounded-lg border border-[var(--wp-color-grey)] bg-white px-3 text-sm outline-none focus:border-[var(--wp-color-jade)]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[var(--wp-color-ink)]">
                  Original source URL
                </label>
                <input
                  type="url"
                  value={editingComp.sourceUrl}
                  onChange={(e) =>
                    setEditingComp({
                      ...editingComp,
                      sourceUrl: e.target.value,
                    })
                  }
                  placeholder="https://..."
                  className="mt-1 h-9 w-full rounded-lg border border-[var(--wp-color-grey)] bg-white px-3 text-sm outline-none focus:border-[var(--wp-color-jade)]"
                />
              </div>
            </div>
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingComp(null)}
                className="rounded-lg border border-[var(--wp-color-veil)] bg-white px-3.5 py-1.5 text-xs font-semibold text-[var(--wp-color-slate)]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingComp}
                className="rounded-lg bg-[var(--wp-color-jade)] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[var(--wp-color-jade-deep)] disabled:opacity-60"
              >
                {savingComp ? "Saving…" : "Save competition"}
              </button>
            </div>
          </form>
        ) : null}

        <ul className="mt-3 divide-y divide-[var(--wp-color-veil)] overflow-hidden rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] shadow-[var(--wp-shadow-sm)]">
          {competitions.map((c) => (
            <li
              key={c.id}
              className="flex flex-col gap-2 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <Link
                  href={`/competitions/${c.slug}`}
                  className="font-semibold text-[var(--wp-color-ink)] hover:text-[var(--wp-color-vermilion)] hover:underline"
                >
                  {c.name}
                </Link>
                <p className="text-xs text-[var(--wp-color-slate)]">
                  Status: <strong>{c.status}</strong> ·{" "}
                  {c.sourceLabel || "No source label"}
                  {c.sourceUrl ? " · Source URL attached" : ""}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingComp(c)}
                className="self-start rounded-lg border border-[var(--wp-color-veil)] bg-white px-3 py-1.5 text-xs font-semibold text-[var(--wp-color-ink)] hover:border-[var(--wp-color-jade)]/40 sm:self-auto"
              >
                Edit metadata
              </button>
            </li>
          ))}
        </ul>
      </section>

      {/* Result corrections */}
      <section>
        <h2 className="text-lg font-bold text-[var(--wp-color-ink)]">
          Correct Individual Result Rows
        </h2>
        <p className="mt-0.5 text-xs text-[var(--wp-color-slate)]">
          Pick a competition and event to fix a rank, medal, A/B/C score,
          deduction, or school affiliation.
        </p>

        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-[var(--wp-color-ink)]">
              1. Competition
            </label>
            <div className="mt-1 flex gap-2">
              <select
                value={selectedCompId}
                onChange={(e) => loadEvents(e.target.value)}
                className="h-10 flex-1 rounded-lg border border-[var(--wp-color-grey)] bg-white px-3 text-sm outline-none focus:border-[var(--wp-color-vermilion)]"
              >
                <option value="">Select competition…</option>
                {competitions.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => loadEvents(selectedCompId)}
                disabled={!selectedCompId || loadingEvents}
                className="h-10 rounded-lg border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] px-3 text-xs font-semibold text-[var(--wp-color-ink)]"
              >
                {loadingEvents ? "Loading…" : "Load events"}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[var(--wp-color-ink)]">
              2. Event ({events.length})
            </label>
            <select
              value={selectedEventId}
              disabled={events.length === 0 || loadingEvents}
              onChange={(e) => loadResults(e.target.value)}
              className="mt-1 h-10 w-full rounded-lg border border-[var(--wp-color-grey)] bg-white px-3 text-sm outline-none focus:border-[var(--wp-color-vermilion)] disabled:opacity-60"
            >
              <option value="">
                {events.length === 0
                  ? "Click Load events first…"
                  : "Select an event…"}
              </option>
              {events.map((ev) => (
                <option key={ev.id} value={ev.id}>
                  {ev.division} · {ev.name} ({ev.entry_count})
                </option>
              ))}
            </select>
          </div>
        </div>

        {editingResult ? (
          <form
            onSubmit={saveResult}
            className="mt-4 rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-jade)]/40 bg-[var(--wp-color-card)] p-5 shadow-[var(--wp-shadow-sm)]"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[var(--wp-color-ink)]">
                Editing result for {editingResult.athleteName}
              </h3>
              <button
                type="button"
                onClick={() => setEditingResult(null)}
                className="text-xs font-semibold text-[var(--wp-color-slate)]"
              >
                Close
              </button>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-4">
              <div>
                <label className="block text-xs font-semibold text-[var(--wp-color-ink)]">
                  Rank
                </label>
                <input
                  type="number"
                  min={1}
                  max={999}
                  value={editingResult.rank ?? ""}
                  onChange={(e) =>
                    setEditingResult({
                      ...editingResult,
                      rank: e.target.value ? Number(e.target.value) : null,
                    })
                  }
                  className="mt-1 h-9 w-full rounded-lg border border-[var(--wp-color-grey)] bg-white px-2.5 text-sm outline-none focus:border-[var(--wp-color-jade)]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[var(--wp-color-ink)]">
                  Medal
                </label>
                <select
                  value={editingResult.medal}
                  onChange={(e) =>
                    setEditingResult({
                      ...editingResult,
                      medal: e.target.value,
                    })
                  }
                  className="mt-1 h-9 w-full rounded-lg border border-[var(--wp-color-grey)] bg-white px-2.5 text-sm outline-none focus:border-[var(--wp-color-jade)]"
                >
                  <option value="">None</option>
                  <option value="gold">gold</option>
                  <option value="silver">silver</option>
                  <option value="bronze">bronze</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[var(--wp-color-ink)]">
                  Status
                </label>
                <select
                  value={editingResult.status}
                  onChange={(e) =>
                    setEditingResult({
                      ...editingResult,
                      status: e.target.value,
                    })
                  }
                  className="mt-1 h-9 w-full rounded-lg border border-[var(--wp-color-grey)] bg-white px-2.5 text-sm outline-none focus:border-[var(--wp-color-jade)]"
                >
                  <option value="scored">scored</option>
                  <option value="dns">dns</option>
                  <option value="dnf">dnf</option>
                  <option value="dq">dq</option>
                  <option value="withdrawn">withdrawn</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[var(--wp-color-ink)]">
                  Final score
                </label>
                <input
                  type="text"
                  value={editingResult.finalScore}
                  onChange={(e) =>
                    setEditingResult({
                      ...editingResult,
                      finalScore: e.target.value,
                    })
                  }
                  placeholder="9.150"
                  className="mt-1 h-9 w-full rounded-lg border border-[var(--wp-color-grey)] bg-white px-2.5 text-sm outline-none focus:border-[var(--wp-color-jade)]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[var(--wp-color-ink)]">
                  Score A
                </label>
                <input
                  type="text"
                  value={editingResult.scoreA}
                  onChange={(e) =>
                    setEditingResult({
                      ...editingResult,
                      scoreA: e.target.value,
                    })
                  }
                  className="mt-1 h-9 w-full rounded-lg border border-[var(--wp-color-grey)] bg-white px-2.5 text-sm outline-none focus:border-[var(--wp-color-jade)]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[var(--wp-color-ink)]">
                  Score B
                </label>
                <input
                  type="text"
                  value={editingResult.scoreB}
                  onChange={(e) =>
                    setEditingResult({
                      ...editingResult,
                      scoreB: e.target.value,
                    })
                  }
                  className="mt-1 h-9 w-full rounded-lg border border-[var(--wp-color-grey)] bg-white px-2.5 text-sm outline-none focus:border-[var(--wp-color-jade)]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[var(--wp-color-ink)]">
                  Score C
                </label>
                <input
                  type="text"
                  value={editingResult.scoreC}
                  onChange={(e) =>
                    setEditingResult({
                      ...editingResult,
                      scoreC: e.target.value,
                    })
                  }
                  className="mt-1 h-9 w-full rounded-lg border border-[var(--wp-color-grey)] bg-white px-2.5 text-sm outline-none focus:border-[var(--wp-color-jade)]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[var(--wp-color-ink)]">
                  Deduction
                </label>
                <input
                  type="text"
                  value={editingResult.deduction}
                  onChange={(e) =>
                    setEditingResult({
                      ...editingResult,
                      deduction: e.target.value,
                    })
                  }
                  className="mt-1 h-9 w-full rounded-lg border border-[var(--wp-color-grey)] bg-white px-2.5 text-sm outline-none focus:border-[var(--wp-color-jade)]"
                />
              </div>
              <div className="sm:col-span-4">
                <label className="block text-xs font-semibold text-[var(--wp-color-ink)]">
                  School / Club
                </label>
                <select
                  value={editingResult.schoolClubId}
                  onChange={(e) =>
                    setEditingResult({
                      ...editingResult,
                      schoolClubId: e.target.value,
                    })
                  }
                  className="mt-1 h-9 w-full rounded-lg border border-[var(--wp-color-grey)] bg-white px-2.5 text-sm outline-none focus:border-[var(--wp-color-jade)]"
                >
                  <option value="">Independent / Unassigned</option>
                  {clubs.map((cl) => (
                    <option key={cl.id} value={cl.id}>
                      {cl.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingResult(null)}
                className="rounded-lg border border-[var(--wp-color-veil)] bg-white px-3.5 py-1.5 text-xs font-semibold text-[var(--wp-color-slate)]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingResult}
                className="rounded-lg bg-[var(--wp-color-jade)] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[var(--wp-color-jade-deep)] disabled:opacity-60"
              >
                {savingResult ? "Saving…" : "Save result"}
              </button>
            </div>
          </form>
        ) : null}

        {loadingResults ? (
          <p className="mt-4 text-xs text-[var(--wp-color-slate)]">
            Loading scorecard…
          </p>
        ) : results.length > 0 ? (
          <div className="mt-4 overflow-x-auto rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] shadow-[var(--wp-shadow-sm)]">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[var(--wp-color-veil)] bg-[var(--wp-color-canvas)]/70 text-xs text-[var(--wp-color-slate)]">
                  <th className="px-4 py-2.5 font-medium">Rank</th>
                  <th className="py-2.5 font-medium">Athlete</th>
                  <th className="py-2.5 font-medium">School / Club</th>
                  <th className="py-2.5 text-right font-medium">Final</th>
                  <th className="px-4 py-2.5 text-right font-medium">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--wp-color-veil)] tabular-nums">
                {results.map((r) => (
                  <tr key={r.id} className="hover:bg-[var(--wp-color-canvas)]/50">
                    <td className="px-4 py-2.5 text-xs font-semibold">
                      {r.rank ?? "—"}
                      {r.medal ? ` (${r.medal})` : ""}
                    </td>
                    <td className="py-2.5 font-medium text-[var(--wp-color-ink)]">
                      {r.athleteName}
                    </td>
                    <td className="py-2.5 text-xs text-[var(--wp-color-slate)]">
                      {r.schoolName}
                    </td>
                    <td className="py-2.5 text-right font-display font-bold">
                      {r.finalScore || "—"}
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => setEditingResult(r)}
                        className="rounded-lg border border-[var(--wp-color-veil)] bg-white px-2.5 py-1 text-xs font-semibold text-[var(--wp-color-ink)] hover:border-[var(--wp-color-jade)]/40"
                      >
                        Edit
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
      </section>
    </div>
  );
}
