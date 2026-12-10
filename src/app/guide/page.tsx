import Link from "next/link";

export const metadata = {
  title: "Wushu Guide for Parents & Beginners — WushuPath",
  description:
    "Plain-English guide to Singapore Wushu: the progression pathway (3-Duan to Optional), weapon styles, NSG vs. National Championships, Taolu A/B/C scoring, and competition-day prep.",
};

const PATHWAY_STAGES = [
  {
    step: "01",
    tier: "Foundation · 3-Duan / Elementary",
    zh: "三段 / 初级套路",
    age: "Primary 3–4 (NSG Junior · Children)",
    scoring: "Quality & rhythm focus (no Nandu)",
    desc: "Builds core stances (bow, horse, drop, empty stance), balance, basic kicks, and weapon safety. No strict time limit in NSG Junior.",
  },
  {
    step: "02",
    tier: "Developing · 4-Duan & 5-Duan",
    zh: "四段 / 五段套路",
    age: "Primary 5–6 (NSG Senior) · Early Sec",
    scoring: "Quality + performance expression",
    desc: "Introduces faster transitions, jumping kicks, and weapon combinations across Changquan, Nanquan, Broadsword, Sword, Spear, and Cudgel.",
  },
  {
    step: "03",
    tier: "Compulsory International · 1st, 2nd & 3rd Int.",
    zh: "国际竞赛规定套路 / 24·32·42式太极",
    age: "Primary Senior · Sec C / B Div · Junior / Youth",
    scoring: "Full IWUF judging criteria",
    desc: "Standardized IWUF routines with higher athletic demand, mandatory time windows, and clearer separation on power, speed, and spirit.",
  },
  {
    step: "04",
    tier: "Elite · Optional (Zixuan)",
    zh: "自选套路",
    age: "Sec B / JC A Div · Youth / Open · National Squad",
    scoring: "Full A (5.0) + B (3.0) + C Nandu (2.0)",
    desc: "Custom-choreographed routines where athletes declare aerial difficulty jumps (Nandu) and landing connections to maximize their C-Group score.",
  },
];

const DISCIPLINE_FAMILIES = [
  {
    group: "Barehand (Quanshu · 拳术)",
    items: [
      {
        en: "Changquan",
        zh: "长拳",
        note: "Northern Long Fist — fast, extended movements, acrobatic leaps.",
      },
      {
        en: "Nanquan",
        zh: "南拳",
        note: "Southern Fist — low grounded stances, explosive strikes, vocal kiai.",
      },
      {
        en: "Taijiquan",
        zh: "太极拳",
        note: "Slow, controlled flow with balance holds and explosive fajin bursts.",
      },
    ],
  },
  {
    group: "Short Weapons (短器械)",
    items: [
      {
        en: "Daoshu (Broadsword)",
        zh: "刀术",
        note: "Single-edged sabre — fierce wrapping & chopping movements.",
      },
      {
        en: "Jianshu (Sword)",
        zh: "剑术",
        note: "Double-edged straight sword — agile, precise thrusting and wrist control.",
      },
      {
        en: "Nandao (Southern Broadsword)",
        zh: "南刀",
        note: "Paired with Nanquan — powerful short-range blocks and slashes.",
      },
      {
        en: "Taijijian / Taijishan",
        zh: "太极剑 / 太极扇",
        note: "Taiji straight sword and martial fan performed with music.",
      },
    ],
  },
  {
    group: "Long Weapons (长器械)",
    items: [
      {
        en: "Gunshu (Cudgel)",
        zh: "棍术",
        note: "Flexible wooden staff — sweeping strikes and rapid figure-eight spins.",
      },
      {
        en: "Qiangshu (Spear)",
        zh: "枪术",
        note: "Tasselled spear — crisp blocking, circling, and linear thrusts.",
      },
      {
        en: "Nangun (Southern Cudgel)",
        zh: "南棍",
        note: "Heavy southern staff — grounded power and two-handed strikes.",
      },
    ],
  },
];

const COMPETITIONS_SG = [
  {
    name: "National School Games (NSG)",
    organiser: "MOE SPSSC (Primary) & SSSC (Sec / JC / CI)",
    window: "March – April",
    desc: "Singapore's largest youth Wushu event. Athletes represent their MOE school CCA across Junior/Senior (Primary) and C/B/A Divisions (Sec/JC). Primary awards top 8 + Achievement Pins for top 50%; Sec/JC awards top 6.",
  },
  {
    name: "Pesta Sukan Wushu Championships",
    organiser: "SportSG & SWDLDF",
    window: "July",
    desc: "Open community championships where athletes typically represent their external Wushu academy or community club.",
  },
  {
    name: "Singapore National Wushu Championships (SNWC)",
    organiser: "Singapore Wushu Dragon & Lion Dance Federation",
    window: "November",
    desc: "Flagship national competition spanning Children, Junior, Youth, and Open categories (plus Sanda sparring). Used as a benchmark for National Squad pathways.",
  },
  {
    name: "National Traditional Wushu Championships",
    organiser: "SWDLDF",
    window: "Annual",
    desc: "Celebrates heritage styles (traditional Northern/Southern boxing, animal forms, double/soft weapons) across junior to veteran age groups.",
  },
];

