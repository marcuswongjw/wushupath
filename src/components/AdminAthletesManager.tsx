"use client";

import { useState } from "react";
import Link from "next/link";
import type { ClubOption } from "./AdminLinksManager";

interface AdminAthleteRow {
  id: string;
  handle: string;
  fullName: string;
  chineseName: string;
  cohortYear: number | null;
  bio: string;
  isNationalSquad: boolean;
  currentSchoolClubId: string;
  schoolName: string;
  claimed: boolean;
  resultCount: number;
}

export function AdminAthletesManager({ clubs }: { clubs: ClubOption[] }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<AdminAthleteRow[]>([]);
  const [searching, setSearching] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);

  // Edit state
  const [editing, setEditing] = useState<AdminAthleteRow | null>(null);
  const [saving, setSaving] = useState(false);

  // Merge state
  const [mergeSource, setMergeSource] = useState<AdminAthleteRow | null>(null);
  const [mergeTarget, setMergeTarget] = useState<AdminAthleteRow | null>(null);
  const [merging, setMerging] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function runSearch(e?: React.FormEvent) {
    e?.preventDefault();
    setError(null);
    setSearching(true);
    try {
      const res = await fetch(
        `/api/admin/athletes?q=${encodeURIComponent(query.trim())}`
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Search failed");
      setResults(data.athletes ?? []);
      setHasSearched(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Search failed");
    } finally {
      setSearching(false);
    }
  }

  async function handleSaveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    setError(null);
    setNotice(null);
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/athletes/${editing.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: editing.fullName,
          chineseName: editing.chineseName,
          cohortYear: editing.cohortYear ?? "",
          currentSchoolClubId: editing.currentSchoolClubId || null,
          isNationalSquad: editing.isNationalSquad,
          bio: editing.bio,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not update athlete");
      setNotice(`Saved changes to ${editing.fullName}.`);
      setEditing(null);
      await runSearch();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update athlete");
    } finally {
      setSaving(false);
    }
  }

  async function handleMerge() {
    if (!mergeSource || !mergeTarget) return;
    if (mergeSource.id === mergeTarget.id) {
      setError("Source and target athlete must be different.");
      return;
    }
    if (
      !window.confirm(
        `Merge "${mergeSource.fullName}" (${mergeSource.resultCount} results) INTO "${mergeTarget.fullName}" (${mergeTarget.resultCount} results)?\n\nAll results, claims, links, and logbooks will move to "${mergeTarget.fullName}", and "${mergeSource.fullName}" will be permanently deleted.`
      )
    ) {
      return;
    }

    setError(null);
    setNotice(null);
    setMerging(true);
    try {
      const res = await fetch("/api/admin/athletes/merge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sourceId: mergeSource.id,
          targetId: mergeTarget.id,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Merge failed");
      setNotice(
        `Merged into ${mergeTarget.fullName} (${data.resultsMoved} results, ${data.familyMoved} parent links, ${data.coachMoved} coach links moved).`
      );
      setMergeSource(null);
      setMergeTarget(null);
      await runSearch();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Merge failed");
    } finally {
      setMerging(false);
    }
  }

  return (
    <div className="mt-6 space-y-6">
      <form onSubmit={runSearch} className="flex max-w-xl gap-2">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search athlete by English name, 中文名, or handle…"
          aria-label="Search athletes to edit or merge"
          className="h-10 flex-1 rounded-lg border border-[var(--wp-color-grey)] bg-white px-3.5 text-sm outline-none focus:border-[var(--wp-color-vermilion)]"
        />
        <button
          type="submit"
          disabled={searching}
          className="h-10 rounded-lg bg-[var(--wp-color-vermilion)] px-4 text-xs font-semibold text-white hover:bg-[var(--wp-color-vermilion-deep)] disabled:opacity-60"
        >
          {searching ? "Searching…" : "Search"}
        </button>
      </form>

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

      {/* Merge Staging Bar */}
      {mergeSource || mergeTarget ? (
        <div className="rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-vermilion)]/30 bg-[var(--wp-color-card)] p-5 shadow-[var(--wp-shadow-sm)]">
          <h3 className="text-sm font-bold text-[var(--wp-color-ink)]">
            Merge Duplicate Athletes
          </h3>
          <p className="mt-0.5 text-xs text-[var(--wp-color-slate)]">
            All results, claims, family links, coach links, and logbooks move
            from the duplicate into the canonical profile.
          </p>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <div className="rounded-lg bg-[var(--wp-color-canvas)] p-3 text-xs">
              <p className="font-semibold text-[var(--wp-color-error)]">
                1. Duplicate (will be deleted)
              </p>
              {mergeSource ? (
                <div className="mt-1 flex items-center justify-between">
                  <span className="font-bold text-[var(--wp-color-ink)]">
                    {mergeSource.fullName} ({mergeSource.resultCount} results)
                  </span>
                  <button
                    type="button"
                    onClick={() => setMergeSource(null)}
                    className="text-[var(--wp-color-slate)] underline"
                  >
                    Clear
                  </button>
                </div>
              ) : (
                <p className="mt-1 text-[var(--wp-color-slate)]">
                  Click “Set as duplicate” on a search result below.
                </p>
              )}
            </div>

            <div className="rounded-lg bg-[var(--wp-color-canvas)] p-3 text-xs">
              <p className="font-semibold text-[var(--wp-color-jade)]">
                2. Canonical profile (will be kept)
              </p>
              {mergeTarget ? (
                <div className="mt-1 flex items-center justify-between">
                  <span className="font-bold text-[var(--wp-color-ink)]">
                    {mergeTarget.fullName} ({mergeTarget.resultCount} results)
                  </span>
                  <button
                    type="button"
                    onClick={() => setMergeTarget(null)}
                    className="text-[var(--wp-color-slate)] underline"
                  >
                    Clear
                  </button>
                </div>
              ) : (
                <p className="mt-1 text-[var(--wp-color-slate)]">
                  Click “Set as keep” on a search result below.
                </p>
              )}
            </div>
          </div>

          <div className="mt-3 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                setMergeSource(null);
                setMergeTarget(null);
              }}
              className="rounded-lg border border-[var(--wp-color-veil)] bg-white px-3 py-1.5 text-xs font-semibold text-[var(--wp-color-slate)]"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={!mergeSource || !mergeTarget || merging}
              onClick={handleMerge}
              className="rounded-lg bg-[var(--wp-color-vermilion)] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[var(--wp-color-vermilion-deep)] disabled:opacity-50"
            >
              {merging ? "Merging…" : "Merge duplicate → canonical"}
            </button>
          </div>
        </div>
      ) : null}

      {/* Inline Admin Athlete Editor */}
      {editing ? (
        <form
          onSubmit={handleSaveEdit}
          className="rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-jade)]/40 bg-[var(--wp-color-card)] p-5 shadow-[var(--wp-shadow-sm)]"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[var(--wp-color-ink)]">
              Editing: {editing.fullName} ({editing.handle})
            </h3>
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="text-xs font-semibold text-[var(--wp-color-slate)] hover:text-[var(--wp-color-ink)]"
            >
              Close
            </button>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className="block text-xs font-semibold text-[var(--wp-color-ink)]">
                Full name
              </label>
              <input
                type="text"
                required
                value={editing.fullName}
                onChange={(e) =>
                  setEditing({ ...editing, fullName: e.target.value })
                }
                className="mt-1 h-9 w-full rounded-lg border border-[var(--wp-color-grey)] bg-white px-3 text-sm outline-none focus:border-[var(--wp-color-jade)]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--wp-color-ink)]">
                Chinese name (中文名)
              </label>
              <input
                type="text"
                value={editing.chineseName}
                onChange={(e) =>
                  setEditing({ ...editing, chineseName: e.target.value })
                }
                className="mt-1 h-9 w-full rounded-lg border border-[var(--wp-color-grey)] bg-white px-3 text-sm outline-none focus:border-[var(--wp-color-jade)]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--wp-color-ink)]">
                Birth year
              </label>
              <input
                type="number"
                min={1940}
                max={2025}
                value={editing.cohortYear ?? ""}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    cohortYear: e.target.value ? Number(e.target.value) : null,
                  })
                }
                className="mt-1 h-9 w-full rounded-lg border border-[var(--wp-color-grey)] bg-white px-3 text-sm outline-none focus:border-[var(--wp-color-jade)]"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[var(--wp-color-ink)]">
                Current school / club
              </label>
              <select
                value={editing.currentSchoolClubId}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    currentSchoolClubId: e.target.value,
                  })
                }
                className="mt-1 h-9 w-full rounded-lg border border-[var(--wp-color-grey)] bg-white px-3 text-sm outline-none focus:border-[var(--wp-color-jade)]"
              >
                <option value="">Independent / Unassigned</option>
                {clubs.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-end pb-1.5">
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-[var(--wp-color-ink)]">
                <input
                  type="checkbox"
                  checked={editing.isNationalSquad}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      isNationalSquad: e.target.checked,
                    })
                  }
                  className="h-4 w-4 accent-[var(--wp-color-vermilion)]"
                />
                National squad badge
              </label>
            </div>
          </div>

          <div className="mt-3">
            <label className="block text-xs font-semibold text-[var(--wp-color-ink)]">
              Bio
            </label>
            <textarea
              rows={2}
              value={editing.bio}
              onChange={(e) => setEditing({ ...editing, bio: e.target.value })}
              className="mt-1 w-full rounded-lg border border-[var(--wp-color-grey)] bg-white p-2.5 text-sm outline-none focus:border-[var(--wp-color-jade)]"
            />
          </div>

          <div className="mt-4 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="rounded-lg border border-[var(--wp-color-veil)] bg-white px-3.5 py-2 text-xs font-semibold text-[var(--wp-color-slate)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-[var(--wp-color-jade)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--wp-color-jade-deep)] disabled:opacity-60"
            >
              {saving ? "Saving…" : "Save athlete"}
            </button>
          </div>
        </form>
      ) : null}

      {/* Search results */}
      {!hasSearched ? (
        <p className="rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] p-5 text-sm text-[var(--wp-color-slate)]">
          Search for an athlete above to edit their details or merge duplicate
          profiles (e.g. different spellings across NSG and Pesta Sukan).
        </p>
      ) : results.length === 0 ? (
        <p className="rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] p-5 text-sm text-[var(--wp-color-slate)]">
          No athletes matched “{query}”.
        </p>
      ) : (
        <ul className="divide-y divide-[var(--wp-color-veil)] overflow-hidden rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] shadow-[var(--wp-shadow-sm)]">
          {results.map((a) => (
            <li
              key={a.id}
              className="flex flex-col gap-3 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href={`/athletes/${a.handle}`}
                    className="font-semibold text-[var(--wp-color-ink)] hover:text-[var(--wp-color-vermilion)] hover:underline"
                  >
                    {a.fullName}
                  </Link>
                  {a.chineseName ? (
                    <span className="text-xs text-[var(--wp-color-slate)]">
                      {a.chineseName}
                    </span>
                  ) : null}
                  {a.cohortYear ? (
                    <span className="rounded bg-[var(--wp-color-canvas)] px-1.5 py-0.5 text-[11px] tabular-nums text-[var(--wp-color-slate)]">
                      b. {a.cohortYear}
                    </span>
                  ) : null}
                  {a.isNationalSquad ? (
                    <span className="rounded-full bg-[var(--wp-color-vermilion-mist)] px-2 py-0.5 text-[10px] font-semibold text-[var(--wp-color-vermilion-deep)]">
                      National
                    </span>
                  ) : null}
                </div>
                <p className="mt-0.5 text-xs text-[var(--wp-color-slate)]">
                  {a.schoolName} ·{" "}
                  <span className="tabular-nums">{a.resultCount} results</span>{" "}
                  · <code className="text-[11px]">{a.handle}</code>
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setEditing(a)}
                  className="rounded-lg border border-[var(--wp-color-veil)] bg-white px-3 py-1.5 text-xs font-semibold text-[var(--wp-color-ink)] hover:border-[var(--wp-color-jade)]/40"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => setMergeSource(a)}
                  className="rounded-lg border border-[var(--wp-color-veil)] bg-white px-2.5 py-1.5 text-xs font-semibold text-[var(--wp-color-error)] hover:border-[var(--wp-color-error)]/40"
                >
                  Set as duplicate
                </button>
                <button
                  type="button"
                  onClick={() => setMergeTarget(a)}
                  className="rounded-lg border border-[var(--wp-color-veil)] bg-white px-2.5 py-1.5 text-xs font-semibold text-[var(--wp-color-jade)] hover:border-[var(--wp-color-jade)]/40"
                >
                  Set as keep
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
