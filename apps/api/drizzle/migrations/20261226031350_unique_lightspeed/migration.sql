CREATE TYPE "prediction_bucket" AS ENUM('0-5', '6-10', '11+');--> statement-breakpoint
CREATE TABLE "predictions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"user_id" uuid NOT NULL,
	"match_id" varchar(64) NOT NULL,
	"cycle" integer NOT NULL,
	"innings" integer NOT NULL,
	"over_number" integer NOT NULL,
	"bucket" "prediction_bucket" NOT NULL,
	"points" integer,
	"actual_runs" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "prediction_fan_over_uq" UNIQUE("user_id","match_id","cycle","innings","over_number")
);
--> statement-breakpoint
CREATE INDEX "prediction_match_over_idx" ON "predictions" ("match_id","cycle","innings","over_number");--> statement-breakpoint
ALTER TABLE "predictions" ADD CONSTRAINT "predictions_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id");--> statement-breakpoint
ALTER TABLE "predictions" ADD CONSTRAINT "predictions_match_id_matches_id_fkey" FOREIGN KEY ("match_id") REFERENCES "matches"("id");