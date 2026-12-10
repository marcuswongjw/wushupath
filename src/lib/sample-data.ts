export interface SampleResult {
  id: string;
  rank: number;
  athleteHandle: string;
  athleteName: string;
  chineseName?: string;
  schoolSlug: string;
  schoolName: string;
  schoolShort: string;
  medal?: "gold" | "silver" | "bronze";
  scoreA: string;
  scoreB: string;
  scoreC: string;
  deduction: string;
  finalScore: string;
  status: "scored" | "dns" | "dq";
}

export interface SampleEvent {
  slug: string;
  name: string;
  chineseName: string;
  division: string;
  gender: "Boys" | "Girls" | "Men" | "Women";
  disciplineFamily: string;
  scheduledDate: string;
  sessionLabel: string;
  entryCount: number;
  results: SampleResult[];
}

export interface SampleCompetition {
  slug: string;
  name: string;
  chineseName: string;
  organiser: string;
  year: number;
  dateRange: string;
  venue: string;
  status: "official" | "provisional" | "upcoming";
  sourceLabel: string;
  totalEntries: number;
  eventCount: number;
  events: SampleEvent[];
}

export interface SampleAthlete {
  handle: string;
  fullName: string;
  chineseName: string;
  schoolName: string;
  schoolType: string;
  cohort: string;
  isNationalSquad: boolean;
  claimed: boolean;
  primaryDisciplines: string[];
  personalBests: Array<{
    discipline: string;
    chineseName: string;
    score: string;
    competition: string;
    year: number;
  }>;
  history: Array<{
    year: number;
    competitionSlug: string;
    competitionName: string;
    eventName: string;
    division: string;
    rank: number;
    medal?: "gold" | "silver" | "bronze";
    scoreA: string;
    scoreB: string;
    scoreC: string;
    finalScore: string;
  }>;
}

