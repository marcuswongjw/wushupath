"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

interface ExistingClaim {
  id: string;
  relationship: string;
  status: "pending" | "approved" | "rejected";
  created_at: string;
}

export function ClaimProfileCard({
  handle,
  athleteName,
  isAlreadyVerified,
}: {
  handle: string;
  athleteName: string;
  isAlreadyVerified?: boolean;
}) {
  const router = useRouter();
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const [canEdit, setCanEdit] = useState(false);
  const [connectionRole, setConnectionRole] = useState<string | null>(null);
  const [claim, setClaim] = useState<ExistingClaim | null>(null);

  // Claim form state
  const [claimOpen, setClaimOpen] = useState(false);
  const [relationship, setRelationship] = useState<"self" | "parent" | "coach">(
    "parent"
  );
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Edit profile state
  const [editOpen, setEditOpen] = useState(false);
  const [chineseName, setChineseName] = useState("");
  const [cohortYear, setCohortYear] = useState("");
  const [bio, setBio] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);
  const [editSaved, setEditSaved] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/claims?handle=${encodeURIComponent(handle)}`)
      .then((r) => r.json())
      .then((data) => {
        if (cancelled) return;
        setSignedIn(Boolean(data.signedIn));
        setCanEdit(Boolean(data.canEdit));
        setConnectionRole(data.connectionRole ?? null);
        setClaim(data.claim ?? null);
        if (data.editable) {
          setChineseName(data.editable.chineseName ?? "");
          setCohortYear(data.editable.cohortYear ?? "");
          setBio(data.editable.bio ?? "");
        }
      })
      .catch(() => {
        if (!cancelled) setSignedIn(false);
      });
    return () => {
      cancelled = true;
    };
  }, [handle]);

  async function handleClaimSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/claims", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          handle,
          relationship,
          verificationNote: note,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not submit claim");
      setClaim(data.claim);
      setClaimOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not submit claim");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleEditSave(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setEditSaved(false);
    setSavingEdit(true);
    try {
      const res = await fetch(`/api/athletes/${encodeURIComponent(handle)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chineseName,
          cohortYear,
          bio,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not update profile");
      setEditSaved(true);
      setEditOpen(false);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update profile");
    } finally {
      setSavingEdit(false);
    }
  }

  // Case 1: User has edit access (claimed self, approved parent, or superadmin)
  if (canEdit) {
    return (
      <div className="mt-5 rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-veil)] border-l-4 border-l-[var(--wp-color-jade)] bg-[var(--wp-color-card)] px-5 py-4 shadow-[var(--wp-shadow-sm)]">
        <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--wp-color-jade)]">
              Connected ({connectionRole})
            </p>
            <p className="mt-0.5 text-sm font-bold text-[var(--wp-color-ink)]">
              Manage {athleteName}&apos;s profile details
            </p>
            <p className="mt-0.5 text-xs text-[var(--wp-color-slate)]">
              Add or update Chinese name, birth year, and short bio. Official
              competition scores remain locked for record integrity.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setEditOpen((v) => !v);
              setEditSaved(false);
            }}
            className="shrink-0 rounded-lg bg-[var(--wp-color-ink)] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[var(--wp-color-jade)]"
          >
            {editOpen ? "Close editor" : "Edit profile"}
          </button>
        </div>

        {editSaved ? (
          <p className="mt-3 text-xs font-semibold text-[var(--wp-color-jade)]">
            ✓ Profile details updated.
          </p>
        ) : null}

        {editOpen ? (
          <form
            onSubmit={handleEditSave}
            className="mt-4 space-y-3 border-t border-[var(--wp-color-veil)] pt-4"
          >
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="edit-zh"
                  className="block text-xs font-semibold text-[var(--wp-color-ink)]"
                >
                  Chinese name (中文名)
                </label>
                <input
                  id="edit-zh"
                  type="text"
                  value={chineseName}
                  onChange={(e) => setChineseName(e.target.value)}
                  placeholder="e.g. 陈伟明"
                  maxLength={60}
                  className="mt-1 h-10 w-full rounded-lg border border-[var(--wp-color-grey)] bg-white px-3 text-sm outline-none focus:border-[var(--wp-color-jade)]"
                />
              </div>
              <div>
                <label
                  htmlFor="edit-year"
                  className="block text-xs font-semibold text-[var(--wp-color-ink)]"
                >
                  Birth year (for age-group context)
                </label>
                <input
                  id="edit-year"
                  type="number"
                  min={1940}
                  max={2025}
                  value={cohortYear}
                  onChange={(e) => setCohortYear(e.target.value)}
                  placeholder="e.g. 2014"
                  className="mt-1 h-10 w-full rounded-lg border border-[var(--wp-color-grey)] bg-white px-3 text-sm tabular-nums outline-none focus:border-[var(--wp-color-jade)]"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="edit-bio"
                className="block text-xs font-semibold text-[var(--wp-color-ink)]"
              >
                Short bio / training focus (optional)
              </label>
              <textarea
                id="edit-bio"
                rows={2}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="e.g. Specialising in Changquan, Jianshu & Qiangshu."
                maxLength={400}
                className="mt-1 w-full rounded-lg border border-[var(--wp-color-grey)] bg-white p-3 text-sm outline-none focus:border-[var(--wp-color-jade)]"
              />
            </div>

            {error ? (
              <p className="text-xs font-medium text-[var(--wp-color-error)]">
                {error}
              </p>
            ) : null}

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditOpen(false)}
                className="rounded-lg border border-[var(--wp-color-veil)] px-3.5 py-2 text-xs font-semibold text-[var(--wp-color-slate)]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingEdit}
                className="rounded-lg bg-[var(--wp-color-jade)] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[var(--wp-color-jade-deep)] disabled:opacity-60"
              >
                {savingEdit ? "Saving…" : "Save changes"}
              </button>
            </div>
          </form>
        ) : null}
      </div>
    );
  }

  // Case 2: Pending claim already submitted by this user
  if (claim && claim.status === "pending") {
    return (
      <div className="mt-5 flex flex-col items-start justify-between gap-3 rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-veil)] border-l-4 border-l-[var(--wp-color-jade)] bg-[var(--wp-color-card)] px-5 py-4 shadow-[var(--wp-shadow-sm)] sm:flex-row sm:items-center">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--wp-color-jade)]">
            Claim submitted · Pending review
          </p>
          <p className="mt-0.5 text-sm font-bold text-[var(--wp-color-ink)]">
            Your claim for {athleteName} ({claim.relationship}) is under review
          </p>
          <p className="mt-0.5 text-xs text-[var(--wp-color-slate)]">
            We verify athlete and family connections before enabling profile
            editing and private logbooks.
          </p>
        </div>
        <Link
          href="/account"
          className="shrink-0 rounded-lg border border-[var(--wp-color-veil)] bg-[var(--wp-color-canvas)] px-3.5 py-2 text-xs font-semibold text-[var(--wp-color-ink)] hover:bg-white"
        >
          View my claims →
        </Link>
      </div>
    );
  }

  // Case 3: Not yet connected (allowed even if another parent/self already claimed this profile!)
  return (
    <div className="mt-5 rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-veil)] border-l-4 border-l-[var(--wp-color-vermilion)] bg-[var(--wp-color-card)] px-5 py-4 shadow-[var(--wp-shadow-sm)]">
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--wp-color-vermilion)]">
            Athlete &amp; Family Workspace
          </p>
          <p className="mt-0.5 text-sm font-bold text-[var(--wp-color-ink)]">
            {isAlreadyVerified
              ? `Connect to ${athleteName}'s profile (parent, self, or coach)`
              : "Is this your profile or your child's?"}
          </p>
          <p className="mt-0.5 text-xs leading-relaxed text-[var(--wp-color-slate)]">
            {isAlreadyVerified
              ? "Both athletes and parents can link to the same profile to edit details and access family or coach tools."
              : "Claim this record to edit profile details, track routine & Nandu milestones privately, and share notes with coaches."}
          </p>
        </div>

        {signedIn === false ? (
          <Link
            href={`/login?next=${encodeURIComponent(`/athletes/${handle}`)}`}
            className="shrink-0 rounded-lg bg-[var(--wp-color-ink)] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[var(--wp-color-vermilion)]"
          >
            Sign in to claim →
          </Link>
        ) : (
          <button
            type="button"
            onClick={() => setClaimOpen((v) => !v)}
            disabled={signedIn === null}
            className="shrink-0 rounded-lg bg-[var(--wp-color-ink)] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[var(--wp-color-vermilion)] disabled:opacity-50"
          >
            {claimOpen
              ? "Cancel"
              : isAlreadyVerified
                ? "Request connection →"
                : "Claim profile →"}
          </button>
        )}
      </div>

      {claimOpen && signedIn ? (
        <form
          onSubmit={handleClaimSubmit}
          className="mt-4 space-y-3 border-t border-[var(--wp-color-veil)] pt-4"
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="claim-rel"
                className="block text-xs font-semibold text-[var(--wp-color-ink)]"
              >
                Your relationship to {athleteName}
              </label>
              <select
                id="claim-rel"
                value={relationship}
                onChange={(e) =>
                  setRelationship(
                    e.target.value as "self" | "parent" | "coach"
                  )
                }
                className="mt-1 h-10 w-full rounded-lg border border-[var(--wp-color-grey)] bg-white px-3 text-sm outline-none focus:border-[var(--wp-color-vermilion)]"
              >
                <option value="parent">Parent or Guardian</option>
                <option value="self">Self (I am this athlete)</option>
                <option value="coach">Coach / CCA Teacher</option>
              </select>
            </div>
            <div>
              <label
                htmlFor="claim-note"
                className="block text-xs font-semibold text-[var(--wp-color-ink)]"
              >
                Verification note (optional)
              </label>
              <input
                id="claim-note"
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="e.g. Birth year, school/club, or coach name"
                maxLength={300}
                className="mt-1 h-10 w-full rounded-lg border border-[var(--wp-color-grey)] bg-white px-3 text-sm outline-none focus:border-[var(--wp-color-vermilion)]"
              />
            </div>
          </div>

          {error ? (
            <p className="text-xs font-medium text-[var(--wp-color-error)]">
              {error}
            </p>
          ) : null}

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setClaimOpen(false)}
              className="rounded-lg border border-[var(--wp-color-veil)] px-3.5 py-2 text-xs font-semibold text-[var(--wp-color-slate)] hover:bg-[var(--wp-color-canvas)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-[var(--wp-color-vermilion)] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[var(--wp-color-vermilion-deep)] disabled:opacity-60"
            >
              {submitting ? "Submitting…" : "Submit claim request"}
            </button>
          </div>
        </form>
      ) : null}
    </div>
  );
}
