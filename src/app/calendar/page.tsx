import Link from "next/link";
import { SourceBadge } from "@/components/ui";
import { SINGAPORE_WUSHU_CALENDAR_2027 } from "@/lib/calendar-events";

export const metadata = {
  title: "Singapore Wushu Calendar (2027) — WushuPath",
  description:
    "2027 Singapore Wushu competition dates, registration windows, and .ics calendar downloads for NSG, Pesta Sukan, and National Championships.",
};

export default function CalendarPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--wp-color-vermilion)]">
            Calendar · 赛事日历
          </p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-[var(--wp-color-ink)]">
            Singapore Wushu Calendar
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[var(--wp-color-slate)]">
            Annual competition milestones and registration windows for MOE
            National School Games, Pesta Sukan, and SWDLDF championships. Dates
            marked TBC are indicative until official circulars are published.
          </p>
        </div>

        <a
          href="/api/calendar.ics"
          download="wushupath-sg-2027.ics"
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-[var(--wp-color-ink)] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[var(--wp-color-vermilion)]"
        >
          <span>Download 2027 Calendar (.ics)</span>
        </a>
      </div>

      <ol className="mt-8 divide-y divide-[var(--wp-color-veil)] overflow-hidden rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] shadow-[var(--wp-shadow-sm)]">
        {SINGAPORE_WUSHU_CALENDAR_2027.map((ev) => (
          <li
            key={ev.id}
            className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-wide text-[var(--wp-color-jade)]">
                {ev.month}
              </p>
              <h2 className="mt-1 font-semibold text-[var(--wp-color-ink)]">
                {ev.title}
              </h2>
              <p className="mt-0.5 text-xs text-[var(--wp-color-slate)]">
                {ev.organiser} · {ev.dates} · {ev.venue}
              </p>
              <p className="mt-1 text-xs text-[var(--wp-color-slate)]">
                {ev.registrationNote}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2.5">
              <a
                href={`/api/calendar.ics?id=${encodeURIComponent(ev.id)}`}
                download={`${ev.id}.ics`}
                className="rounded-lg border border-[var(--wp-color-veil)] bg-[var(--wp-color-canvas)] px-3 py-1.5 text-xs font-semibold text-[var(--wp-color-ink)] transition-colors hover:border-[var(--wp-color-vermilion)]/40"
              >
                + .ics
              </a>
              <SourceBadge status={ev.status} />
            </div>
          </li>
        ))}
      </ol>

      <p className="mt-6 text-xs text-[var(--wp-color-slate)]">
        Looking for past scorecards?{" "}
        <Link
          href="/competitions"
          className="font-semibold text-[var(--wp-color-jade)] underline"
        >
          Browse published results →
        </Link>
      </p>
    </div>
  );
}
