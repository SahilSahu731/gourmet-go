# GourmetGo

**A personal diet plan that tells you what to cook, or where to eat nearby, with real nutrition numbers.**

You set your goal once (lose fat, eat better or build muscle) and every day you get a plan: calorie and protein
targets split into meals, each one a recipe to cook or a nudge to eat out at a spot near you. Logging what you ate
tracks your day *and* rates the dish, which builds an honest, local "what's actually good here" guide.

It's useful from the first user: the plan, the recipes and the map of nearby food spots work with zero
community data. Ratings and popular dishes grow as people log meals.

## Features

- **60-second onboarding** → daily calorie & macro targets (Mifflin-St Jeor, goal-adjusted, with safety floors)
- **Daily meal plan**: picks recipes that hit each meal's calories and protein, scales portions, respects
  vegan / vegetarian / pescatarian diets, avoids repeats, learns from your ratings. Swap a meal, switch it to
  "eat out", or regenerate the day.
- **800+ recipes with real nutrition** computed from USDA data for every ingredient, including messy measures
  like `1 1/2 cups (360 ml)`, `3 400g cans` or `juice of 2`. Each recipe shows how much of it we could quantify.
- **Food spots near you** from OpenStreetMap on a live map; search by dish, cuisine or name; sort by best rated,
  trending or nearest. Anyone can add a missing place.
- **Logging**: a recipe (with portion), a dish at a place, or anything else. Dishes are created per place
  from logs; spelling variants are merged ("chicken momo" = "Chicken Momos").
- **Community ranking**: Bayesian ratings (one rating per person per dish per day), recent-activity
  "trending" score, distance.
- **Today dashboard**: calorie ring, macro bars, plan, what you ate, streak.

## Tech stack

| | |
|---|---|
| Framework | **Next.js 16** (App Router, Server Components, Server Actions, Route Handlers): full-stack, no separate server |
| Language | TypeScript, React 19 |
| Database | **PostgreSQL** + **Drizzle ORM** (typed schema, SQL migrations) |
| Auth | **Better Auth** (email + password, sessions in Postgres) |
| UI | Tailwind CSS v4, shadcn/ui, Leaflet maps |
| Validation | Zod |
| Tests | Vitest: 86 unit tests for nutrition, planner, targets, geo and ranking |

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

**Places** (`src/lib/places`): OpenStreetMap restaurants, cafés and fast-food spots via the Overpass API, with
failover across servers (and detection of "200 OK" error pages), cached per ~2 km area for a week. Ranking
combines a Bayesian average of ratings, a decaying trending score and distance.

## Getting started

Requirements: Node 20+ and a free [Neon](https://neon.tech) Postgres database (no local database needed).

1. **Create the database:** on neon.tech, create a project, click **Connect**, enable **Connection pooling**
   and copy the connection string. Tip: create a `dev` branch in Neon (**Branches → Create branch**) and use
   its connection string locally, so test data never mixes with production.
2. **Configure:**

   ```bash
   npm install
   ```

   ```bash
   cp .env.example .env
   ```

   In `.env`, set `DATABASE_URL` to the Neon connection string and `BETTER_AUTH_SECRET` to a random value:

   ```bash
   node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
   ```

3. **Create tables and load recipes:**

   ```bash
   npm run db:migrate
   ```

   ```bash
   npm run db:seed
   ```

4. **Run:**

   ```bash
   npm run dev
   ```

Open http://localhost:3000, create an account and complete onboarding.

`db:seed` downloads every TheMealDB recipe and computes nutrition. Re-running it is safe.
Prefer a local database? `docker compose up -d` starts one; use the local URL shown in `.env.example`.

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

1. Use your Neon database (the `main` branch's pooled connection string if you made a `dev` branch).
2. Run migrations and the seed against it from your machine:
   `DATABASE_URL="<your url>" npm run db:migrate && DATABASE_URL="<your url>" npm run db:seed`
3. Import the repo in Vercel and set the environment variables: `DATABASE_URL`, `BETTER_AUTH_SECRET`,
   `BETTER_AUTH_URL` (your site URL), `MEALDB_API_KEY`, and optionally `NEXT_PUBLIC_TILE_URL`, `OVERPASS_URLS`.

## Data sources & licences

- **Nutrition:** [USDA FoodData Central](https://fdc.nal.usda.gov/) (public domain).
- **Recipes:** [TheMealDB](https://www.themealdb.com/). The key `1` is their *test* key for development; a
  public launch needs their supporter key (`MEALDB_API_KEY`).
- **Places & map:** © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors (ODbL), attribution
  shown in the app. The public OSM tile server is fine for development but not for heavy production traffic: set
  `NEXT_PUBLIC_TILE_URL` to a tile provider (e.g. MapTiler, Stadia) before launch.
- **Locality search:** Nominatim (rate-limited to 1 request/second, cached).

## Known limitations

- Nutrition values are **estimates**, not medical advice. TheMealDB has no serving counts, so servings are
  estimated from total energy.
- Public Overpass servers are often busy. The app fails over between servers, caches results, and falls back
  to places already saved, but a brand-new area may need a retry.
- Place-dish nutrition comes from the first logger's estimate (closest recipe or manual entry).

## Project structure

```
src/
  app/            routes: today, log, recipes, explore, places, onboarding, profile, api/*
  components/     UI (today, log, places, profile, recipes, shadcn/ui)
  db/             Drizzle schema + client
  data/           generated ingredient table, simple meals
  lib/
    nutrition/    measure parser, ingredient matching, nutrition, diet classifier
    plan/         targets, planner, plan service
    places/       OSM parsing, ranking, places service
    log/          logging service, dish keys
scripts/          migrate, seed recipes, build ingredient table
docs/PLAN.md      product & build plan
```
