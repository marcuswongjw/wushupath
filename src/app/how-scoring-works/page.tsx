import Link from "next/link";

export const metadata = {
  title: "How Taolu Scoring Works — WushuPath",
  description:
    "Plain-English guide to IWUF & Singapore NSG Taolu A/B/C scoring for parents, athletes, and coaches.",
};

export default function HowScoringWorksPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <Link
        href="/guide"
        className="text-xs font-semibold text-[var(--wp-color-jade)] hover:underline"
      >
        ← Back to Wushu Guide
      </Link>
      <p className="mt-4 text-xs font-semibold uppercase tracking-[0.14em] text-[var(--wp-color-vermilion)]">
        Guide · 评分标准
      </p>
      <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-[var(--wp-color-ink)]">
        How Taolu Scoring Works
      </h1>
      <p className="mt-3 text-base leading-relaxed text-[var(--wp-color-slate)]">
        Modern competitive Wushu routines (<em>Taolu</em> · 套路) are scored out
        of <strong>10.000 points</strong>, split across three judging panels:
        Group A, Group B, and Group C.
      </p>

      <div className="mt-8 grid gap-4 md:grid-cols-3">
        {[
          {
            code: "A",
            title: "Quality of Movement",
            zh: "动作质量",
            max: "5.000",
            desc: "Starts at 5.000 and deducts for technical errors: shallow stances, bent knees, weapon touching the floor, loss of balance, or missed hand shapes.",
          },
          {
            code: "B",
            title: "Overall Performance",
            zh: "演练水平",
            max: "3.000",
            desc: "Judges power, speed, rhythm, spirit (眼神), choreography flow, and musicality (for Taiji/optional routines). Usually differentiates podium finishers.",
          },
          {
            code: "C",
            title: "Difficulty (Nandu)",
            zh: "难度动作",
            max: "2.000",
            desc: "Awarded for successfully landing declared jumping kicks, aerial rotations (e.g. 360°/540°), and landing connections cleanly without wobbling.",
          },
        ].map((g) => (
          <div
            key={g.code}
            className="rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] p-5 shadow-[var(--wp-shadow-sm)]"
          >
            <div className="flex items-center justify-between">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--wp-color-ink)] font-display text-sm font-bold text-white">
                {g.code}
              </span>
              <span className="font-display text-lg font-extrabold tabular-nums text-[var(--wp-color-vermilion)]">
                max {g.max}
              </span>
            </div>
            <h2 className="mt-3 font-bold text-[var(--wp-color-ink)]">
              {g.title}
            </h2>
            <p className="text-xs text-[var(--wp-color-slate)]">{g.zh}</p>
            <p className="mt-2.5 text-sm leading-relaxed text-[var(--wp-color-slate)]">
              {g.desc}
            </p>
          </div>
        ))}
      </div>

      <section className="mt-8 rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] p-6">
        <h2 className="text-lg font-bold text-[var(--wp-color-ink)]">
          Singapore NSG &amp; Traditional Events
        </h2>
        <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed text-[var(--wp-color-slate)]">
          <li>
            <strong>Primary Junior / Senior (SPSSC):</strong> Younger divisions
            often perform compulsory 3-Duan, 4-Duan, or 5-Duan routines without
            full C-Group Nandu scoring; judges focus on stance clarity and
            rhythm.
          </li>
          <li>
            <strong>Secondary / JC / CI (SSSC):</strong> C, B, and A Division
            athletes progress through 1st International, 3rd International, and
            Optional routines, where A/B/C breakdowns become decisive.
          </li>
          <li>
            <strong>Deductions (扣分):</strong> Time violations (routine too
            short or too long), stepping out of the carpet boundary, or dropping
            a weapon incur direct head-judge deductions from the final score.
          </li>
        </ul>
      </section>

      <div className="mt-8 flex flex-wrap gap-3">
        <Link
          href="/competitions/2026-nsg-sec-jc"
          className="rounded-lg bg-[var(--wp-color-vermilion)] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[var(--wp-color-vermilion-deep)]"
        >
          View sample A/B/C scorecard
        </Link>
        <Link
          href="/athletes"
          className="rounded-lg border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] px-4 py-2.5 text-sm font-semibold text-[var(--wp-color-ink)] hover:bg-white"
        >
          Browse athletes
        </Link>
      </div>
    </div>
  );
}
