"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

interface AthleteOption {
  id: string;
  fullName: string;
}

interface DisciplineOption {
  id: string;
  name: string;
}

export function LogbookEntryForm({
  athletes,
  disciplines,
  mode,
}: {
  athletes: AthleteOption[];
  disciplines: DisciplineOption[];
  mode: "parent" | "coach";
}) {
  const router = useRouter();
  const [athleteId, setAthleteId] = useState(athletes[0]?.id ?? "");
  const [disciplineId, setDisciplineId] = useState("");
  const [title, setTitle] = useState("");
  const [readiness, setReadiness] = useState<
    "learning" | "polishing" | "competition_ready"
  >("polishing");
  const [videoUrl, setVideoUrl] = useState("");
  const [nanduText, setNanduText] = useState("");
  const [notes, setNotes] = useState("");
  const [shareToggle, setShareToggle] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (athletes.length === 0) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);

    // Parse optional comma-separated Nandu checklist items (e.g. "Tengkong Feijiao 360, Xuanzi 360")
    const nanduChecklist = nanduText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
      .map((name, idx) => ({
        code: `N${idx + 1}`,
        name,
        landed: readiness === "competition_ready",
      }));

    try {
      const res = await fetch("/api/logbook", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          athleteId,
          disciplineId: disciplineId || null,
          title,
          readiness,
          videoUrl,
          notes,
          nanduChecklist: nanduChecklist.length > 0 ? nanduChecklist : undefined,
          isSharedWithParent: mode === "parent" ? true : shareToggle,
          isSharedWithCoach: mode === "coach" ? true : shareToggle,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not save entry");
      setTitle("");
      setVideoUrl("");
      setNanduText("");
      setNotes("");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save entry");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] p-5 shadow-[var(--wp-shadow-sm)]"
    >
      <h3 className="text-sm font-bold text-[var(--wp-color-ink)]">
        {mode === "parent"
          ? "Add training / routine log"
          : "Add squad debrief or mock score note"}
      </h3>
      <p className="mt-0.5 text-xs text-[var(--wp-color-slate)]">
        {mode === "parent"
          ? "Track routine progress, Nandu moves, and private YouTube/Drive run-through links."
          : "Record structured feedback, stance/weapon corrections, or internal trial scores."}
      </p>

      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <div>
          <label
            htmlFor="lb-athlete"
            className="block text-xs font-semibold text-[var(--wp-color-ink)]"
          >
            Athlete
          </label>
          <select
            id="lb-athlete"
            value={athleteId}
            onChange={(e) => setAthleteId(e.target.value)}
            required
            className="mt-1 h-10 w-full rounded-lg border border-[var(--wp-color-grey)] bg-white px-3 text-sm outline-none focus:border-[var(--wp-color-vermilion)]"
          >
            {athletes.map((a) => (
              <option key={a.id} value={a.id}>
                {a.fullName}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="lb-disc"
            className="block text-xs font-semibold text-[var(--wp-color-ink)]"
          >
            Routine / Discipline
          </label>
          <select
            id="lb-disc"
            value={disciplineId}
            onChange={(e) => setDisciplineId(e.target.value)}
            className="mt-1 h-10 w-full rounded-lg border border-[var(--wp-color-grey)] bg-white px-3 text-sm outline-none focus:border-[var(--wp-color-vermilion)]"
          >
            <option value="">General / All-around</option>
            {disciplines.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="lb-readiness"
            className="block text-xs font-semibold text-[var(--wp-color-ink)]"
          >
            Readiness stage
          </label>
          <select
            id="lb-readiness"
            value={readiness}
            onChange={(e) =>
              setReadiness(
                e.target.value as
                  | "learning"
                  | "polishing"
                  | "competition_ready"
              )
            }
            className="mt-1 h-10 w-full rounded-lg border border-[var(--wp-color-grey)] bg-white px-3 text-sm outline-none focus:border-[var(--wp-color-vermilion)]"
          >
            <option value="learning">Learning</option>
            <option value="polishing">Polishing</option>
            <option value="competition_ready">Competition ready</option>
          </select>
        </div>
      </div>

      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <div>
          <label
            htmlFor="lb-title"
            className="block text-xs font-semibold text-[var(--wp-color-ink)]"
          >
            {mode === "parent" ? "Session / milestone title" : "Debrief / trial summary"}
          </label>
          <input
            id="lb-title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            placeholder={
              mode === "parent"
                ? "e.g. 1st Int. Changquan full run-through"
                : "e.g. NSG Mock Trial — 8.65, sharper bow stance needed"
            }
            className="mt-1 h-10 w-full rounded-lg border border-[var(--wp-color-grey)] bg-white px-3 text-sm outline-none focus:border-[var(--wp-color-vermilion)]"
          />
        </div>

        <div>
          <label
            htmlFor="lb-video"
            className="block text-xs font-semibold text-[var(--wp-color-ink)]"
          >
            Video link (optional · YouTube unlisted / Drive)
          </label>
          <input
            id="lb-video"
            type="url"
            value={videoUrl}
            onChange={(e) => setVideoUrl(e.target.value)}
            placeholder="https://youtu.be/…"
            className="mt-1 h-10 w-full rounded-lg border border-[var(--wp-color-grey)] bg-white px-3 text-sm outline-none focus:border-[var(--wp-color-vermilion)]"
          />
        </div>
      </div>

      {mode === "parent" ? (
        <div className="mt-3">
          <label
            htmlFor="lb-nandu"
            className="block text-xs font-semibold text-[var(--wp-color-ink)]"
          >
            Nandu / key moves checklist (optional, comma-separated)
          </label>
          <input
            id="lb-nandu"
            type="text"
            value={nanduText}
            onChange={(e) => setNanduText(e.target.value)}
            placeholder="e.g. Tengkong Feijiao 360, Xuanzi 360, Horse stance hold"
            className="mt-1 h-10 w-full rounded-lg border border-[var(--wp-color-grey)] bg-white px-3 text-sm outline-none focus:border-[var(--wp-color-vermilion)]"
          />
        </div>
      ) : null}

      <div className="mt-3">
        <label
          htmlFor="lb-notes"
          className="block text-xs font-semibold text-[var(--wp-color-ink)]"
        >
          Notes
        </label>
        <textarea
          id="lb-notes"
          rows={2}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder={
            mode === "parent"
              ? "What went well, stamina, balance, or areas to practice next week…"
              : "Stance depth, rhythm, weapon control, Nandu landing stability…"
          }
          className="mt-1 w-full rounded-lg border border-[var(--wp-color-grey)] bg-white p-3 text-sm outline-none focus:border-[var(--wp-color-vermilion)]"
        />
      </div>

      {error ? (
        <p
          role="alert"
          className="mt-2 text-xs font-medium text-[var(--wp-color-error)]"
        >
          {error}
        </p>
      ) : null}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-[var(--wp-color-ink)]">
            <input
              type="checkbox"
              checked={shareToggle}
              onChange={(e) => setShareToggle(e.target.checked)}
              className="h-4 w-4 rounded border-[var(--wp-color-grey)] accent-[var(--wp-color-jade)]"
            />
            {mode === "parent"
              ? "Share this log with linked coaches"
              : "Share this debrief with athlete & parents"}
          </label>
          <p className="mt-1 text-[11px] text-[var(--wp-color-slate)]">
            {mode === "parent"
              ? shareToggle
                ? "Visible to: You, linked parents/athlete, and approved coaches."
                : "Visible to: Family only (private from coaches)."
              : shareToggle
                ? "Visible to: You, approved parents, and the claimed athlete."
                : "Visible to: Only you (strictly coach-only)."}
          </p>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="rounded-lg bg-[var(--wp-color-vermilion)] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[var(--wp-color-vermilion-deep)] disabled:opacity-60"
        >
          {saving ? "Saving…" : "Save entry"}
        </button>
      </div>
    </form>
  );
}
