"use client";

import { useState } from "react";

export function CorrectionRequestForm() {
  const [category, setCategory] = useState("score_or_name");
  const [targetUrl, setTargetUrl] = useState("");
  const [requesterName, setRequesterName] = useState("");
  const [requesterEmail, setRequesterEmail] = useState("");
  const [details, setDetails] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/corrections", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category,
          targetUrl,
          requesterName,
          requesterEmail,
          details,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not submit request");
      setSubmitted(true);
      setTargetUrl("");
      setDetails("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not submit request");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="mt-4 space-y-3">
      {submitted ? (
        <div
          role="status"
          className="rounded-lg border border-[var(--wp-color-jade)]/30 bg-[var(--wp-color-jade-mist)]/60 p-3.5 text-xs font-medium text-[var(--wp-color-jade-deep)]"
        >
          ✓ Request received and queued for admin review. Thank you for helping
          keep Singapore Wushu records accurate.
        </div>
      ) : null}

      {error ? (
        <div
          role="alert"
          className="rounded-lg border border-[var(--wp-color-error)]/30 bg-[var(--wp-color-vermilion-mist)]/60 p-3 text-xs font-medium text-[var(--wp-color-error)]"
        >
          {error}
        </div>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label
            htmlFor="cr-cat"
            className="block text-xs font-semibold text-[var(--wp-color-ink)]"
          >
            Request type
          </label>
          <select
            id="cr-cat"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="mt-1 h-10 w-full rounded-lg border border-[var(--wp-color-grey)] bg-white px-3 text-sm outline-none focus:border-[var(--wp-color-vermilion)]"
          >
            <option value="score_or_name">Score, rank, or name spelling</option>
            <option value="duplicate_merge">
              Duplicate athlete / merged identity
            </option>
            <option value="school_transfer">School or club correction</option>
            <option value="removal">Privacy / detail removal</option>
            <option value="other">Other</option>
          </select>
        </div>

        <div>
          <label
            htmlFor="cr-url"
            className="block text-xs font-semibold text-[var(--wp-color-ink)]"
          >
            Athlete or scorecard URL (optional)
          </label>
          <input
            id="cr-url"
            type="text"
            value={targetUrl}
            onChange={(e) => setTargetUrl(e.target.value)}
            placeholder="https://wushupath.com/athletes/..."
            className="mt-1 h-10 w-full rounded-lg border border-[var(--wp-color-grey)] bg-white px-3 text-sm outline-none focus:border-[var(--wp-color-vermilion)]"
          />
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label
            htmlFor="cr-name"
            className="block text-xs font-semibold text-[var(--wp-color-ink)]"
          >
            Your name (optional)
          </label>
          <input
            id="cr-name"
            type="text"
            value={requesterName}
            onChange={(e) => setRequesterName(e.target.value)}
            placeholder="Parent, athlete, or coach name"
            className="mt-1 h-10 w-full rounded-lg border border-[var(--wp-color-grey)] bg-white px-3 text-sm outline-none focus:border-[var(--wp-color-vermilion)]"
          />
        </div>
        <div>
          <label
            htmlFor="cr-email"
            className="block text-xs font-semibold text-[var(--wp-color-ink)]"
          >
            Email for follow-up (optional)
          </label>
          <input
            id="cr-email"
            type="email"
            value={requesterEmail}
            onChange={(e) => setRequesterEmail(e.target.value)}
            placeholder="you@example.com"
            className="mt-1 h-10 w-full rounded-lg border border-[var(--wp-color-grey)] bg-white px-3 text-sm outline-none focus:border-[var(--wp-color-vermilion)]"
          />
        </div>
      </div>

      <div>
        <label
          htmlFor="cr-details"
          className="block text-xs font-semibold text-[var(--wp-color-ink)]"
        >
          Details
        </label>
        <textarea
          id="cr-details"
          rows={3}
          required
          minLength={10}
          value={details}
          onChange={(e) => setDetails(e.target.value)}
          placeholder="Describe what needs to be corrected, merged, or removed…"
          className="mt-1 w-full rounded-lg border border-[var(--wp-color-grey)] bg-white p-3 text-sm outline-none focus:border-[var(--wp-color-vermilion)]"
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <a
          href="mailto:hello@wushupath.com?subject=WushuPath%20Data%20Correction%20Request"
          className="text-xs font-medium text-[var(--wp-color-slate)] underline-offset-2 hover:text-[var(--wp-color-ink)] hover:underline"
        >
          Or email hello@wushupath.com directly
        </a>
        <button
          type="submit"
          disabled={submitting}
          className="rounded-lg bg-[var(--wp-color-vermilion)] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[var(--wp-color-vermilion-deep)] disabled:opacity-60"
        >
          {submitting ? "Submitting…" : "Submit request"}
        </button>
      </div>
    </form>
  );
}
