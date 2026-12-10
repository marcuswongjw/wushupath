"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function DeleteLogbookButton({ id }: { id: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function handleDelete() {
    setBusy(true);
    try {
      const res = await fetch(`/api/logbook/${id}`, { method: "DELETE" });
      if (res.ok) router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      type="button"
      disabled={busy}
      onClick={handleDelete}
      className="text-[11px] font-medium text-[var(--wp-color-slate)] hover:text-[var(--wp-color-error)] disabled:opacity-50"
    >
      {busy ? "Removing…" : "Delete"}
    </button>
  );
}
