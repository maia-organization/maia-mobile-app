CREATE TABLE "mood_entries" (
	"user_id" uuid NOT NULL,
	"recorded_on" date NOT NULL,
	"mood" integer NOT NULL,
	CONSTRAINT "mood_entries_user_id_recorded_on_pk" PRIMARY KEY("user_id","recorded_on")
);
--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "period_length" integer;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "cycle_regularity" varchar(16);--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "cycle_consent_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "cycle_consent_version" integer;--> statement-breakpoint
ALTER TABLE "mood_entries" ADD CONSTRAINT "mood_entries_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;