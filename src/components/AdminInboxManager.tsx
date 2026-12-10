"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export interface AdminCorrectionItem {
  id: string;
  category: string;
  targetUrl: string | null;
  requesterName: string | null;
  requesterEmail: string | null;
  details: string;
  status: "open" | "resolved" | "dismissed";
  adminNote: string | null;
  createdAt: string;
}

export function AdminInboxManager({
  items,
}: {
  items: AdminCorrectionItem[];
}) {
  const router = useRouter();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);

  async function updateStatus(
    id: string,
    status: "open" | "resolved" | "dismissed"
  ) {
    setError(null);
    setBusyId(id);
    try {
      const res = await fetch(`/api/admin/corrections/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status,
          adminNote: notes[id] ?? undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Update failed");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Update failed");
    } finally {
      setBusyId(null);
    }
  }

  async function removeItem(id: string) {
    if (!window.confirm("Delete this correction request permanently?")) return;
    setError(null);
    setBusyId(id);
    try {
      const res = await fetch(`/api/admin/corrections/${id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Delete failed");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Delete failed");
    } finally {
      setBusyId(null);
    }
  }

  const openItems = items.filter((i) => i.status === "open");
  const closedItems = items.filter((i) => i.status !== "open");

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

      <section>
        <h2 className="text-lg font-bold text-[var(--wp-color-ink)]">
          Open requests ({openItems.length})
        </h2>
        {openItems.length === 0 ? (
          <p className="mt-3 rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] p-5 text-sm text-[var(--wp-color-slate)]">
            No open correction or removal requests.
          </p>
        ) : (
          <ul className="mt-3 space-y-3">
            {openItems.map((item) => {
              const busy = busyId === item.id;
              return (
                <li
                  key={item.id}
                  className="rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] p-5 shadow-[var(--wp-shadow-sm)]"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="rounded-md bg-[var(--wp-color-vermilion-mist)] px-2 py-0.5 text-xs font-semibold text-[var(--wp-color-vermilion-deep)]">
                      {item.category.replaceAll("_", " ")}
                    </span>
                    <span className="text-xs text-[var(--wp-color-slate)]">
                      {new Date(item.createdAt).toLocaleString("en-SG", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  </div>

                  <p className="mt-2 whitespace-pre-line text-sm text-[var(--wp-color-ink)]">
                    {item.details}
                  </p>

                  {item.targetUrl ? (
                    <p className="mt-2 text-xs">
                      Target:{" "}
                      <a
                        href={item.targetUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="font-semibold text-[var(--wp-color-jade)] underline"
                      >
                        {item.targetUrl}
                      </a>
                    </p>
                  ) : null}

                  {(item.requesterName || item.requesterEmail) ? (
                    <p className="mt-1 text-xs text-[var(--wp-color-slate)]">
                      From: {item.requesterName || "Anonymous"}
                      {item.requesterEmail ? ` (${item.requesterEmail})` : ""}
                    </p>
                  ) : null}

                  <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-[var(--wp-color-veil)] pt-3">
                    <input
                      type="text"
                      value={notes[item.id] ?? item.adminNote ?? ""}
                      onChange={(e) =>
                        setNotes({ ...notes, [item.id]: e.target.value })
                      }
                      placeholder="Optional resolution note…"
                      className="h-9 min-w-[200px] flex-1 rounded-lg border border-[var(--wp-color-grey)] bg-white px-3 text-xs outline-none focus:border-[var(--wp-color-jade)]"
                    />
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => updateStatus(item.id, "dismissed")}
                      className="rounded-lg border border-[var(--wp-color-veil)] bg-white px-3 py-1.5 text-xs font-semibold text-[var(--wp-color-slate)] hover:text-[var(--wp-color-error)] disabled:opacity-50"
                    >
                      Dismiss
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => updateStatus(item.id, "resolved")}
                      className="rounded-lg bg-[var(--wp-color-jade)] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[var(--wp-color-jade-deep)] disabled:opacity-50"
                    >
                      {busy ? "Saving…" : "Mark resolved"}
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {closedItems.length > 0 ? (
        <section>
          <h2 className="text-lg font-bold text-[var(--wp-color-ink)]">
            Resolved &amp; dismissed ({closedItems.length})
          </h2>
          <ul className="mt-3 divide-y divide-[var(--wp-color-veil)] overflow-hidden rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] shadow-[var(--wp-shadow-sm)]">
            {closedItems.map((item) => {
              const busy = busyId === item.id;
              return (
                <li
                  key={item.id}
                  className="flex flex-col gap-2 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold capitalize text-[var(--wp-color-slate)]">
                      {item.status} · {item.category.replaceAll("_", " ")}
                    </p>
                    <p className="truncate text-sm text-[var(--wp-color-ink)]">
                      {item.details}
                    </p>
                    {item.adminNote ? (
                      <p className="text-xs text-[var(--wp-color-jade)]">
                        Note: {item.adminNote}
                      </p>
                    ) : null}
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => updateStatus(item.id, "open")}
                      className="rounded-lg border border-[var(--wp-color-veil)] bg-white px-2.5 py-1 text-xs font-semibold text-[var(--wp-color-ink)]"
                    >
                      Reopen
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => removeItem(item.id)}
                      className="rounded-lg border border-[var(--wp-color-veil)] bg-white px-2.5 py-1 text-xs font-semibold text-[var(--wp-color-error)]"
                    >
                      Delete
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