export const SAMPLE_COMPETITIONS: SampleCompetition[] = [
  {
    slug: "2026-nsg-sec-jc",
    name: "2026 National School Games (Sec / JC / CI)",
    chineseName: "2026年全国校际武术锦标赛（中学/初院）",
    organiser: "MOE SSSC",
    year: 2026,
    dateRange: "06 Apr – 30 Apr 2026",
    venue: "Toa Payoh Sports Hall",
    status: "official",
    sourceLabel: "Official NSG Result Sheet",
    totalEntries: 1473,
    eventCount: 42,
    events: [
      {
        slug: "c-div-boys-1st-int-changquan",
        name: "C-Div Boys 1st Int. Changquan",
        chineseName: "丙组男子第一套国际竞赛长拳",
        division: "C Division",
        gender: "Boys",
        disciplineFamily: "Changquan",
        scheduledDate: "14 Apr 2026",
        sessionLabel: "Day 4 · Morning",
        entryCount: 38,
        results: [
          {
            id: "r1",
            rank: 1,
            athleteHandle: "ethan-tan-wei-ming",
            athleteName: "Ethan Tan Wei Ming",
            chineseName: "陈伟明",
            schoolSlug: "raffles-institution",
            schoolName: "Raffles Institution",
            schoolShort: "RI",
            medal: "gold",
            scoreA: "4.900",
            scoreB: "2.620",
            scoreC: "2.000",
            deduction: "0.000",
            finalScore: "9.520",
            status: "scored",
          },
          {
            id: "r2",
            rank: 2,
            athleteHandle: "marcus-lim-jun-jie",
            athleteName: "Marcus Lim Jun Jie",
            chineseName: "林俊杰",
            schoolSlug: "hwa-chong-institution",
            schoolName: "Hwa Chong Institution",
            schoolShort: "HCI",
            medal: "silver",
            scoreA: "4.850",
            scoreB: "2.560",
            scoreC: "2.000",
            deduction: "0.000",
            finalScore: "9.410",
            status: "scored",
          },
          {
            id: "r3",
            rank: 3,
            athleteHandle: "jayden-ng-zi-xuan",
            athleteName: "Jayden Ng Zi Xuan",
            chineseName: "黄子轩",
            schoolSlug: "singapore-sports-school",
            schoolName: "Singapore Sports School",
            schoolShort: "SSP",
            medal: "bronze",
            scoreA: "4.800",
            scoreB: "2.540",
            scoreC: "2.000",
            deduction: "0.000",
            finalScore: "9.340",
            status: "scored",
          },
          {
            id: "r4",
            rank: 4,
            athleteHandle: "lucas-chua-kai-en",
            athleteName: "Lucas Chua Kai En",
            chineseName: "蔡凯恩",
            schoolSlug: "chung-cheng-high-main",
            schoolName: "Chung Cheng High School (Main)",
            schoolShort: "CCHM",
            scoreA: "4.750",
            scoreB: "2.480",
            scoreC: "1.900",
            deduction: "0.000",
            finalScore: "9.130",
            status: "scored",
          },
          {
            id: "r5",
            rank: 5,
            athleteHandle: "ryan-koh-yu-hang",
            athleteName: "Ryan Koh Yu Hang",
            chineseName: "许宇航",
            schoolSlug: "anglo-chinese-school-indep",
            schoolName: "Anglo-Chinese School (Independent)",
            schoolShort: "ACS(I)",
            scoreA: "4.700",
            scoreB: "2.420",
            scoreC: "1.900",
            deduction: "0.100",
            finalScore: "8.920",
            status: "scored",
          },
        ],
      },
      {
        slug: "b-div-girls-42-taijiquan",
        name: "B-Div Girls 42-Form Taijiquan",
        chineseName: "乙组女子42式太极拳",
        division: "B Division",
        gender: "Girls",
        disciplineFamily: "Taijiquan",
        scheduledDate: "16 Apr 2026",
        sessionLabel: "Day 6 · Afternoon",
        entryCount: 29,
        results: [
          {
            id: "r6",
            rank: 1,
            athleteHandle: "chloe-yeo-xin-yi",
            athleteName: "Chloe Yeo Xin Yi",
            chineseName: "杨欣怡",
            schoolSlug: "nanyang-girls-high",
            schoolName: "Nanyang Girls' High School",
            schoolShort: "NYGH",
            medal: "gold",
            scoreA: "4.900",
            scoreB: "2.580",
            scoreC: "2.000",
            deduction: "0.000",
            finalScore: "9.480",
            status: "scored",
          },
          {
            id: "r7",
            rank: 2,
            athleteHandle: "sophia-wong-jia-hui",
            athleteName: "Sophia Wong Jia Hui",
            chineseName: "黄嘉慧",
            schoolSlug: "raffles-girls-school",
            schoolName: "Raffles Girls' School",
            schoolShort: "RGS",
            medal: "silver",
            scoreA: "4.850",
            scoreB: "2.510",
            scoreC: "2.000",
            deduction: "0.000",
            finalScore: "9.360",
            status: "scored",
          },
          {
            id: "r8",
            rank: 3,
            athleteHandle: "audrey-teoh-mei-qi",
            athleteName: "Audrey Teoh Mei Qi",
            chineseName: "张美琪",
            schoolSlug: "singapore-sports-school",
            schoolName: "Singapore Sports School",
            schoolShort: "SSP",
            medal: "bronze",
            scoreA: "4.800",
            scoreB: "2.490",
            scoreC: "1.950",
            deduction: "0.000",
            finalScore: "9.240",
            status: "scored",
          },
        ],
      },
    ],
  },
  {
    slug: "2026-nsg-primary",
    name: "2026 National School Games (Primary)",
    chineseName: "2026年全国校际武术锦标赛（小学）",
    organiser: "MOE SPSSC",
    year: 2026,
    dateRange: "30 Mar – 29 Apr 2026",
    venue: "Toa Payoh Sports Hall",
    status: "official",
    sourceLabel: "Official SPSSC PDF",
    totalEntries: 1790,
    eventCount: 48,
    events: [
      {
        slug: "junior-boys-5-duan-changquan",
        name: "Junior Boys 5-Duan Changquan",
        chineseName: "初级组男子五段长拳",
        division: "Primary Junior",
        gender: "Boys",
        disciplineFamily: "Changquan",
        scheduledDate: "02 Apr 2026",
        sessionLabel: "Day 3 · Morning",
        entryCount: 64,
        results: [
          {
            id: "p1",
            rank: 1,
            athleteHandle: "aiden-lee-zhihao",
            athleteName: "Aiden Lee Zhi Hao",
            chineseName: "李志豪",
            schoolSlug: "tao-nan-school",
            schoolName: "Tao Nan School",
            schoolShort: "TNS",
            medal: "gold",
            scoreA: "4.800",
            scoreB: "2.450",
            scoreC: "1.800",
            deduction: "0.000",
            finalScore: "9.050",
            status: "scored",
          },
          {
            id: "p2",
            rank: 2,
            athleteHandle: "caleb-ong-yu-ze",
            athleteName: "Caleb Ong Yu Ze",
            chineseName: "王宇泽",
            schoolSlug: "nanyang-primary",
            schoolName: "Nanyang Primary School",
            schoolShort: "NYPS",
            medal: "silver",
            scoreA: "4.750",
            scoreB: "2.410",
            scoreC: "1.800",
            deduction: "0.000",
            finalScore: "8.960",
            status: "scored",
          },
        ],
      },
    ],
  },
  {
    slug: "2025-national-wushu-championships",
    name: "2025 National Wushu Championships",
    chineseName: "2025年新加坡全国武术锦标赛",
    organiser: "SWDLDF",
    year: 2025,
    dateRange: "22 Nov – 24 Nov 2025",
    venue: "OCBC Arena Hall 2",
    status: "official",
    sourceLabel: "SWDLDF Official Results",
    totalEntries: 1276,
    eventCount: 56,
    events: [],
  },
  {
    slug: "2025-pesta-sukan",
    name: "2025 Pesta Sukan Wushu Championships",
    chineseName: "2025年Pesta Sukan全国武术赛",
    organiser: "SportSG & SWDLDF",
    year: 2025,
    dateRange: "12 Jul – 15 Jul 2025",
    venue: "Heartbeat@Bedok",
    status: "official",
    sourceLabel: "Imported from SWDLDF PDF",
    totalEntries: 1329,
    eventCount: 44,
    events: [],
  },
];

