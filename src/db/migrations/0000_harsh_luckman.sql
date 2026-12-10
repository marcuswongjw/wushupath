CREATE TYPE "public"."claim_status" AS ENUM('pending', 'approved', 'rejected');--> statement-breakpoint
CREATE TYPE "public"."competition_status" AS ENUM('upcoming', 'in_progress', 'provisional', 'official');--> statement-breakpoint
CREATE TYPE "public"."discipline_category" AS ENUM('barehand_international', 'weapon_international', 'taiji', 'traditional_barehand', 'traditional_weapon', 'duilian', 'group', 'sanda');--> statement-breakpoint
CREATE TYPE "public"."gender_category" AS ENUM('boys', 'girls', 'men', 'women', 'mixed');--> statement-breakpoint
CREATE TYPE "public"."org_type" AS ENUM('moe_primary', 'moe_secondary', 'moe_jc_ci', 'tertiary', 'private_academy', 'community_club', 'national_team');--> statement-breakpoint
CREATE TYPE "public"."readiness_status" AS ENUM('learning', 'polishing', 'competition_ready', 'archived');--> statement-breakpoint
CREATE TYPE "public"."result_status" AS ENUM('scored', 'dns', 'dnf', 'dq', 'withdrawn');--> statement-breakpoint
CREATE TYPE "public"."user_role" AS ENUM('athlete', 'parent', 'coach', 'superadmin');--> statement-breakpoint
CREATE TABLE "athletes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"handle" text NOT NULL,
	"full_name" text NOT NULL,
	"chinese_name" text,
	"current_school_club_id" uuid,
	"cohort_year" integer,
	"is_national_squad" boolean DEFAULT false NOT NULL,
	"claimed_by_user_id" uuid,
	"bio" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "athletes_handle_unique" UNIQUE("handle")
);
--> statement-breakpoint
CREATE TABLE "coach_squad_members" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"coach_user_id" uuid NOT NULL,
	"athlete_id" uuid NOT NULL,
	"school_club_id" uuid,
	"division_tag" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "competitions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"chinese_name" text,
	"organiser" text NOT NULL,
	"year" integer NOT NULL,
	"start_date" date NOT NULL,
	"end_date" date,
	"venue" text,
	"status" "competition_status" DEFAULT 'upcoming' NOT NULL,
	"source_label" text,
	"source_url" text,
	"last_imported_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "competitions_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "disciplines" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"chinese_name" text,
	"family" text NOT NULL,
	"category" "discipline_category" NOT NULL,
	"has_abc_scoring" boolean DEFAULT true NOT NULL,
	"description" text,
	"sort_order" integer DEFAULT 100 NOT NULL,
	CONSTRAINT "disciplines_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"competition_id" uuid NOT NULL,
	"discipline_id" uuid,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"division" text NOT NULL,
	"gender" "gender_category" NOT NULL,
	"scheduled_date" date,
	"session_label" text,
	"entry_count" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "family_connections" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"parent_user_id" uuid NOT NULL,
	"athlete_id" uuid NOT NULL,
	"status" "claim_status" DEFAULT 'pending' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "logbook_entries" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"athlete_id" uuid NOT NULL,
	"author_user_id" uuid NOT NULL,
	"discipline_id" uuid,
	"result_id" uuid,
	"entry_date" date NOT NULL,
	"title" text NOT NULL,
	"readiness" "readiness_status" DEFAULT 'learning' NOT NULL,
	"nandu_checklist" jsonb,
	"video_url" text,
	"notes" text,
	"is_shared_with_parent" boolean DEFAULT true NOT NULL,
	"is_shared_with_coach" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "profile_claims" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"athlete_id" uuid NOT NULL,
	"requester_user_id" uuid NOT NULL,
	"relationship" text NOT NULL,
	"verification_note" text,
	"status" "claim_status" DEFAULT 'pending' NOT NULL,
	"reviewed_by_user_id" uuid,
	"reviewed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "profiles" (
	"id" uuid PRIMARY KEY NOT NULL,
	"email" text NOT NULL,
	"display_name" text NOT NULL,
	"role" "user_role" DEFAULT 'athlete' NOT NULL,
	"avatar_url" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "profiles_email_unique" UNIQUE("email")
);
--> statement-breakpoint
CREATE TABLE "results" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"event_id" uuid NOT NULL,
	"athlete_id" uuid NOT NULL,
	"school_club_id" uuid,
	"start_order" integer,
	"rank" integer,
	"medal" text,
	"status" "result_status" DEFAULT 'scored' NOT NULL,
	"score_a" numeric(5, 3),
	"score_b" numeric(5, 3),
	"score_c" numeric(5, 3),
	"deduction" numeric(5, 3),
	"final_score" numeric(6, 3),
	"raw_athlete_name" text,
	"raw_school_name" text,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "schools_clubs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"short_name" text,
	"chinese_name" text,
	"org_type" "org_type" NOT NULL,
	"region" text,
	"website_url" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "schools_clubs_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
