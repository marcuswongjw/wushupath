import {
  pgTable,
  uuid,
  text,
  integer,
  numeric,
  boolean,
  timestamp,
  date,
  jsonb,
  pgEnum,
  uniqueIndex,
  index,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

// ============================================================================
// Enums
// ============================================================================

export const userRoleEnum = pgEnum("user_role", [
  "athlete",
  "parent",
  "coach",
  "superadmin",
]);

export const orgTypeEnum = pgEnum("org_type", [
  "moe_primary",
  "moe_secondary",
  "moe_jc_ci",
  "tertiary",
  "private_academy",
  "community_club",
  "national_team",
]);

export const disciplineCategoryEnum = pgEnum("discipline_category", [
  "barehand_international",
  "weapon_international",
  "taiji",
  "traditional_barehand",
  "traditional_weapon",
  "duilian",
  "group",
  "sanda",
]);

export const competitionStatusEnum = pgEnum("competition_status", [
  "upcoming",
  "in_progress",
  "provisional",
  "official",
]);

export const genderCategoryEnum = pgEnum("gender_category", [
  "boys",
  "girls",
  "men",
  "women",
  "mixed",
]);

export const resultStatusEnum = pgEnum("result_status", [
  "scored",
  "dns",
  "dnf",
  "dq",
  "withdrawn",
]);

export const claimStatusEnum = pgEnum("claim_status", [
  "pending",
  "approved",
  "rejected",
]);

export const readinessStatusEnum = pgEnum("readiness_status", [
  "learning",
  "polishing",
  "competition_ready",
  "archived",
]);

// ============================================================================
// Tables
// ============================================================================

/**
 * Application user profiles synced with Supabase Auth (`auth.users.id`)
 */
export const profiles = pgTable("profiles", {
  id: uuid("id").primaryKey(),
  email: text("email").notNull().unique(),
  displayName: text("display_name").notNull(),
  role: userRoleEnum("role").notNull().default("athlete"),
  avatarUrl: text("avatar_url"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

/**
 * MOE Schools, Private Academies, and Community Clubs
 */
export const schoolsClubs = pgTable(
  "schools_clubs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    slug: text("slug").notNull().unique(),
    name: text("name").notNull(),
    shortName: text("short_name"),
    chineseName: text("chinese_name"),
    orgType: orgTypeEnum("org_type").notNull(),
    region: text("region"), // e.g. North, South, East, West, Central
    websiteUrl: text("website_url"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("schools_clubs_name_idx").on(table.name)]
);

/**
 * Wushu Disciplines & Routines (e.g. Changquan, 42 Taijiquan, Jianshu)
 */
export const disciplines = pgTable("disciplines", {
  id: uuid("id").defaultRandom().primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(), // e.g. "1st International Changquan"
  chineseName: text("chinese_name"), // e.g. "第一套国际竞赛长拳"
  family: text("family").notNull(), // e.g. "Changquan", "Nanquan", "Taiji", "Jianshu"
  category: disciplineCategoryEnum("category").notNull(),
  hasAbcScoring: boolean("has_abc_scoring").notNull().default(true),
  description: text("description"),
  sortOrder: integer("sort_order").notNull().default(100),
});

/**
 * Canonical Athlete Records (publicly browsable, optionally claimed)
 */
export const athletes = pgTable(
  "athletes",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    handle: text("handle").notNull().unique(), // e.g. "ethan-tan-wei-ming"
    fullName: text("full_name").notNull(),
    chineseName: text("chinese_name"),
    currentSchoolClubId: uuid("current_school_club_id").references(
      () => schoolsClubs.id,
      { onDelete: "set null" }
    ),
    cohortYear: integer("cohort_year"), // birth year for age-group context
    isNationalSquad: boolean("is_national_squad").notNull().default(false),
    claimedByUserId: uuid("claimed_by_user_id").references(() => profiles.id, {
      onDelete: "set null",
    }),
    bio: text("bio"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("athletes_full_name_idx").on(table.fullName),
    index("athletes_school_idx").on(table.currentSchoolClubId),
  ]
);

/**
 * Competitions (NSG Primary, NSG Sec/JC, Pesta Sukan, National Championships)
 */
export const competitions = pgTable(
  "competitions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    slug: text("slug").notNull().unique(),
    name: text("name").notNull(),
    chineseName: text("chinese_name"),
    organiser: text("organiser").notNull(), // e.g. "MOE SPSSC", "MOE SSSC", "SWDLDF"
    year: integer("year").notNull(),
    startDate: date("start_date").notNull(),
    endDate: date("end_date"),
    venue: text("venue"),
    status: competitionStatusEnum("status").notNull().default("upcoming"),
    sourceLabel: text("source_label"), // e.g. "Official NSG PDF"
    sourceUrl: text("source_url"),
    lastImportedAt: timestamp("last_imported_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("competitions_year_idx").on(table.year)]
);

/**
 * Specific Events inside a Competition (e.g. "C-Div Boys 1st Int. Changquan")
 */
export const events = pgTable(
  "events",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    competitionId: uuid("competition_id")
      .notNull()
      .references(() => competitions.id, { onDelete: "cascade" }),
    disciplineId: uuid("discipline_id").references(() => disciplines.id, {
      onDelete: "set null",
    }),
    slug: text("slug").notNull(),
    name: text("name").notNull(),
    division: text("division").notNull(), // e.g. "Primary Junior", "C Division", "Open"
    gender: genderCategoryEnum("gender").notNull(),
    scheduledDate: date("scheduled_date"),
    sessionLabel: text("session_label"), // e.g. "Day 2 · Morning"
    entryCount: integer("entry_count").notNull().default(0),
  },
  (table) => [
    uniqueIndex("events_comp_slug_uidx").on(table.competitionId, table.slug),
    index("events_competition_idx").on(table.competitionId),
  ]
);

/**
 * Competition Results with Taolu A/B/C Scoring Breakdown
 */
export const results = pgTable(
  "results",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    eventId: uuid("event_id")
      .notNull()
      .references(() => events.id, { onDelete: "cascade" }),
    athleteId: uuid("athlete_id")
      .notNull()
      .references(() => athletes.id, { onDelete: "cascade" }),
    schoolClubId: uuid("school_club_id").references(() => schoolsClubs.id, {
      onDelete: "set null",
    }),
    startOrder: integer("start_order"),
    rank: integer("rank"),
    medal: text("medal"), // "gold" | "silver" | "bronze" | null
    status: resultStatusEnum("status").notNull().default("scored"),

    // Taolu A/B/C Scoring (precision 5, scale 3 -> e.g. 9.450, 4.900)
    scoreA: numeric("score_a", { precision: 5, scale: 3 }), // Quality of movement (max 5.000)
    scoreB: numeric("score_b", { precision: 5, scale: 3 }), // Overall performance (max 3.000)
    scoreC: numeric("score_c", { precision: 5, scale: 3 }), // Difficulty / Nandu (max 2.000)
    deduction: numeric("deduction", { precision: 5, scale: 3 }),
    finalScore: numeric("final_score", { precision: 6, scale: 3 }),

    rawAthleteName: text("raw_athlete_name"), // Preserved from PDF import for audit
    rawSchoolName: text("raw_school_name"),
    notes: text("notes"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("results_event_athlete_uidx").on(table.eventId, table.athleteId),
    index("results_athlete_idx").on(table.athleteId),
    index("results_school_idx").on(table.schoolClubId),
  ]
);

/**
 * Profile Claim Requests (Athlete or Parent verifying ownership of a canonical profile)
 */
export const profileClaims = pgTable("profile_claims", {
  id: uuid("id").defaultRandom().primaryKey(),
  athleteId: uuid("athlete_id")
    .notNull()
    .references(() => athletes.id, { onDelete: "cascade" }),
  requesterUserId: uuid("requester_user_id")
    .notNull()
    .references(() => profiles.id, { onDelete: "cascade" }),
  relationship: text("relationship").notNull(), // "self" | "parent" | "coach"
  verificationNote: text("verification_note"),
  status: claimStatusEnum("status").notNull().default("pending"),
  reviewedByUserId: uuid("reviewed_by_user_id").references(() => profiles.id, {
    onDelete: "set null",
  }),
  reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

/**
 * Private Athlete Logbook Entries (Routine progress, Nandu checklist, video links, debriefs)
 */
export const logbookEntries = pgTable(
  "logbook_entries",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    athleteId: uuid("athlete_id")
      .notNull()
      .references(() => athletes.id, { onDelete: "cascade" }),
    authorUserId: uuid("author_user_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    disciplineId: uuid("discipline_id").references(() => disciplines.id, {
      onDelete: "set null",
    }),
    resultId: uuid("result_id").references(() => results.id, {
      onDelete: "set null",
    }),
    entryDate: date("entry_date").notNull(),
    title: text("title").notNull(),
    readiness: readinessStatusEnum("readiness").notNull().default("learning"),
    nanduChecklist: jsonb("nandu_checklist").$type<
      Array<{ code: string; name: string; landed: boolean }>
    >(),
    videoUrl: text("video_url"),
    notes: text("notes"),
    isSharedWithParent: boolean("is_shared_with_parent").notNull().default(true),
    isSharedWithCoach: boolean("is_shared_with_coach").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("logbook_athlete_idx").on(table.athleteId)]
);

/**
 * Parent-Athlete & Coach-Squad Connections
 */
export const familyConnections = pgTable(
  "family_connections",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    parentUserId: uuid("parent_user_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    athleteId: uuid("athlete_id")
      .notNull()
      .references(() => athletes.id, { onDelete: "cascade" }),
    status: claimStatusEnum("status").notNull().default("pending"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("family_parent_athlete_uidx").on(
      table.parentUserId,
      table.athleteId
    ),
  ]
);

export const coachSquadMembers = pgTable(
  "coach_squad_members",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    coachUserId: uuid("coach_user_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    athleteId: uuid("athlete_id")
      .notNull()
      .references(() => athletes.id, { onDelete: "cascade" }),
    schoolClubId: uuid("school_club_id").references(() => schoolsClubs.id, {
      onDelete: "set null",
    }),
    divisionTag: text("division_tag"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("coach_athlete_uidx").on(table.coachUserId, table.athleteId),
  ]
);

// ============================================================================
// Relations
// ============================================================================

export const athletesRelations = relations(athletes, ({ one, many }) => ({
  currentSchoolClub: one(schoolsClubs, {
    fields: [athletes.currentSchoolClubId],
    references: [schoolsClubs.id],
  }),
  results: many(results),
  logbookEntries: many(logbookEntries),
}));

export const competitionsRelations = relations(competitions, ({ many }) => ({
  events: many(events),
}));

export const eventsRelations = relations(events, ({ one, many }) => ({
  competition: one(competitions, {
    fields: [events.competitionId],
    references: [competitions.id],
  }),
  discipline: one(disciplines, {
    fields: [events.disciplineId],
    references: [disciplines.id],
  }),
  results: many(results),
}));

export const resultsRelations = relations(results, ({ one }) => ({
  event: one(events, {
    fields: [results.eventId],
    references: [events.id],
  }),
  athlete: one(athletes, {
    fields: [results.athleteId],
    references: [athletes.id],
  }),
  schoolClub: one(schoolsClubs, {
    fields: [results.schoolClubId],
    references: [schoolsClubs.id],
  }),
}));
