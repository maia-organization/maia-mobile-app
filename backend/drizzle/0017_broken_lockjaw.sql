CREATE TABLE "race_goals" (
	"user_id" uuid PRIMARY KEY NOT NULL,
	"name" varchar(128) NOT NULL,
	"distance" real NOT NULL,
	"race_date" date NOT NULL,
	"target_time" integer,
	"available_days" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "sessions" ADD COLUMN "steps" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "sessions" ADD COLUMN "step_results" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "race_goals" ADD CONSTRAINT "race_goals_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;