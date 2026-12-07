# GourmetGo

**A meal plan built around your goal, recipes with real nutrition, and tools that turn what's in your kitchen into dinner.**

You set your goal once (lose fat, eat better or build muscle). Every day you get a plan that hits your calorie and
protein targets, a week of meals with one combined grocery list, and recipes whose numbers are computed from USDA
data ingredient by ingredient, not guessed.

## Features

- **60-second onboarding** → daily calorie & macro targets (Mifflin-St Jeor, goal-adjusted, with safety floors).
- **Today**: a meal plan that picks recipes to hit each meal's calories and protein, scales portions, respects
  vegan / vegetarian / pescatarian diets, avoids repeats and learns from your ratings. **Swap any meal for one
  you choose**: best fits ranked for that slot, a search, or "surprise me", always rescaled to fit. Plan a meal
  as "eating out" with a calorie budget, or regenerate the day. Calorie and protein rings, macro bars, streak.
- **Week planner** (`/week`): seven days planned in order (each day avoids the ones before it), shuffle any meal,
  and **one grocery list** with every ingredient scaled to your portions, summed across recipes and sorted by
  aisle. Add it all to your shopping list in one tap, or copy it as text.
- **Fridge Raid** (`/fridge`): tick what's in your kitchen and get recipes ranked by how little you'd need to buy.
  Understands varieties and cuts ("onion" covers red onion, "chicken" covers thighs, but not chicken stock).
  Missing ingredients go to your shopping list in one tap. Selections live in the URL, so results are shareable.
- **Nutrition Lab** (`/lab`): paste any ingredient list and see calories, macros and fibre per serving, matched
  line by line to USDA foods, with an energy split, the biggest calorie source and a share link. Runs entirely
  in the browser on the same engine as the recipe pipeline.
- **Progress** (`/progress`): 30-day calorie and protein charts against your targets, a 12-week consistency
  heatmap, average macro split, streaks, your most-logged foods and a table view.
- **800+ recipes with real nutrition** from TheMealDB, with cook mode, ingredient checklists and a shopping list.
- **Profile**: targets with maintenance, deficit and expected weekly change, BMI, lifetime stats, your go-to
  dish, tabbed goal editing with a live before/after, and a CSV export of your food diary.
- **Logging**: a recipe (with portion and rating), a single food weighed in grams from the USDA table, or
  anything else. The Lab can prefill a log entry.

## Tech stack

| | |
|---|---|
| Framework | **Next.js 16** (App Router, Server Components, Server Actions): full-stack, no separate server |
| Language | TypeScript, React 19 |
| Database | **PostgreSQL** + **Drizzle ORM** (typed schema, SQL migrations) |
| Auth | **Better Auth** (email + password, sessions in Postgres) |
| UI | Tailwind CSS v4, shadcn/ui, Framer Motion, Recharts |
| Validation | Zod |
| Tests | Vitest: 148 unit tests for nutrition, parsing, planner, targets, pantry matching, groceries and progress stats |

## How the interesting parts work

**Nutrition engine** (`src/lib/nutrition`): a hand-curated, script-verified mapping of ~300 ingredients to
USDA SR Legacy foods (`scripts/data/ingredient-sources.ts` → `src/data/ingredients.json`). A measure parser
turns recipe text into quantities; USDA portion weights turn "1 medium onion" or "2 tbsp butter" into grams.
Deep-frying oil is counted as partly absorbed. Every recipe stores a *coverage* score, so estimates are labelled
honestly (`≈`) when some ingredients couldn't be quantified.

**Planner** (`src/lib/plan/planner.ts`): pure, seeded and tested. It splits the day's targets across slots,
filters recipes by diet and slot, scales portions (½×–2×) toward each slot's calories, and scores candidates on
calorie error, protein shortfall, repetition and the user's own ratings. It picks randomly among the best few so
plans vary. Plans are written in a transaction so parallel requests never see a half-written plan.

**Fridge Raid** (`src/lib/kitchen/pantry.ts`): each recipe's ingredients are reduced to what actually matters
(no seasoning, no "to serve" extras, deduped). Recipes are ranked by fewest missing ingredients, then by how
many of *your* picks they use (staples like salt and oil never make a match on their own). Unidentified
ingredients count as missing, so "cook it now" is never a lie.

