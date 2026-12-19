ALTER TABLE "community_posts" ADD COLUMN "include_route" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "sessions" ADD COLUMN "pre_feedback" jsonb;--> statement-breakpoint
ALTER TABLE "sessions" ADD COLUMN "pre_adapted" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "sessions" ADD COLUMN "route" jsonb;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "running_preferences" jsonb;