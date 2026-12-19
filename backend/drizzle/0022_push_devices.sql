CREATE TABLE "push_devices" (
	"token" varchar(2048) PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"platform" varchar(8) NOT NULL,
	"time_zone" varchar(64) NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"last_sent" date
);
--> statement-breakpoint
ALTER TABLE "push_devices" ADD CONSTRAINT "push_devices_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;