ALTER TABLE "athletes" ADD CONSTRAINT "athletes_current_school_club_id_schools_clubs_id_fk" FOREIGN KEY ("current_school_club_id") REFERENCES "public"."schools_clubs"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "athletes" ADD CONSTRAINT "athletes_claimed_by_user_id_profiles_id_fk" FOREIGN KEY ("claimed_by_user_id") REFERENCES "public"."profiles"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "coach_squad_members" ADD CONSTRAINT "coach_squad_members_coach_user_id_profiles_id_fk" FOREIGN KEY ("coach_user_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "coach_squad_members" ADD CONSTRAINT "coach_squad_members_athlete_id_athletes_id_fk" FOREIGN KEY ("athlete_id") REFERENCES "public"."athletes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "coach_squad_members" ADD CONSTRAINT "coach_squad_members_school_club_id_schools_clubs_id_fk" FOREIGN KEY ("school_club_id") REFERENCES "public"."schools_clubs"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "events" ADD CONSTRAINT "events_competition_id_competitions_id_fk" FOREIGN KEY ("competition_id") REFERENCES "public"."competitions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "events" ADD CONSTRAINT "events_discipline_id_disciplines_id_fk" FOREIGN KEY ("discipline_id") REFERENCES "public"."disciplines"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "family_connections" ADD CONSTRAINT "family_connections_parent_user_id_profiles_id_fk" FOREIGN KEY ("parent_user_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "family_connections" ADD CONSTRAINT "family_connections_athlete_id_athletes_id_fk" FOREIGN KEY ("athlete_id") REFERENCES "public"."athletes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "logbook_entries" ADD CONSTRAINT "logbook_entries_athlete_id_athletes_id_fk" FOREIGN KEY ("athlete_id") REFERENCES "public"."athletes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "logbook_entries" ADD CONSTRAINT "logbook_entries_author_user_id_profiles_id_fk" FOREIGN KEY ("author_user_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "logbook_entries" ADD CONSTRAINT "logbook_entries_discipline_id_disciplines_id_fk" FOREIGN KEY ("discipline_id") REFERENCES "public"."disciplines"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "logbook_entries" ADD CONSTRAINT "logbook_entries_result_id_results_id_fk" FOREIGN KEY ("result_id") REFERENCES "public"."results"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "profile_claims" ADD CONSTRAINT "profile_claims_athlete_id_athletes_id_fk" FOREIGN KEY ("athlete_id") REFERENCES "public"."athletes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "profile_claims" ADD CONSTRAINT "profile_claims_requester_user_id_profiles_id_fk" FOREIGN KEY ("requester_user_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "profile_claims" ADD CONSTRAINT "profile_claims_reviewed_by_user_id_profiles_id_fk" FOREIGN KEY ("reviewed_by_user_id") REFERENCES "public"."profiles"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "results" ADD CONSTRAINT "results_event_id_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "results" ADD CONSTRAINT "results_athlete_id_athletes_id_fk" FOREIGN KEY ("athlete_id") REFERENCES "public"."athletes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "results" ADD CONSTRAINT "results_school_club_id_schools_clubs_id_fk" FOREIGN KEY ("school_club_id") REFERENCES "public"."schools_clubs"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "athletes_full_name_idx" ON "athletes" USING btree ("full_name");--> statement-breakpoint
CREATE INDEX "athletes_school_idx" ON "athletes" USING btree ("current_school_club_id");--> statement-breakpoint
CREATE UNIQUE INDEX "coach_athlete_uidx" ON "coach_squad_members" USING btree ("coach_user_id","athlete_id");--> statement-breakpoint
CREATE INDEX "competitions_year_idx" ON "competitions" USING btree ("year");--> statement-breakpoint
CREATE UNIQUE INDEX "events_comp_slug_uidx" ON "events" USING btree ("competition_id","slug");--> statement-breakpoint
CREATE INDEX "events_competition_idx" ON "events" USING btree ("competition_id");--> statement-breakpoint
CREATE UNIQUE INDEX "family_parent_athlete_uidx" ON "family_connections" USING btree ("parent_user_id","athlete_id");--> statement-breakpoint
CREATE INDEX "logbook_athlete_idx" ON "logbook_entries" USING btree ("athlete_id");--> statement-breakpoint
CREATE UNIQUE INDEX "results_event_athlete_uidx" ON "results" USING btree ("event_id","athlete_id");--> statement-breakpoint
CREATE INDEX "results_athlete_idx" ON "results" USING btree ("athlete_id");--> statement-breakpoint
CREATE INDEX "results_school_idx" ON "results" USING btree ("school_club_id");--> statement-breakpoint
CREATE INDEX "schools_clubs_name_idx" ON "schools_clubs" USING btree ("name");