const PARENT_CHECKLIST = [
  {
    title: "3-Event Specialization",
    body: "Most competitive athletes build a trio: 1 Barehand + 1 Short Weapon + 1 Long Weapon from the same family (e.g., Changquan + Jianshu + Qiangshu, or Nanquan + Nandao + Nangun).",
  },
  {
    title: "Weapon Sizing Rules",
    body: "NSG and SWDLDF check weapon lengths: a Broadsword/Sword tip should reach at least the athlete's ear when held straight down; a Cudgel/Spear should be at least the athlete's height.",
  },
  {
    title: "Uniform & Shoes",
    body: "Competition silk/satin uniforms (长拳服 / 南拳服 / 太极服) with proper sash and clean Wushu shoes (武术鞋) — no loose jewellery or hairpins that could fall on the carpet (each dropped item is a deduction).",
  },
  {
    title: "Reporting & Carpet Etiquette",
    body: "Arrive early for tag/weapon inspection. On the 8m × 14m carpet, athletes salute the Head Judge (抱拳礼) before and after their routine, and stay inside the boundary lines.",
  },
];

export default function GuidePage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--wp-color-vermilion)]">
        Guide · 武术入门指南
      </p>
      <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-[var(--wp-color-ink)] sm:text-4xl">
        New to Singapore Wushu? Start here.
      </h1>
      <p className="mt-3 max-w-2xl text-base leading-relaxed text-[var(--wp-color-slate)]">
        Whether your child just joined Primary School Wushu CCA or you&apos;re
        following your first National School Games, this guide explains how the
        progression pathway, styles, competitions, and scoring fit together.
      </p>

      {/* Quick anchor navigation */}
      <nav
        aria-label="Guide sections"
        className="mt-6 flex flex-wrap gap-2 border-y border-[var(--wp-color-veil)] py-3.5 text-xs font-semibold"
      >
        {[
          ["#pathway", "Progression Pathway"],
          ["#styles", "Styles & Weapons"],
          ["#competitions", "SG Competitions"],
          ["#scoring", "Taolu Scoring"],
          ["#prep", "Parent Prep Checklist"],
        ].map(([href, label]) => (
          <a
            key={href}
            href={href}
            className="rounded-full border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] px-3.5 py-1.5 text-[var(--wp-color-ink)] transition-colors hover:border-[var(--wp-color-vermilion)]/50 hover:text-[var(--wp-color-vermilion)]"
          >
            {label}
          </a>
        ))}
      </nav>

      {/* 1. Progression Pathway */}
      <section id="pathway" className="mt-10 scroll-mt-20">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 className="text-2xl font-extrabold tracking-tight text-[var(--wp-color-ink)]">
              1. The Wushu Progression Pathway
            </h2>
            <p className="mt-1 text-sm text-[var(--wp-color-slate)]">
              Unlike belt-rank martial arts, competitive Wushu progression is
              measured by the <strong>routine tier</strong> you master and the{" "}
              <strong>division</strong> you compete in.
            </p>
          </div>
        </div>

        <ol className="mt-6 grid gap-4 md:grid-cols-2">
          {PATHWAY_STAGES.map((s) => (
            <li
              key={s.step}
              className="flex flex-col rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] p-5 shadow-[var(--wp-shadow-sm)]"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-[var(--wp-color-vermilion)] font-display text-xs font-extrabold text-white">
                  {s.step}
                </span>
                <span className="rounded-md bg-[var(--wp-color-canvas)] px-2.5 py-0.5 text-xs font-medium text-[var(--wp-color-slate)]">
                  {s.age}
                </span>
              </div>
              <h3 className="mt-3 font-bold text-[var(--wp-color-ink)]">
                {s.tier}
              </h3>
              <p className="text-xs text-[var(--wp-color-slate)]">{s.zh}</p>
              <p className="mt-2.5 text-sm leading-relaxed text-[var(--wp-color-slate)]">
                {s.desc}
              </p>
              <p className="mt-auto pt-3 text-xs font-semibold text-[var(--wp-color-jade)]">
                Judging focus: {s.scoring}
              </p>
            </li>
          ))}
        </ol>
      </section>

      {/* 2. Styles & Weapons */}
      <section id="styles" className="mt-12 scroll-mt-20">
        <h2 className="text-2xl font-extrabold tracking-tight text-[var(--wp-color-ink)]">
          2. Styles &amp; Weapons Cheat Sheet
        </h2>
        <p className="mt-1 text-sm text-[var(--wp-color-slate)]">
          Competitive Taolu is organized into barehand forms, short weapons, and
          long weapons — plus choreographed sparring (<em>Duilian</em> · 对练)
          and school team routines (<em>Group</em> · 集体).
        </p>

        <div className="mt-5 grid gap-4 md:grid-cols-3">
          {DISCIPLINE_FAMILIES.map((fam) => (
            <div
              key={fam.group}
              className="rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] p-5 shadow-[var(--wp-shadow-sm)]"
            >
              <h3 className="font-bold text-[var(--wp-color-ink)]">
                {fam.group}
              </h3>
              <ul className="mt-3 space-y-3">
                {fam.items.map((item) => (
                  <li
                    key={item.en}
                    className="border-t border-[var(--wp-color-veil)] pt-2.5 first:border-t-0 first:pt-0"
                  >
                    <p className="text-sm font-semibold text-[var(--wp-color-ink)]">
                      {item.en}{" "}
                      <span className="font-normal text-[var(--wp-color-slate)]">
                        {item.zh}
                      </span>
                    </p>
                    <p className="mt-0.5 text-xs leading-relaxed text-[var(--wp-color-slate)]">
                      {item.note}
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {/* 3. Singapore Competitions */}
      <section id="competitions" className="mt-12 scroll-mt-20">
        <h2 className="text-2xl font-extrabold tracking-tight text-[var(--wp-color-ink)]">
          3. Key Competitions in Singapore
        </h2>
        <p className="mt-1 text-sm text-[var(--wp-color-slate)]">
          Many youth athletes represent their <strong>MOE School</strong> in
          March–April (NSG) and an <strong>external club or academy</strong> in
          July and November.
        </p>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          {COMPETITIONS_SG.map((c) => (
            <div
              key={c.name}
              className="rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] p-5 shadow-[var(--wp-shadow-sm)]"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-bold text-[var(--wp-color-ink)]">
                  {c.name}
                </h3>
                <span className="shrink-0 rounded-full bg-[var(--wp-color-vermilion-mist)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--wp-color-vermilion-deep)]">
                  {c.window}
                </span>
              </div>
              <p className="mt-0.5 text-xs font-medium text-[var(--wp-color-jade)]">
                {c.organiser}
              </p>
              <p className="mt-2 text-sm leading-relaxed text-[var(--wp-color-slate)]">
                {c.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 4. Scoring Summary + Link to Deep Dive */}
      <section id="scoring" className="mt-12 scroll-mt-20">
        <div className="rounded-[var(--wp-radius-xl)] border border-[var(--wp-color-veil)] border-l-4 border-l-[var(--wp-color-vermilion)] bg-[var(--wp-color-card)] p-6 shadow-[var(--wp-shadow-sm)]">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--wp-color-vermilion)]">
                4. Taolu Scoring · 评分标准
              </p>
              <h2 className="mt-1 text-xl font-extrabold text-[var(--wp-color-ink)]">
                How routines are scored out of 10.000
              </h2>
              <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-[var(--wp-color-slate)]">
                International and Optional routines combine{" "}
                <strong>Group A</strong> (5.000 Quality of Movement),{" "}
                <strong>Group B</strong> (3.000 Overall Performance), and{" "}
                <strong>Group C</strong> (2.000 Difficulty / Nandu), minus any
                time or boundary deductions.
              </p>
            </div>
            <Link
              href="/how-scoring-works"
              className="shrink-0 rounded-lg bg-[var(--wp-color-ink)] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[var(--wp-color-vermilion)]"
            >
              Read full scoring guide →
            </Link>
          </div>
        </div>
      </section>

      {/* 5. First Competition & Parent Prep */}
      <section id="prep" className="mt-12 scroll-mt-20">
        <h2 className="text-2xl font-extrabold tracking-tight text-[var(--wp-color-ink)]">
          5. First Competition &amp; Parent Prep
        </h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          {PARENT_CHECKLIST.map((item) => (
            <div
              key={item.title}
              className="rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] p-5 shadow-[var(--wp-shadow-sm)]"
            >
              <h3 className="font-bold text-[var(--wp-color-ink)]">
                {item.title}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[var(--wp-color-slate)]">
                {item.body}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Bottom CTA */}
      <div className="mt-12 flex flex-wrap gap-3 border-t border-[var(--wp-color-veil)] pt-8">
        <Link
          href="/competitions"
          className="rounded-lg bg-[var(--wp-color-vermilion)] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[var(--wp-color-vermilion-deep)]"
        >
          Browse competition results
        </Link>
        <Link
          href="/clubs"
          className="rounded-lg border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] px-4 py-2.5 text-sm font-semibold text-[var(--wp-color-ink)] hover:bg-white"
        >
          Explore schools &amp; clubs
        </Link>
        <Link
          href="/athletes"
          className="rounded-lg border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] px-4 py-2.5 text-sm font-semibold text-[var(--wp-color-ink)] hover:bg-white"
        >
          Find an athlete
        </Link>
      </div>
    </div>
  );
}
