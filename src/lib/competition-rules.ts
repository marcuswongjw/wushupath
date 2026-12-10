export interface AgeGroupRule {
  name: string;
  chinese?: string;
  ages: string;
  birthYears: string;
  routines?: string;
}

export interface CompetitionRuleSet {
  summary: string;
  entryLimit: string;
  scoringSystem: string;
  timeLimits: string[];
  attireNotes?: string;
  ageGroups: AgeGroupRule[];
  traditionalAgeGroups?: AgeGroupRule[];
}

export function getCompetitionRules(
  slug: string,
  year: number
): CompetitionRuleSet | null {
  if (slug.includes("pesta-sukan")) {
    const y = year;
    return {
      summary:
        "Open community Wushu championships organised by SportSG & SWDLDF, featuring both Competitive (Wubuquan, Duan, International) and Traditional Taolu divisions.",
      entryLimit:
        "Max 3 individual events per athlete: 1 barehand + 1 short/double weapon + 1 long/soft weapon. Athletes may mix Competitive and Traditional events using their eligible age group in each.",
      scoringSystem:
        "2005 IWUF Rules for Compulsory/International routines; 2019 IWUF Traditional Rules (Trial) for Traditional routines. Tiered Gold / Silver / Bronze medals awarded per event.",
      timeLimits: [
        "Wubuquan (performed left & right sides) & Duan routines: No time limit",
        "International Changquan / Nanquan / Weapons: ≥ 1 min 20 sec",
        "24-Form Taijiquan: 2–4 min · 42-Form Taijiquan: 5–6 min",
      ],
      attireNotes:
        "Flat-base Wushu shoes & regulation uniform required (−0.2 deduction otherwise). Young Children Wubuquan and Traditional categories also permit a plain monochrome T-shirt (no club/commercial logos) with Wushu lantern pants.",
      ageGroups: [
        {
          name: "Young Children",
          chinese: "幼儿组",
          ages: "7 & below",
          birthYears: `Born ${y - 7} or later`,
          routines: "Wubuquan (left & right)",
        },
        {
          name: "Children",
          chinese: "儿童组",
          ages: "11 & below",
          birthYears: `Born ${y - 11} or later`,
          routines: "Duan & 1st Int. routines",
        },
        {
          name: "Junior",
          chinese: "少年组",
          ages: "12–14 yrs",
          birthYears: `Born ${y - 14}–${y - 12}`,
          routines: "4/5-Duan, 1st Int., 32/42 Taiji",
        },
        {
          name: "Youth",
          chinese: "青年组",
          ages: "15–18 yrs",
          birthYears: `Born ${y - 18}–${y - 15}`,
          routines: "1st & 2nd Int., 42 Taiji",
        },
        {
          name: "Open",
          chinese: "公开组",
          ages: "No age limit",
          birthYears: "All ages",
          routines: "International & 42 Taiji",
        },
        {
          name: "Senior Taiji",
          chinese: "乐龄太极组",
          ages: "55 & above",
          birthYears: `Born ${y - 55} or earlier`,
          routines: "24/32/42 Compulsory Taiji",
        },
      ],
      traditionalAgeGroups: [
        {
          name: "T1 Young Children",
          chinese: "幼儿组",
          ages: "7 & below",
          birthYears: `Born ${y - 7} or later`,
        },
        {
          name: "T2 Children",
          chinese: "儿童组",
          ages: "8–12 yrs",
          birthYears: `Born ${y - 12}–${y - 8}`,
        },
        {
          name: "T3 Teenage",
          chinese: "少年组",
          ages: "13–17 yrs",
          birthYears: `Born ${y - 17}–${y - 13}`,
        },
        {
          name: "T4 Youth",
          chinese: "青年组",
          ages: "18–35 yrs",
          birthYears: `Born ${y - 35}–${y - 18}`,
        },
        {
          name: "T5 Middle-Age",
          chinese: "中年组",
          ages: "36–54 yrs",
          birthYears: `Born ${y - 54}–${y - 36}`,
        },
        {
          name: "T6 Senior",
          chinese: "资深组",
          ages: "55–69 yrs",
          birthYears: `Born ${y - 69}–${y - 55}`,
        },
        {
          name: "T7 Elderly",
          chinese: "耆英组",
          ages: "70 & above",
          birthYears: `Born ${y - 70} or earlier`,
        },
      ],
    };
  }

  if (slug.includes("national-wushu-championships")) {
    const y = year;
    return {
      summary:
        "Singapore's flagship annual Taolu & Sanda championships organised by SWDLDF. Athletes represent clubs, community centres, or schools (grouped into Teams A–Z, max 10 per team).",
      entryLimit:
        "Max 5 events per athlete: 3 individual events + 1 Duilian + 1 Group Event (Jiti). Athletes may compete in their age group and/or higher age groups (never lower).",
      scoringSystem:
        "IWUF Taolu Competition Rules. Open and Youth routines use Optional/3rd International difficulty requirements; Group (Jiti) requires ≥6 athletes (3–4 min).",
      timeLimits: [
        "Children Elementary / Duan routines: No strict time limit",
        "Junior / Youth / Open Individual Taolu: ≥ 1 min 20 sec (Taiji 3–4 min)",
        "Group Event (Jiti): 3–4 min (≥ 6 competitors)",
      ],
      ageGroups: [
        {
          name: "Children (Group C)",
          chinese: "儿童组",
          ages: "11 & below",
          birthYears: `Born ${y - 11} or later`,
          routines: "3-Duan / 4-Duan / Elementary / 24 & 32 Taiji",
        },
        {
          name: "Junior (Group B)",
          chinese: "少年组",
          ages: "12–14 yrs",
          birthYears: `Born ${y - 14}–${y - 12}`,
          routines: "1st Set International & 42-Form Taiji",
        },
        {
          name: "Youth (Group A)",
          chinese: "青年组",
          ages: "15–18 yrs",
          birthYears: `Born ${y - 18}–${y - 15}`,
          routines: "3rd Set International & Duilian",
        },
        {
          name: "Open",
          chinese: "公开组",
          ages: "12 & above",
          birthYears: `Born ${y - 12} or earlier`,
          routines: "Optional (Zixuan) routines & Duilian",
        },
      ],
    };
  }

  if (slug.includes("nsg-primary")) {
    return {
      summary:
        "MOE Singapore Primary Schools Sports Council (SPSSC) National School Games Wushu Championships.",
      entryLimit:
        "Each school may register up to 17 participants per division per gender (max 10 in individual events). Events require ≥3 competitors from 3 schools to count toward Divisional Titles.",
      scoringSystem:
        "2005 IWUF Wushu Competition Rules (adapted for primary school divisions). Individual placings awarded 1st–8th; Achievement Pins awarded to top 50% of non-medallists.",
      timeLimits: [
        "Formulated Routines (3-Duan / 4-Duan / 5-Duan / Elementary): No time limit",
        "24-Style Taijiquan & 32-Style Taijijian: 2–4 min",
        "Group Weapon: 1m30s–3m · Group Taiji: 3–4 min",
      ],
      ageGroups: [
        {
          name: "Junior Division",
          ages: "Primary 3–4",
          birthYears: "Typically ages 9–10",
          routines: "3-Duan (Junior only), 4-Duan, 5-Duan, 1st Int., 24/32 Taiji",
        },
        {
          name: "Senior Division",
          ages: "Primary 5–6",
          birthYears: "Typically ages 11–12",
          routines: "4-Duan, 5-Duan, 1st Int., 24/32/42 Taiji",
        },
      ],
    };
  }

  if (slug.includes("nsg-sec-jc")) {
    return {
      summary:
        "MOE Singapore Schools Sports Council (SSSC) National School Games Wushu Championships for Secondary Schools, Junior Colleges, and Centralised Institutes.",
      entryLimit:
        "Students compete by year of birth in C, B, or A Division representing their MOE school CCA.",
      scoringSystem:
        "2005 IWUF Wushu Competition Rules. Individual and team placings awarded 1st–6th; Divisional Championship Trophy decided by combined Individual & Group points.",
      timeLimits: [
        "Formulated Routines (4-Duan & 5-Duan): No time limit",
        "24-Style Taijiquan & 32-Style Taijijian: 2–4 min",
        "1st / 2nd / 3rd International & Optional routines: Standard IWUF timing",
      ],
      ageGroups: [
        {
          name: "C Division",
          ages: "Secondary 1–2",
          birthYears: "Typically ages 13–14",
          routines: "4/5-Duan, 1st Int., 24/32/42 Taiji",
        },
        {
          name: "B Division",
          ages: "Secondary 3–4/5",
          birthYears: "Typically ages 15–16",
          routines: "1st / 2nd / 3rd Int., Optional",
        },
        {
          name: "A Division",
          ages: "JC / CI",
          birthYears: "Typically ages 17–19",
          routines: "1st / 2nd / 3rd Int., Optional",
        },
      ],
    };
  }

  return null;
}

