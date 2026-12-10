"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export interface AdminClaimItem {
  id: string;
  relationship: string;
  verificationNote: string | null;
  status: "pending" | "approved" | "rejected";
  createdAt: string;
  reviewedAt: string | null;
  athleteHandle: string;
  athleteName: string;
  requesterName: string;
  requesterEmail: string;
}

export function AdminClaimsQueue({
  claims,
  mode = "pending",
}: {
  claims: AdminClaimItem[];
  mode?: "pending" | "reviewed";
}) {
  const router = useRouter();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleAction(id: string, action: "approve" | "reject") {
    if (
      mode === "reviewed" &&
      action === "reject" &&
      !window.confirm(
        "Revoke this approved claim? This will also remove the linked ownership, parent connection, or coach squad access."
      )
    ) {
      return;
    }

    setError(null);
    setBusyId(id);
    try {
      const res = await fetch(`/api/admin/claims/${id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Action failed");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Action failed");
    } finally {
      setBusyId(null);
    }
  }

  if (claims.length === 0) {
    return (
      <div className="mt-3 rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] p-6 text-sm text-[var(--wp-color-slate)]">
        {mode === "pending"
          ? "No pending profile claims right now."
          : "No reviewed claims yet."}
      </div>
    );
  }

  return (
    <div className="mt-3 space-y-3">
      {error ? (
        <div
          role="alert"
          className="rounded-lg border border-[var(--wp-color-error)]/30 bg-[var(--wp-color-vermilion-mist)]/60 p-3 text-xs font-medium text-[var(--wp-color-error)]"
        >
          {error}
        </div>
      ) : null}

      <ul className="divide-y divide-[var(--wp-color-veil)] overflow-hidden rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] shadow-[var(--wp-shadow-sm)]">
        {claims.map((c) => {
          const isBusy = busyId === c.id;
          return (
            <li
              key={c.id}
              className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href={`/athletes/${c.athleteHandle}`}
                    className="font-semibold text-[var(--wp-color-ink)] hover:text-[var(--wp-color-vermilion)] hover:underline"
                  >
                    {c.athleteName}
                  </Link>
                  <span className="rounded-md bg-[var(--wp-color-canvas)] px-2 py-0.5 text-xs font-semibold capitalize text-[var(--wp-color-ink)]">
                    {c.relationship}
                  </span>
                  {mode === "reviewed" ? (
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ${
                        c.status === "approved"
                          ? "bg-[var(--wp-color-jade-mist)] text-[var(--wp-color-jade-deep)]"
                          : "bg-[var(--wp-color-vermilion-mist)] text-[var(--wp-color-vermilion-deep)]"
                      }`}
                    >
                      {c.status}
                    </span>
                  ) : null}
                </div>
                <p className="mt-1 text-xs text-[var(--wp-color-slate)]">
                  Requested by <strong>{c.requesterName}</strong> (
                  {c.requesterEmail}) ·{" "}
                  {new Date(c.createdAt).toLocaleString("en-SG", {
                    day: "2-digit",
                    month: "short",
                    year: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </p>
                {c.verificationNote ? (
                  <p className="mt-1.5 rounded-md bg-[var(--wp-color-canvas)] px-3 py-1.5 text-xs text-[var(--wp-color-ink)]">
                    Note: “{c.verificationNote}”
                  </p>
                ) : null}
              </div>

              <div className="flex shrink-0 items-center gap-2">
                {mode === "pending" ? (
                  <>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleAction(c.id, "reject")}
                      className="rounded-lg border border-[var(--wp-color-veil)] bg-white px-3.5 py-2 text-xs font-semibold text-[var(--wp-color-slate)] transition-colors hover:border-[var(--wp-color-error)]/40 hover:text-[var(--wp-color-error)] disabled:opacity-50"
                    >
                      Reject
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleAction(c.id, "approve")}
                      className="rounded-lg bg-[var(--wp-color-jade)] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[var(--wp-color-jade-deep)] disabled:opacity-50"
                    >
                      {isBusy ? "Saving…" : "Approve & unlock"}
                    </button>
                  </>
                ) : c.status === "approved" ? (
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleAction(c.id, "reject")}
                    className="rounded-lg border border-[var(--wp-color-veil)] bg-white px-3 py-1.5 text-xs font-semibold text-[var(--wp-color-error)] transition-colors hover:border-[var(--wp-color-error)]/40 disabled:opacity-50"
                  >
                    {isBusy ? "Revoking…" : "Revoke link"}
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleAction(c.id, "approve")}
                    className="rounded-lg border border-[var(--wp-color-veil)] bg-white px-3 py-1.5 text-xs font-semibold text-[var(--wp-color-jade)] transition-colors hover:border-[var(--wp-color-jade)]/40 disabled:opacity-50"
                  >
                    {isBusy ? "Approving…" : "Approve"}
                  </button>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