**Groceries** (`src/lib/kitchen/groceries.ts`): ingredient grams × planned portion ÷ servings, summed per
canonical ingredient across the week (repeated recipes add up), then filed into aisles.

**Nutrition Lab** (`src/lib/kitchen/lab.ts`): splits free-form lines into amount and food ("2 large eggs",
"Chicken breast, 200g", "1 can chickpeas (400g)", "pinch of salt") and runs them through the same engine.

## Getting started

Requirements: Node 20+, Docker (for the local database).

```bash
npm install
```

```bash
cp .env.example .env
```

Set `BETTER_AUTH_SECRET` in `.env` to a random value (for example the output of `openssl rand -base64 32`).

```bash
docker compose up -d
```

```bash
npm run db:migrate
```

```bash
npm run db:seed
```

```bash
npm run dev
```

Open http://localhost:3000, create an account and complete onboarding.

`db:seed` downloads every TheMealDB recipe and computes nutrition (about 10 seconds). Re-running it is safe.

### Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Development server |
| `npm run build` / `npm start` | Production build / server |
| `npm test` | Unit tests |
| `npm run typecheck` / `npm run lint` | TypeScript / ESLint |
| `npm run db:generate` | Create a migration after changing `src/db/schema.ts` |
| `npm run db:migrate` | Apply migrations |
| `npm run db:seed` | Import recipes + GourmetGo's own simple meals |
| `npm run data:ingredients -- <folder>` | Rebuild `src/data/ingredients.json` from the unzipped [USDA SR Legacy CSV download](https://fdc.nal.usda.gov/download-datasets) |

## Deploying (Vercel + Neon)

1. Create a Postgres database on [Neon](https://neon.tech) (or Supabase) and copy the **pooled** connection string.
2. From your machine, migrate and seed it:
   ```bash
   DATABASE_URL="<pooled url>" npm run db:migrate
   DATABASE_URL="<pooled url>" npm run db:seed
   ```
3. Import the repo in Vercel (framework preset: Next.js, no build settings to change) and add these environment variables:

   | Variable | Value |
   |---|---|
   | `DATABASE_URL` | the pooled connection string |
   | `BETTER_AUTH_SECRET` | `openssl rand -base64 32` |
   | `BETTER_AUTH_URL` | your production URL, e.g. `https://gourmetgo.vercel.app` |
   | `NEXT_PUBLIC_SITE_URL` | the same URL (canonical links, sitemap, social cards) |
   | `MEALDB_API_KEY` | `1` for a demo, or your TheMealDB supporter key |

4. Keep the functions next to the database. `vercel.json` pins them to `cle1` (Cleveland), which sits
   beside Neon's `us-east-2`. If your database lives in another region, change `regions` to the nearest
   Vercel region. Every page makes several queries, so a cross-ocean hop costs whole seconds.
5. Deploy. Check `/`, `/lab`, sign up, finish onboarding and open `/today`.

What's already handled: social share image (`/opengraph-image`), `sitemap.xml`, `robots.txt`, a web app
manifest, security headers, redirects from retired URLs, a small connection pool on serverless, and loading
skeletons on signed-in pages. The landing page is static and refreshes hourly.

## Data sources & licences

- **Nutrition:** [USDA FoodData Central](https://fdc.nal.usda.gov/) (public domain).
- **Recipes:** [TheMealDB](https://www.themealdb.com/). The key `1` is their *test* key for development; a
  public launch needs their supporter key (`MEALDB_API_KEY`).

## Known limitations

- Nutrition values are **estimates**, not medical advice. TheMealDB has no serving counts, so servings are
  estimated from total energy.
- Grocery weights are estimates from recipe measures; round up when you shop.

## Project structure

```
src/
  app/            routes: today, week, fridge, lab, progress, log, recipes, onboarding, profile, api/*
  components/     UI (kitchen, progress, today, log, recipes, landing, shadcn/ui)
  db/             Drizzle schema + client
  data/           generated ingredient table, simple meals
  lib/
    nutrition/    measure parser, ingredient matching, nutrition, diet classifier
    plan/         targets, planner, plan service
    kitchen/      pantry matching, grocery aggregation, nutrition lab, data service
    progress/     daily series, streaks, adherence
    log/          logging service, dish keys
scripts/          migrate, seed recipes, build ingredient table
docs/PLAN.md      product & build plan
```
