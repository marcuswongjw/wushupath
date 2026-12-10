"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export interface AdminSelfLink {
  athleteId: string;
  athleteHandle: string;
  athleteName: string;
  userId: string;
  userName: string;
  userEmail: string;
}

export interface AdminParentLink {
  id: string;
  status: string;
  createdAt: string;
  athleteHandle: string;
  athleteName: string;
  parentName: string;
  parentEmail: string;
}

export interface AdminCoachLink {
  id: string;
  createdAt: string;
  athleteHandle: string;
  athleteName: string;
  coachName: string;
  coachEmail: string;
  schoolClubId: string | null;
  schoolClubName: string | null;
}

export interface ClubOption {
  id: string;
  name: string;
}

export function AdminLinksManager({
  selfLinks,
  parentLinks,
  coachLinks,
  clubs,
}: {
  selfLinks: AdminSelfLink[];
  parentLinks: AdminParentLink[];
  coachLinks: AdminCoachLink[];
  clubs: ClubOption[];
}) {
  const router = useRouter();
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Manual link creation form
  const [userEmail, setUserEmail] = useState("");
  const [athleteHandle, setAthleteHandle] = useState("");
  const [relationship, setRelationship] = useState<"parent" | "coach" | "self">(
    "parent"
  );
  const [schoolClubId, setSchoolClubId] = useState("");

  async function handleCreateLink(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setBusyKey("create");
    try {
      const res = await fetch("/api/admin/links", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userEmail,
          athleteHandle,
          relationship,
          schoolClubId: relationship === "coach" ? schoolClubId || null : null,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not create link");
      setUserEmail("");
      setAthleteHandle("");
      setSchoolClubId("");
      setNotice("Account linked successfully.");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create link");
    } finally {
      setBusyKey(null);
    }
  }

  async function handleUnlink(
    kind: "self" | "parent" | "coach",
    id: string,
    label: string
  ) {
    if (!window.confirm(`Remove ${kind} link for ${label}?`)) return;
    setError(null);
    setNotice(null);
    setBusyKey(`${kind}:${id}`);
    try {
      const res = await fetch(`/api/admin/links/${kind}/${id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not remove link");
      setNotice("Link removed.");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not remove link");
    } finally {
      setBusyKey(null);
    }
  }

  async function handleUpdateLink(
    kind: "parent" | "coach",
    id: string,
    payload: { status?: string; schoolClubId?: string | null }
  ) {
    setError(null);
    setNotice(null);
    setBusyKey(`${kind}:${id}`);
    try {
      const res = await fetch(`/api/admin/links/${kind}/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not update link");
      setNotice("Link updated.");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update link");
    } finally {
      setBusyKey(null);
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

      {/* Manual link form */}
      <form
        onSubmit={handleCreateLink}
        className="rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] p-5 shadow-[var(--wp-shadow-sm)]"
      >
        <h2 className="text-base font-bold text-[var(--wp-color-ink)]">
          Manually link an account to an athlete
        </h2>
        <p className="mt-0.5 text-xs text-[var(--wp-color-slate)]">
          Create a verified self, parent, or coach connection directly without
          waiting for a claim.
        </p>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label
              htmlFor="link-email"
              className="block text-xs font-semibold text-[var(--wp-color-ink)]"
            >
              User email
            </label>
            <input
              id="link-email"
              type="email"
              required
              value={userEmail}
              onChange={(e) => setUserEmail(e.target.value)}
              placeholder="parent@example.com"
              className="mt-1 h-10 w-full rounded-lg border border-[var(--wp-color-grey)] bg-white px-3 text-sm outline-none focus:border-[var(--wp-color-vermilion)]"
            />
          </div>
          <div>
            <label
              htmlFor="link-handle"
              className="block text-xs font-semibold text-[var(--wp-color-ink)]"
            >
              Athlete handle or profile URL
            </label>
            <input
              id="link-handle"
              type="text"
              required
              value={athleteHandle}
              onChange={(e) => setAthleteHandle(e.target.value)}
              placeholder="e.g. ria-ng"
              className="mt-1 h-10 w-full rounded-lg border border-[var(--wp-color-grey)] bg-white px-3 text-sm outline-none focus:border-[var(--wp-color-vermilion)]"
            />
          </div>
          <div>
            <label
              htmlFor="link-rel"
              className="block text-xs font-semibold text-[var(--wp-color-ink)]"
            >
              Relationship
            </label>
            <select
              id="link-rel"
              value={relationship}
              onChange={(e) =>
                setRelationship(e.target.value as "parent" | "coach" | "self")
              }
              className="mt-1 h-10 w-full rounded-lg border border-[var(--wp-color-grey)] bg-white px-3 text-sm outline-none focus:border-[var(--wp-color-vermilion)]"
            >
              <option value="parent">Parent / Guardian</option>
              <option value="coach">Coach / CCA Teacher</option>
              <option value="self">Athlete (Self owner)</option>
            </select>
          </div>
          {relationship === "coach" ? (
            <div>
              <label
                htmlFor="link-club"
                className="block text-xs font-semibold text-[var(--wp-color-ink)]"
              >
                Coach club / school (optional)
              </label>
              <select
                id="link-club"
                value={schoolClubId}
                onChange={(e) => setSchoolClubId(e.target.value)}
                className="mt-1 h-10 w-full rounded-lg border border-[var(--wp-color-grey)] bg-white px-3 text-sm outline-none focus:border-[var(--wp-color-vermilion)]"
              >
                <option value="">Use athlete&apos;s current school</option>
                {clubs.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div className="flex items-end">
              <button
                type="submit"
                disabled={busyKey === "create"}
                className="h-10 w-full rounded-lg bg-[var(--wp-color-vermilion)] px-4 text-xs font-semibold text-white transition-colors hover:bg-[var(--wp-color-vermilion-deep)] disabled:opacity-60"
              >
                {busyKey === "create" ? "Linking…" : "Create link"}
              </button>
            </div>
          )}
        </div>

        {relationship === "coach" ? (
          <div className="mt-3 flex justify-end">
            <button
              type="submit"
              disabled={busyKey === "create"}
              className="h-10 rounded-lg bg-[var(--wp-color-vermilion)] px-5 text-xs font-semibold text-white transition-colors hover:bg-[var(--wp-color-vermilion-deep)] disabled:opacity-60"
            >
              {busyKey === "create" ? "Linking…" : "Create coach link"}
            </button>
          </div>
        ) : null}
      </form>

      {/* Parent connections */}
      <section>
        <h2 className="text-lg font-bold text-[var(--wp-color-ink)]">
          Parent ↔ Child links ({parentLinks.length})
        </h2>
        {parentLinks.length === 0 ? (
          <p className="mt-2 rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] p-5 text-sm text-[var(--wp-color-slate)]">
            No parent connections yet.
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-[var(--wp-color-veil)] overflow-hidden rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] shadow-[var(--wp-shadow-sm)]">
            {parentLinks.map((l) => {
              const busy = busyKey === `parent:${l.id}`;
              return (
                <li
                  key={l.id}
                  className="flex flex-col gap-3 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <Link
                      href={`/athletes/${l.athleteHandle}`}
                      className="font-semibold text-[var(--wp-color-ink)] hover:text-[var(--wp-color-vermilion)] hover:underline"
                    >
                      {l.athleteName}
                    </Link>
                    <p className="text-xs text-[var(--wp-color-slate)]">
                      Parent: <strong>{l.parentName}</strong> ({l.parentEmail})
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      aria-label={`Status for ${l.parentEmail} and ${l.athleteName}`}
                      value={l.status}
                      disabled={busy}
                      onChange={(e) =>
                        handleUpdateLink("parent", l.id, {
                          status: e.target.value,
                        })
                      }
                      className="h-8 rounded-lg border border-[var(--wp-color-grey)] bg-white px-2.5 text-xs font-semibold text-[var(--wp-color-ink)] outline-none focus:border-[var(--wp-color-jade)]"
                    >
                      <option value="approved">approved</option>
                      <option value="pending">pending</option>
                      <option value="rejected">rejected</option>
                    </select>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        handleUnlink(
                          "parent",
                          l.id,
                          `${l.parentEmail} ↔ ${l.athleteName}`
                        )
                      }
                      className="rounded-lg border border-[var(--wp-color-veil)] bg-white px-3 py-1.5 text-xs font-semibold text-[var(--wp-color-error)] hover:border-[var(--wp-color-error)]/40 disabled:opacity-50"
                    >
                      Delete
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Coach squad links */}
      <section>
        <h2 className="text-lg font-bold text-[var(--wp-color-ink)]">
          Coach ↔ Squad links ({coachLinks.length})
        </h2>
        {coachLinks.length === 0 ? (
          <p className="mt-2 rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] p-5 text-sm text-[var(--wp-color-slate)]">
            No coach squad connections yet.
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-[var(--wp-color-veil)] overflow-hidden rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] shadow-[var(--wp-shadow-sm)]">
            {coachLinks.map((l) => {
              const busy = busyKey === `coach:${l.id}`;
              return (
                <li
                  key={l.id}
                  className="flex flex-col gap-3 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <Link
                      href={`/athletes/${l.athleteHandle}`}
                      className="font-semibold text-[var(--wp-color-ink)] hover:text-[var(--wp-color-vermilion)] hover:underline"
                    >
                      {l.athleteName}
                    </Link>
                    <p className="text-xs text-[var(--wp-color-slate)]">
                      Coach: <strong>{l.coachName}</strong> ({l.coachEmail})
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      aria-label={`Club for coach ${l.coachEmail}`}
                      value={l.schoolClubId ?? ""}
                      disabled={busy}
                      onChange={(e) =>
                        handleUpdateLink("coach", l.id, {
                          schoolClubId: e.target.value || null,
                        })
                      }
                      className="h-8 max-w-[220px] rounded-lg border border-[var(--wp-color-grey)] bg-white px-2.5 text-xs text-[var(--wp-color-ink)] outline-none focus:border-[var(--wp-color-jade)]"
                    >
                      <option value="">No club assigned</option>
                      {clubs.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        handleUnlink(
                          "coach",
                          l.id,
                          `${l.coachEmail} ↔ ${l.athleteName}`
                        )
                      }
                      className="rounded-lg border border-[var(--wp-color-veil)] bg-white px-3 py-1.5 text-xs font-semibold text-[var(--wp-color-error)] hover:border-[var(--wp-color-error)]/40 disabled:opacity-50"
                    >
                      Delete
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Self-claimed athletes */}
      <section>
        <h2 className="text-lg font-bold text-[var(--wp-color-ink)]">
          Self-claimed athlete profiles ({selfLinks.length})
        </h2>
        {selfLinks.length === 0 ? (
          <p className="mt-2 rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] p-5 text-sm text-[var(--wp-color-slate)]">
            No self-claimed athlete profiles yet.
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-[var(--wp-color-veil)] overflow-hidden rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] shadow-[var(--wp-shadow-sm)]">
            {selfLinks.map((l) => {
              const busy = busyKey === `self:${l.athleteId}`;
              return (
                <li
                  key={l.athleteId}
                  className="flex flex-col gap-3 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <Link
                      href={`/athletes/${l.athleteHandle}`}
                      className="font-semibold text-[var(--wp-color-ink)] hover:text-[var(--wp-color-vermilion)] hover:underline"
                    >
                      {l.athleteName}
                    </Link>
                    <p className="text-xs text-[var(--wp-color-slate)]">
                      Owner: <strong>{l.userName}</strong> ({l.userEmail})
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      handleUnlink(
                        "self",
                        l.athleteId,
                        `${l.userEmail} ↔ ${l.athleteName}`
                      )
                    }
                    className="self-start rounded-lg border border-[var(--wp-color-veil)] bg-white px-3 py-1.5 text-xs font-semibold text-[var(--wp-color-error)] hover:border-[var(--wp-color-error)]/40 disabled:opacity-50 sm:self-auto"
                  >
                    Unlink owner
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