/**
 * Returns a concise rule note for a specific active event (e.g. exact age cutoff & routine note)
 */
export function getEventRuleHint(
  compSlug: string,
  year: number,
  eventName: string,
  division: string
): string | null {
  const rules = getCompetitionRules(compSlug, year);
  if (!rules) return null;

  const lowName = eventName.toLowerCase();
  const lowDiv = division.toLowerCase();
  const isTraditional = lowName.includes("traditional");

  const list =
    isTraditional && rules.traditionalAgeGroups
      ? rules.traditionalAgeGroups
      : rules.ageGroups;

  const matched = list.find((g) => {
    const gn = g.name.toLowerCase();
    if (lowDiv.includes("young children")) return gn.includes("young children");
    if (lowDiv.includes("children"))
      return gn.includes("children") && !gn.includes("young");
    if (lowDiv.includes("teenage")) return gn.includes("teenage");
    if (lowDiv.includes("middle")) return gn.includes("middle");
    if (lowDiv.includes("elderly")) return gn.includes("elderly");
    if (lowDiv.includes("senior")) return gn.includes("senior");
    if (lowDiv.includes("junior")) return gn.includes("junior");
    if (lowDiv.includes("youth")) return gn.includes("youth");
    if (lowDiv.includes("c division")) return gn.includes("c division");
    if (lowDiv.includes("b division")) return gn.includes("b division");
    if (lowDiv.includes("a division")) return gn.includes("a division");
    if (lowDiv.includes("open")) return gn.includes("open");
    return false;
  });

  const parts: string[] = [];
  if (matched) {
    parts.push(
      `${matched.name}${matched.chinese ? ` (${matched.chinese})` : ""}: ${matched.ages} · ${matched.birthYears}`
    );
  }
  if (lowName.includes("wubuquan")) {
    parts.push(
      "Performed twice (left & right sides), no time limit; monochrome T-shirt + lantern pants permitted"
    );
  } else if (isTraditional) {
    parts.push("IWUF Traditional Rules (2019 Trial)");
  }
  return parts.length > 0 ? parts.join(" · ") : null;
}
