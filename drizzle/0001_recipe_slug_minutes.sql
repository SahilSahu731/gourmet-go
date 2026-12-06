ALTER TABLE "recipe" ADD COLUMN "slug" text;--> statement-breakpoint
ALTER TABLE "recipe" ADD COLUMN "minutes" smallint;--> statement-breakpoint
ALTER TABLE "recipe" ADD CONSTRAINT "recipe_slug_unique" UNIQUE("slug");