export const SAMPLE_ATHLETES: SampleAthlete[] = [
  {
    handle: "ethan-tan-wei-ming",
    fullName: "Ethan Tan Wei Ming",
    chineseName: "陈伟明",
    schoolName: "Raffles Institution",
    schoolType: "MOE Secondary · C Division",
    cohort: "2012",
    isNationalSquad: true,
    claimed: true,
    primaryDisciplines: ["Changquan · 长拳", "Jianshu · 剑术", "Qiangshu · 枪术"],
    personalBests: [
      {
        discipline: "1st Int. Changquan",
        chineseName: "第一套国际长拳",
        score: "9.520",
        competition: "2026 NSG Sec/JC",
        year: 2026,
      },
      {
        discipline: "1st Int. Jianshu",
        chineseName: "第一套国际剑术",
        score: "9.460",
        competition: "2025 National Wushu Champs",
        year: 2025,
      },
      {
        discipline: "1st Int. Qiangshu",
        chineseName: "第一套国际枪术",
        score: "9.380",
        competition: "2025 Pesta Sukan",
        year: 2025,
      },
    ],
    history: [
      {
        year: 2026,
        competitionSlug: "2026-nsg-sec-jc",
        competitionName: "2026 National School Games (Sec / JC)",
        eventName: "C-Div Boys 1st Int. Changquan",
        division: "C Division",
        rank: 1,
        medal: "gold",
        scoreA: "4.900",
        scoreB: "2.620",
        scoreC: "2.000",
        finalScore: "9.520",
      },
      {
        year: 2025,
        competitionSlug: "2025-national-wushu-championships",
        competitionName: "2025 National Wushu Championships",
        eventName: "Youth Boys Jianshu (Group B)",
        division: "Youth B",
        rank: 2,
        medal: "silver",
        scoreA: "4.850",
        scoreB: "2.610",
        scoreC: "2.000",
        finalScore: "9.460",
      },
      {
        year: 2025,
        competitionSlug: "2025-pesta-sukan",
        competitionName: "2025 Pesta Sukan Wushu Championships",
        eventName: "Under-14 Boys Qiangshu",
        division: "U14",
        rank: 1,
        medal: "gold",
        scoreA: "4.800",
        scoreB: "2.580",
        scoreC: "2.000",
        finalScore: "9.380",
      },
      {
        year: 2024,
        competitionSlug: "2026-nsg-primary",
        competitionName: "2024 National School Games (Primary)",
        eventName: "Senior Boys 1st Int. Changquan",
        division: "Primary Senior",
        rank: 1,
        medal: "gold",
        scoreA: "4.850",
        scoreB: "2.490",
        scoreC: "1.950",
        finalScore: "9.290",
      },
    ],
  },
  {
    handle: "chloe-yeo-xin-yi",
    fullName: "Chloe Yeo Xin Yi",
    chineseName: "杨欣怡",
    schoolName: "Nanyang Girls' High School",
    schoolType: "MOE Secondary · B Division",
    cohort: "2010",
    isNationalSquad: true,
    claimed: true,
    primaryDisciplines: ["Taijiquan · 太极拳", "Taijijian · 太极剑"],
    personalBests: [
      {
        discipline: "42-Form Taijiquan",
        chineseName: "42式太极拳",
        score: "9.480",
        competition: "2026 NSG Sec/JC",
        year: 2026,
      },
      {
        discipline: "42-Form Taijijian",
        chineseName: "42式太极剑",
        score: "9.420",
        competition: "2025 National Wushu Champs",
        year: 2025,
      },
    ],
    history: [
      {
        year: 2026,
        competitionSlug: "2026-nsg-sec-jc",
        competitionName: "2026 National School Games (Sec / JC)",
        eventName: "B-Div Girls 42-Form Taijiquan",
        division: "B Division",
        rank: 1,
        medal: "gold",
        scoreA: "4.900",
        scoreB: "2.580",
        scoreC: "2.000",
        finalScore: "9.480",
      },
    ],
  },
  {
    handle: "marcus-lim-jun-jie",
    fullName: "Marcus Lim Jun Jie",
    chineseName: "林俊杰",
    schoolName: "Hwa Chong Institution",
    schoolType: "MOE Secondary · C Division",
    cohort: "2012",
    isNationalSquad: false,
    claimed: false,
    primaryDisciplines: ["Changquan · 长拳", "Daoshu · 刀术"],
    personalBests: [
      {
        discipline: "1st Int. Changquan",
        chineseName: "第一套国际长拳",
        score: "9.410",
        competition: "2026 NSG Sec/JC",
        year: 2026,
      },
    ],
    history: [
      {
        year: 2026,
        competitionSlug: "2026-nsg-sec-jc",
        competitionName: "2026 National School Games (Sec / JC)",
        eventName: "C-Div Boys 1st Int. Changquan",
        division: "C Division",
        rank: 2,
        medal: "silver",
        scoreA: "4.850",
        scoreB: "2.560",
        scoreC: "2.000",
        finalScore: "9.410",
      },
    ],
  },
];

export const SCHOOL_STANDINGS_2026 = [
  { school: "Singapore Sports School", short: "SSP", gold: 10, silver: 7, bronze: 5 },
  { school: "Raffles Institution", short: "RI", gold: 6, silver: 4, bronze: 3 },
  { school: "Hwa Chong Institution", short: "HCI", gold: 5, silver: 6, bronze: 4 },
  { school: "Nanyang Girls' High School", short: "NYGH", gold: 5, silver: 3, bronze: 4 },
  { school: "Chung Cheng High School (Main)", short: "CCHM", gold: 3, silver: 4, bronze: 6 },
];
