"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export interface AdminUserItem {
  id: string;
  email: string;
  displayName: string;
  role: "athlete" | "parent" | "coach" | "superadmin";
  createdAt: string;
  claimsCount: number;
  childrenCount: number;
  squadCount: number;
}

export function AdminUsersManager({
  users,
  currentUserId,
}: {
  users: AdminUserItem[];
  currentUserId: string;
}) {
  const router = useRouter();
  const [filter, setFilter] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editRole, setEditRole] = useState<AdminUserItem["role"]>("athlete");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const needle = filter.trim().toLowerCase();
  const filtered = needle
    ? users.filter((u) =>
        [u.displayName, u.email, u.role].some((f) =>
          f.toLowerCase().includes(needle)
        )
      )
    : users;

  function startEdit(u: AdminUserItem) {
    setEditingId(u.id);
    setEditName(u.displayName);
    setEditRole(u.role);
    setError(null);
    setNotice(null);
  }

  async function saveEdit(id: string) {
    setError(null);
    setNotice(null);
    setBusyId(id);
    try {
      const res = await fetch(`/api/admin/users/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ displayName: editName, role: editRole }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not update user");
      setEditingId(null);
      setNotice("User updated.");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update user");
    } finally {
      setBusyId(null);
    }
  }

  async function deleteUser(u: AdminUserItem) {
    if (
      !window.confirm(
        `Permanently delete user ${u.email}? This deletes their login, claims, links, and authored logbook entries.`
      )
    ) {
      return;
    }
    setError(null);
    setNotice(null);
    setBusyId(u.id);
    try {
      const res = await fetch(`/api/admin/users/${u.id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not delete user");
      setNotice(`Deleted ${u.email}.`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete user");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="mt-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <input
          type="search"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          placeholder="Filter by name, email, or role…"
          aria-label="Filter users"
          className="h-10 w-full max-w-sm rounded-lg border border-[var(--wp-color-grey)] bg-white px-3 text-sm outline-none focus:border-[var(--wp-color-vermilion)]"
        />
        <p className="text-xs tabular-nums text-[var(--wp-color-slate)]">
          Showing {filtered.length} of {users.length} registered accounts
        </p>
      </div>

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

      <div className="overflow-x-auto rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] shadow-[var(--wp-shadow-sm)]">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-[var(--wp-color-veil)] bg-[var(--wp-color-canvas)]/70 text-xs text-[var(--wp-color-slate)]">
              <th className="px-4 py-2.5 font-medium">User</th>
              <th className="py-2.5 font-medium">Role</th>
              <th className="py-2.5 font-medium">Links</th>
              <th className="py-2.5 font-medium">Joined</th>
              <th className="px-4 py-2.5 text-right font-medium">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--wp-color-veil)]">
            {filtered.map((u) => {
              const isEditing = editingId === u.id;
              const isBusy = busyId === u.id;
              const isSelf = u.id === currentUserId;
              return (
                <tr key={u.id} className="hover:bg-[var(--wp-color-canvas)]/50">
                  <td className="px-4 py-3">
                    {isEditing ? (
                      <input
                        type="text"
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        className="h-8 w-48 rounded border border-[var(--wp-color-grey)] bg-white px-2 text-xs font-semibold outline-none focus:border-[var(--wp-color-jade)]"
                      />
                    ) : (
                      <p className="font-semibold text-[var(--wp-color-ink)]">
                        {u.displayName}
                        {isSelf ? (
                          <span className="ml-1.5 rounded bg-[var(--wp-color-canvas)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--wp-color-slate)]">
                            You
                          </span>
                        ) : null}
                      </p>
                    )}
                    <p className="text-xs text-[var(--wp-color-slate)]">
                      {u.email}
                    </p>
                  </td>
                  <td className="py-3">
                    {isEditing ? (
                      <select
                        value={editRole}
                        onChange={(e) =>
                          setEditRole(e.target.value as AdminUserItem["role"])
                        }
                        className="h-8 rounded border border-[var(--wp-color-grey)] bg-white px-2 text-xs font-semibold outline-none focus:border-[var(--wp-color-jade)]"
                      >
                        <option value="athlete">athlete</option>
                        <option value="parent">parent</option>
                        <option value="coach">coach</option>
                        <option value="superadmin">superadmin</option>
                      </select>
                    ) : (
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                          u.role === "superadmin"
                            ? "bg-[var(--wp-color-vermilion-mist)] text-[var(--wp-color-vermilion-deep)]"
                            : "bg-[var(--wp-color-canvas)] text-[var(--wp-color-ink)]"
                        }`}
                      >
                        {u.role}
                      </span>
                    )}
                  </td>
                  <td className="py-3 text-xs tabular-nums text-[var(--wp-color-slate)]">
                    {u.childrenCount} children · {u.squadCount} squad ·{" "}
                    {u.claimsCount} claims
                  </td>
                  <td className="py-3 text-xs tabular-nums text-[var(--wp-color-slate)]">
                    {new Date(u.createdAt).toLocaleDateString("en-SG", {
                      day: "2-digit",
                      month: "short",
                      year: "numeric",
                    })}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-2">
                      {isEditing ? (
                        <>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => saveEdit(u.id)}
                            className="rounded-lg bg-[var(--wp-color-jade)] px-3 py-1 text-xs font-semibold text-white hover:bg-[var(--wp-color-jade-deep)] disabled:opacity-50"
                          >
                            Save
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => setEditingId(null)}
                            className="rounded-lg border border-[var(--wp-color-veil)] bg-white px-2.5 py-1 text-xs font-semibold text-[var(--wp-color-slate)]"
                          >
                            Cancel
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => startEdit(u)}
                            className="rounded-lg border border-[var(--wp-color-veil)] bg-white px-2.5 py-1 text-xs font-semibold text-[var(--wp-color-ink)] hover:border-[var(--wp-color-jade)]/40"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            disabled={isBusy || isSelf}
                            onClick={() => deleteUser(u)}
                            className="rounded-lg border border-[var(--wp-color-veil)] bg-white px-2.5 py-1 text-xs font-semibold text-[var(--wp-color-error)] hover:border-[var(--wp-color-error)]/40 disabled:opacity-40"
                          >
                            Delete
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
