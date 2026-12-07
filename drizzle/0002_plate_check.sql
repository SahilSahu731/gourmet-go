CREATE TABLE "plate_check" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text,
	"image_hash" text NOT NULL,
	"tone" text NOT NULL,
	"thumb" text NOT NULL,
	"result" jsonb NOT NULL,
	"score" smallint NOT NULL,
	"ip_hash" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "plate_check" ADD CONSTRAINT "plate_check_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "plate_check_hash_idx" ON "plate_check" USING btree ("image_hash","tone");--> statement-breakpoint
CREATE INDEX "plate_check_ip_idx" ON "plate_check" USING btree ("ip_hash","created_at");--> statement-breakpoint
CREATE INDEX "plate_check_user_idx" ON "plate_check" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE EXTENSION IF NOT EXISTS pg_trgm;--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "recipe_name_trgm_idx" ON "recipe" USING gin (lower("name") gin_trgm_ops);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "recipe_fts_idx" ON "recipe" USING gin (to_tsvector('english', "name" || ' ' || coalesce("cuisine", '') || ' ' || coalesce("category", '')));--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "recipe_ingredient_key_idx" ON "recipe_ingredient" ("ingredient_key");
