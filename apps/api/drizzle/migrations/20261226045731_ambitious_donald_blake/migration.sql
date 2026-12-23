CREATE TABLE "ai_jobs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"kind" varchar(24) NOT NULL,
	"match_id" varchar(64) NOT NULL,
	"ball_id" uuid NOT NULL,
	"attempts" integer DEFAULT 0 NOT NULL,
	"available_at" timestamp with time zone DEFAULT now() NOT NULL,
	"done_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "innings_summaries" (
	"innings_id" uuid PRIMARY KEY,
	"match_id" varchar(64) NOT NULL,
	"cycle" integer NOT NULL,
	"innings" integer NOT NULL,
	"highlights" jsonb NOT NULL,
	"source" varchar(12) NOT NULL
);
--> statement-breakpoint
CREATE INDEX "ai_jobs_due_idx" ON "ai_jobs" ("done_at","available_at");--> statement-breakpoint
ALTER TABLE "ai_jobs" ADD CONSTRAINT "ai_jobs_match_id_matches_id_fkey" FOREIGN KEY ("match_id") REFERENCES "matches"("id");--> statement-breakpoint
ALTER TABLE "ai_jobs" ADD CONSTRAINT "ai_jobs_ball_id_balls_id_fkey" FOREIGN KEY ("ball_id") REFERENCES "balls"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "innings_summaries" ADD CONSTRAINT "innings_summaries_match_id_matches_id_fkey" FOREIGN KEY ("match_id") REFERENCES "matches"("id");