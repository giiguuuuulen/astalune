CREATE TABLE "dream_scenes" (
	"id" serial PRIMARY KEY NOT NULL,
	"dream_id" text NOT NULL,
	"version" integer NOT NULL,
	"scene" jsonb NOT NULL,
	"model" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "dream_scenes_version_uq" UNIQUE("dream_id","version")
);
--> statement-breakpoint
CREATE TABLE "dreams" (
	"id" text PRIMARY KEY NOT NULL,
	"owner_hash" text NOT NULL,
	"user_id" text,
	"raw_text" text NOT NULL,
	"language" varchar(2) NOT NULL,
	"mood" text,
	"visibility" text DEFAULT 'private' NOT NULL,
	"status" text DEFAULT 'queued' NOT NULL,
	"error" text,
	"dreamed_at" date NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "dream_scenes" ADD CONSTRAINT "dream_scenes_dream_id_dreams_id_fk" FOREIGN KEY ("dream_id") REFERENCES "public"."dreams"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "dreams_owner_idx" ON "dreams" USING btree ("owner_hash","created_at");--> statement-breakpoint
CREATE INDEX "dreams_public_idx" ON "dreams" USING btree ("visibility","created_at");