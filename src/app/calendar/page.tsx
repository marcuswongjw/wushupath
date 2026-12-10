import Link from "next/link";
import { SourceBadge } from "@/components/ui";

export const metadata = {
  title: "Singapore Wushu Calendar — WushuPath",
};

const UPCOMING_EVENTS = [
  {
    month: "Jan 2027",
    title: "2027 NSG Wushu Briefing & Competition Draw (Primary & Sec/JC)",
    organiser: "MOE SPSSC / SSSC",
    dates: "Mid Jan 2027 (TBC)",
    venue: "Convenor Schools",
    status: "upcoming" as const,
  },
  {
    month: "Mar – Apr 2027",
    title: "2027 National School Games Wushu (Primary)",
    organiser: "MOE SPSSC",
    dates: "Late Mar – Apr 2027 (TBC)",
    venue: "Toa Payoh Sports Hall",
    status: "upcoming" as const,
  },
  {
    month: "Apr 2027",
    title: "2027 National School Games Wushu (Sec / JC / CI)",
    organiser: "MOE SSSC",
    dates: "Apr 2027 (TBC)",
    venue: "Toa Payoh Sports Hall",
    status: "upcoming" as const,
  },
  {
    month: "Jul 2027",
    title: "2027 Pesta Sukan National Wushu Championships",
    organiser: "SportSG & SWDLDF",
    dates: "Jul 2027 (TBC)",
    venue: "TBC",
    status: "upcoming" as const,
  },
  {
    month: "Nov 2027",
    title: "2027 Singapore National Wushu Championships",
    organiser: "SWDLDF",
    dates: "Nov 2027 (TBC)",
    venue: "OCBC Arena",
    status: "upcoming" as const,
  },
];

export default function CalendarPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--wp-color-vermilion)]">
        Calendar · 赛事日历
      </p>
      <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-[var(--wp-color-ink)]">
        Singapore Wushu Calendar
      </h1>
      <p className="mt-2 max-w-2xl text-sm text-[var(--wp-color-slate)]">
        Annual competition milestones for MOE National School Games, Pesta
        Sukan, and SWDLDF championships. Dates marked TBC are indicative until
        official circulars are published.
      </p>

      <ol className="mt-8 divide-y divide-[var(--wp-color-veil)] overflow-hidden rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)]">
        {UPCOMING_EVENTS.map((ev) => (
          <li
            key={ev.title}
            className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between"
          >
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-[var(--wp-color-jade)]">
                {ev.month}
              </p>
              <h2 className="mt-1 font-semibold text-[var(--wp-color-ink)]">
                {ev.title}
              </h2>
              <p className="mt-0.5 text-xs text-[var(--wp-color-slate)]">
                {ev.organiser} · {ev.dates} · {ev.venue}
              </p>
            </div>
            <SourceBadge status={ev.status} />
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
