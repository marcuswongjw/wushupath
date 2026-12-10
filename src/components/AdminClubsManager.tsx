"use client";

import { useState } from "react";
import Link from "next/link";

interface AdminClubRow {
  id: string;
  slug: string;
  name: string;
  shortName: string;
  chineseName: string;
  orgType: string;
  region: string;
  websiteUrl: string;
  resultCount: number;
}

const ORG_TYPE_OPTIONS = [
  ["moe_primary", "MOE Primary"],
  ["moe_secondary", "MOE Secondary"],
  ["moe_jc_ci", "MOE JC / CI"],
  ["tertiary", "Tertiary"],
  ["private_academy", "Wushu Academy"],
  ["community_club", "Community Club"],
  ["national_team", "National Squad"],
];

export function AdminClubsManager() {
  const [query, setQuery] = useState("");
  const [clubs, setClubs] = useState<AdminClubRow[]>([]);
  const [searching, setSearching] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);

  const [editing, setEditing] = useState<AdminClubRow | null>(null);
  const [saving, setSaving] = useState(false);

  const [mergeSource, setMergeSource] = useState<AdminClubRow | null>(null);
  const [mergeTarget, setMergeTarget] = useState<AdminClubRow | null>(null);
  const [merging, setMerging] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function runSearch(e?: React.FormEvent) {
    e?.preventDefault();
    setError(null);
    setSearching(true);
    try {
      const res = await fetch(
        `/api/admin/clubs?q=${encodeURIComponent(query.trim())}`
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Search failed");
      setClubs(data.clubs ?? []);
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
      const res = await fetch(`/api/admin/clubs/${editing.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: editing.name,
          shortName: editing.shortName,
          chineseName: editing.chineseName,
          orgType: editing.orgType,
          region: editing.region,
          websiteUrl: editing.websiteUrl,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not update club");
      setNotice(`Saved changes to ${editing.name}.`);
      setEditing(null);
      await runSearch();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update club");
    } finally {
      setSaving(false);
    }
  }

  async function handleMerge() {
    if (!mergeSource || !mergeTarget) return;
    if (mergeSource.id === mergeTarget.id) {
      setError("Source and target club must be different.");
      return;
    }
    if (
      !window.confirm(
        `Merge "${mergeSource.name}" (${mergeSource.resultCount} results) INTO "${mergeTarget.name}" (${mergeTarget.resultCount} results)?\n\nAll athletes, results, and coach links will move to "${mergeTarget.name}", and "${mergeSource.name}" will be deleted.`
      )
    ) {
      return;
    }
    setError(null);
    setNotice(null);
    setMerging(true);
    try {
      const res = await fetch("/api/admin/clubs/merge", {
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
        `Merged into ${mergeTarget.name} (${data.athletesMoved} athletes, ${data.resultsMoved} results moved).`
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
          placeholder="Search school or club by name, short name, or 中文名…"
          aria-label="Search schools and clubs"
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

      {mergeSource || mergeTarget ? (
        <div className="rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-vermilion)]/30 bg-[var(--wp-color-card)] p-5 shadow-[var(--wp-shadow-sm)]">
          <h3 className="text-sm font-bold text-[var(--wp-color-ink)]">
            Merge Duplicate Schools / Clubs
          </h3>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <div className="rounded-lg bg-[var(--wp-color-canvas)] p-3 text-xs">
              <p className="font-semibold text-[var(--wp-color-error)]">
                1. Duplicate (will be deleted)
              </p>
              {mergeSource ? (
                <div className="mt-1 flex items-center justify-between">
                  <span className="font-bold text-[var(--wp-color-ink)]">
                    {mergeSource.name} ({mergeSource.resultCount} results)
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
                  Click “Set as duplicate” below.
                </p>
              )}
            </div>
            <div className="rounded-lg bg-[var(--wp-color-canvas)] p-3 text-xs">
              <p className="font-semibold text-[var(--wp-color-jade)]">
                2. Canonical club (will be kept)
              </p>
              {mergeTarget ? (
                <div className="mt-1 flex items-center justify-between">
                  <span className="font-bold text-[var(--wp-color-ink)]">
                    {mergeTarget.name} ({mergeTarget.resultCount} results)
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
                  Click “Set as keep” below.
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

      {editing ? (
        <form
          onSubmit={handleSaveEdit}
          className="rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-jade)]/40 bg-[var(--wp-color-card)] p-5 shadow-[var(--wp-shadow-sm)]"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[var(--wp-color-ink)]">
              Editing: {editing.name}
            </h3>
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="text-xs font-semibold text-[var(--wp-color-slate)]"
            >
              Close
            </button>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[var(--wp-color-ink)]">
                Name
              </label>
              <input
                type="text"
                required
                value={editing.name}
                onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                className="mt-1 h-9 w-full rounded-lg border border-[var(--wp-color-grey)] bg-white px-3 text-sm outline-none focus:border-[var(--wp-color-jade)]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--wp-color-ink)]">
                Short name
              </label>
              <input
                type="text"
                value={editing.shortName}
                onChange={(e) =>
                  setEditing({ ...editing, shortName: e.target.value })
                }
                placeholder="e.g. NYGH"
                className="mt-1 h-9 w-full rounded-lg border border-[var(--wp-color-grey)] bg-white px-3 text-sm outline-none focus:border-[var(--wp-color-jade)]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--wp-color-ink)]">
                Chinese name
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
                Type
              </label>
              <select
                value={editing.orgType}
                onChange={(e) =>
                  setEditing({ ...editing, orgType: e.target.value })
                }
                className="mt-1 h-9 w-full rounded-lg border border-[var(--wp-color-grey)] bg-white px-3 text-sm outline-none focus:border-[var(--wp-color-jade)]"
              >
                {ORG_TYPE_OPTIONS.map(([val, label]) => (
                  <option key={val} value={val}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--wp-color-ink)]">
                Region
              </label>
              <input
                type="text"
                value={editing.region}
                onChange={(e) =>
                  setEditing({ ...editing, region: e.target.value })
                }
                placeholder="North / South / East / West / Central"
                className="mt-1 h-9 w-full rounded-lg border border-[var(--wp-color-grey)] bg-white px-3 text-sm outline-none focus:border-[var(--wp-color-jade)]"
              />
            </div>
            <div className="sm:col-span-3">
              <label className="block text-xs font-semibold text-[var(--wp-color-ink)]">
                Website URL
              </label>
              <input
                type="url"
                value={editing.websiteUrl}
                onChange={(e) =>
                  setEditing({ ...editing, websiteUrl: e.target.value })
                }
                placeholder="https://..."
                className="mt-1 h-9 w-full rounded-lg border border-[var(--wp-color-grey)] bg-white px-3 text-sm outline-none focus:border-[var(--wp-color-jade)]"
              />
            </div>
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
              {saving ? "Saving…" : "Save club"}
            </button>
          </div>
        </form>
      ) : null}

      {!hasSearched ? (
        <p className="rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] p-5 text-sm text-[var(--wp-color-slate)]">
          Search for a school or wushu club above to edit its metadata or merge
          duplicate entries.
        </p>
      ) : clubs.length === 0 ? (
        <p className="rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] p-5 text-sm text-[var(--wp-color-slate)]">
          No clubs matched “{query}”.
        </p>
      ) : (
        <ul className="divide-y divide-[var(--wp-color-veil)] overflow-hidden rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] shadow-[var(--wp-shadow-sm)]">
          {clubs.map((c) => (
            <li
              key={c.id}
              className="flex flex-col gap-3 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <Link
                  href={`/clubs/${c.slug}`}
                  className="font-semibold text-[var(--wp-color-ink)] hover:text-[var(--wp-color-vermilion)] hover:underline"
                >
                  {c.name}
                </Link>
                {c.shortName ? (
                  <span className="ml-2 rounded bg-[var(--wp-color-canvas)] px-1.5 py-0.5 text-[11px] font-medium text-[var(--wp-color-slate)]">
                    {c.shortName}
                  </span>
                ) : null}
                <p className="mt-0.5 text-xs text-[var(--wp-color-slate)]">
                  {c.orgType} ·{" "}
                  <span className="tabular-nums">{c.resultCount} results</span>{" "}
                  · <code className="text-[11px]">{c.slug}</code>
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setEditing(c)}
                  className="rounded-lg border border-[var(--wp-color-veil)] bg-white px-3 py-1.5 text-xs font-semibold text-[var(--wp-color-ink)] hover:border-[var(--wp-color-jade)]/40"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => setMergeSource(c)}
                  className="rounded-lg border border-[var(--wp-color-veil)] bg-white px-2.5 py-1.5 text-xs font-semibold text-[var(--wp-color-error)] hover:border-[var(--wp-color-error)]/40"
                >
                  Set as duplicate
                </button>
                <button
                  type="button"
                  onClick={() => setMergeTarget(c)}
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
