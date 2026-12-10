"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

interface ExistingClaim {
  id: string;
  relationship: string;
  status: "pending" | "approved" | "rejected";
  created_at: string;
}

export function ClaimProfileCard({
  handle,
  athleteName,
}: {
  handle: string;
  athleteName: string;
}) {
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const [claim, setClaim] = useState<ExistingClaim | null>(null);
  const [open, setOpen] = useState(false);
  const [relationship, setRelationship] = useState<"self" | "parent" | "coach">(
    "parent"
  );
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/claims?handle=${encodeURIComponent(handle)}`)
      .then((r) => r.json())
      .then((data) => {
        if (cancelled) return;
        setSignedIn(Boolean(data.signedIn));
        setClaim(data.claim ?? null);
      })
      .catch(() => {
        if (!cancelled) setSignedIn(false);
      });
    return () => {
      cancelled = true;
    };
  }, [handle]);

  async function handleSubmit(e: React.FormEvent) {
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
      if (!res.ok) {
        throw new Error(data.error || "Could not submit claim");
      }
      setClaim(data.claim);
      setOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not submit claim");
    } finally {
      setSubmitting(false);
    }
  }

  // Already submitted a claim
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
            We verify athlete and family connections before enabling private
            logbooks. You can check status anytime on your account page.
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

  return (
    <div className="mt-5 rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-veil)] border-l-4 border-l-[var(--wp-color-vermilion)] bg-[var(--wp-color-card)] px-5 py-4 shadow-[var(--wp-shadow-sm)]">
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--wp-color-vermilion)]">
            Athlete &amp; Family Workspace
          </p>
          <p className="mt-0.5 text-sm font-bold text-[var(--wp-color-ink)]">
            Is this your profile or your child&apos;s?
          </p>
          <p className="mt-0.5 text-xs leading-relaxed text-[var(--wp-color-slate)]">
            Claim this record to verify your details, track routine &amp; Nandu
            milestones privately, and share notes with coaches.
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
            onClick={() => setOpen((v) => !v)}
            disabled={signedIn === null}
            className="shrink-0 rounded-lg bg-[var(--wp-color-ink)] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[var(--wp-color-vermilion)] disabled:opacity-50"
          >
            {open ? "Cancel" : "Claim profile →"}
          </button>
        )}
      </div>

      {open && signedIn ? (
        <form
          onSubmit={handleSubmit}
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
              onClick={() => setOpen(false)}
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
