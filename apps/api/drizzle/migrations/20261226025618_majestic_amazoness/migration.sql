CREATE TYPE "match_outcome" AS ENUM('dot', '1', '2', '3', '4', '6', 'wicket', 'wide', 'no_ball');--> statement-breakpoint
CREATE TYPE "match_status" AS ENUM('scheduled', 'live', 'paused', 'completed', 'abandoned');--> statement-breakpoint
CREATE TABLE "balls" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"match_id" varchar(64) NOT NULL,
	"innings_id" uuid NOT NULL,
	"seq" integer NOT NULL,
	"cycle" integer NOT NULL,
	"innings" integer NOT NULL,
	"over_number" integer NOT NULL,
	"ball_number" integer NOT NULL,
	"outcome" "match_outcome" NOT NULL,
	"runs" integer NOT NULL,
	"runs_off_bat" integer NOT NULL,
	"extras" integer NOT NULL,
	"legal" boolean NOT NULL,
	"wicket" boolean NOT NULL,
	"starts_over" boolean NOT NULL,
	"ends_over" boolean NOT NULL,
	"free_hit" boolean NOT NULL,
	"batter_id" varchar(32) NOT NULL,
	"batter_name" varchar(100) NOT NULL,
	"bowler_id" varchar(32) NOT NULL,
	"bowler_name" varchar(100) NOT NULL,
	"scoreboard" jsonb NOT NULL,
	"innings_ended" boolean NOT NULL,
	"match_result" jsonb,
	"commentary" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "balls_match_seq_uq" UNIQUE("match_id","seq")
);
--> statement-breakpoint
CREATE TABLE "innings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"match_id" varchar(64) NOT NULL,
	"cycle" integer NOT NULL,
	"number" integer NOT NULL,
	"batting_team_id" varchar(8) NOT NULL,
	"bowling_team_id" varchar(8) NOT NULL,
	"target" integer,
	"state" jsonb NOT NULL,
	"final_result" jsonb,
	CONSTRAINT "innings_match_cycle_number_uq" UNIQUE("match_id","cycle","number")
);
--> statement-breakpoint
CREATE TABLE "matches" (
	"id" varchar(64) PRIMARY KEY,
	"home_team_id" varchar(8) NOT NULL,
	"away_team_id" varchar(8) NOT NULL,
	"batting_first_team_id" varchar(8) NOT NULL,
	"status" "match_status" DEFAULT 'scheduled'::"match_status" NOT NULL,
	"source" varchar(16) DEFAULT 'admin' NOT NULL,
	"cycle" integer DEFAULT 1 NOT NULL,
	"current_innings" integer DEFAULT 1 NOT NULL,
	"last_seq" integer DEFAULT 0 NOT NULL,
	"ball_duration_ms" integer DEFAULT 2500 NOT NULL,
	"scheduled_at" timestamp with time zone NOT NULL,
	"next_ball_at" timestamp with time zone,
	"pending_outcome" "match_outcome",
	"result" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "balls_innings_over_idx" ON "balls" ("innings_id","over_number");--> statement-breakpoint
CREATE INDEX "matches_due_idx" ON "matches" ("status","next_ball_at");--> statement-breakpoint
CREATE INDEX "matches_schedule_idx" ON "matches" ("status","scheduled_at");--> statement-breakpoint
ALTER TABLE "balls" ADD CONSTRAINT "balls_match_id_matches_id_fkey" FOREIGN KEY ("match_id") REFERENCES "matches"("id");--> statement-breakpoint
ALTER TABLE "balls" ADD CONSTRAINT "balls_innings_id_innings_id_fkey" FOREIGN KEY ("innings_id") REFERENCES "innings"("id");--> statement-breakpoint
ALTER TABLE "innings" ADD CONSTRAINT "innings_match_id_matches_id_fkey" FOREIGN KEY ("match_id") REFERENCES "matches"("id");