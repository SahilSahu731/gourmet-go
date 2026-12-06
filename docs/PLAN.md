# GourmetGo: Product & Build Plan

> **One line:** a personal diet plan that tells you what to cook *or* where to eat
> nearby, and whose meal logs build a local "what's actually good here" guide.

---

## 1. Product

### Who it's for
Young people (students, first jobbers, gym-goers) who want to eat better but
mix cooking with eating out, and don't know what to eat or where.

### The core loop
```
Onboarding (60s) ──► Personal daily plan ──► Eat (cook a recipe / eat out nearby)
        ▲                                              │
        │                                              ▼
 Explore: "popular near you" ◄── ratings & dishes ◄── "I ate this" log
```

* **Day one, zero other users:** the diet plan, recipes with real nutrition, and a
  map of nearby food spots (OpenStreetMap) all work.
* **Every log does three jobs:** it tracks your diet, adds a dish to a place's
  menu, and adds a rating that powers "popular near you".

### MVP features
| # | Feature | Works with 0 users? |
|---|---------|---------------------|
| 1 | Account + 60-second onboarding (goal, body, diet type, cooking habit, location) | ✅ |
| 2 | Daily calorie & macro targets (Mifflin-St Jeor, goal-adjusted) | ✅ |
| 3 | Daily meal plan: each slot is **Cook** (recipe, scaled portion) or **Eat out** (nearby places) | ✅ |
| 4 | Recipes with **real** nutrition computed from ingredients (USDA data) | ✅ |
| 5 | Nearby food spots on a map (OpenStreetMap / Overpass) | ✅ |
| 6 | "I ate this" logging: recipe, place dish, or custom; rating, portion | ✅ |
| 7 | Today dashboard: eaten vs target, streak | ✅ |
| 8 | Place page: dishes people logged there, ratings | grows |
| 9 | Explore: popular & trending dishes/places near you | grows |
| 10 | Add a missing place | grows |

### Later (not in MVP)
Meal photos (Vercel Blob) · weekly plan + merged grocery list · PWA / offline ·
friends & streak sharing · "Featured" paid slot for restaurants (labelled, never
inside the organic ranking) · barcode logging (Open Food Facts).

---

## 2. Architecture

**Next.js only, no separate server.** Pages are Server Components; mutations are
Server Actions; a few Route Handlers serve JSON to client components (map, search).
Long jobs (seeding recipes / nutrition) are standalone `tsx` scripts.

| Concern | Choice | Why |
|---|---|---|
| Framework | Next.js 16 App Router (existing) | full-stack in one app |
| Database | PostgreSQL + **Drizzle ORM** | typed SQL, simple migrations |
| Local DB | Neon cloud Postgres (a `dev` branch), or optionally `docker compose up -d` | same engine as production (an embedded PGlite fallback was tried and dropped: it corrupted its files under the Next dev server) |
| Prod DB | Neon / Supabase Postgres via `DATABASE_URL` | serverless-friendly |
| Auth | **Better Auth** (email + password), Drizzle adapter | runs inside Next, owns its tables |
| Validation | zod (existing) | shared by forms and actions |
| Map | Leaflet + react-leaflet, OSM tiles | free; swap tile URL for prod traffic |
| Tests | Vitest for pure logic (nutrition, planner, ranking) | fast |

### Free data sources
| Data | Source | Notes |
|---|---|---|
| Recipes | TheMealDB | test key `1` for dev; production needs their supporter key (`MEALDB_API_KEY`). Imported into our DB by a script, not committed to git. |
| Ingredient nutrition + portion weights | USDA FoodData Central, SR Legacy | public domain; we commit a small derived `src/data/ingredients.json` |
| Food places | OpenStreetMap via Overpass API | ODbL; attribution required; cached per area in our DB |
| Locality search | Nominatim | 1 req/s, cached, proper User-Agent |
| Popularity, ratings, dishes per place | **Our own users** | the moat |

---

## 3. Data model (Drizzle)

```
user / session / account / verification   ← Better Auth
profile        userId PK, sex, birthYear, heightCm, weightKg, activity,
               goal(lose|maintain|gain), dietType(any|vegetarian|vegan|pescatarian),
               cookPreference(mostly_cook|mix|mostly_eat_out), mealsPerDay,
               lat, lng, localityName, targets {kcal, protein, carbs, fat}
recipe         id, mealdbId, name, category, cuisine, image, instructions, youtube,
               tags[], diet(vegan|vegetarian|pescatarian|any), servings,
               perServing {kcal, protein, carbs, fat}, nutritionCoverage(0-1)
recipe_ingredient  recipeId, position, name, measure, grams, ingredientKey
place          id, source(osm|user), osmId, name, lat, lng, kind(restaurant|cafe|fast_food…),
               cuisines[], address, openingHours, createdBy
area_fetch     areaKey PK (rounded lat/lng cell), fetchedAt   ← Overpass cache
dish           id, placeId, name, nameKey(normalized), approx {kcal, protein, carbs, fat}
meal_plan      id, userId, date, (userId,date) unique
meal_plan_item planId, slot(breakfast|lunch|dinner|snack), mode(cook|eat_out),
               recipeId?, portion, target {kcal, protein}, actual {kcal, protein…}
meal_log       id, userId, eatenAt, slot, source(recipe|place|custom),
               recipeId?, placeId?, dishId?, name, portion, rating(1-5)?,
               kcal, protein, carbs, fat
```

---

## 4. Core algorithms

### 4.1 Ingredient → grams → nutrition
1. Parse TheMealDB measure strings (`"1 1/2 cups"`, `"2 tbsp"`, `"400g"`, `"Pinch"`, `"to taste"`).
2. Convert to grams: metric units directly; volume units via USDA portion weights
   (e.g. "1 cup chopped onion = 160 g"); counts ("2 onions") via USDA "medium" portion.
3. Multiply by per-100 g nutrients. Track **coverage** (share of ingredients we
   could quantify) and show "estimate" honestly when coverage is low.
4. Servings: TheMealDB has none, so estimate from total energy and category
   (clamped 1–8). Shown as "≈".

### 4.2 Targets
BMR (Mifflin-St Jeor) × activity factor → TDEE; goal: lose −20 % (max −600 kcal),
gain +12 %, maintain ±0. Protein 1.6 g/kg (lose/gain) or 1.2 g/kg; fat 27 % kcal;
carbs = remainder. Floors: kcal ≥ 1,300 (F) / 1,500 (M).

### 4.3 Daily planner
* Split targets across slots (e.g. 25 / 35 / 30 / 10 %).
* Mode per slot from `cookPreference` (mix → lunch eat-out, rest cook).
* **Cook slots:** candidates = recipes matching diet type & slot suitability; portion
  scaled 0.5–2× to hit slot kcal; score = |kcal error| + protein shortfall penalty
  + repetition penalty (last 7 days) − user's own rating bonus; pick from top-k with
  a seeded random so "regenerate" gives a new plan.
* **Eat-out slots:** slot target + nearby places (preferring cuisines/dishes rated
  well by users) + an ordering tip ("aim for ~650 kcal, 35 g protein").

### 4.4 Popularity (our own data)
* Dish/place score = Bayesian average `(C·m + Σratings) / (C + n)` with prior m = 3.5, C = 3.
* Trending = Σ over last 14 days of `e^(−age_days/5)` per log.
* "Near you" = bounding-box SQL prefilter + haversine distance in code.

---

## 5. Pages

| Route | Access | Purpose |
|---|---|---|
| `/` | public | landing: value prop, how it works, popular near you teaser |
| `/sign-up`, `/sign-in` | public | Better Auth forms |
| `/onboarding` | auth | 4 steps → profile + targets |
| `/today` | auth | targets ring, today's plan, logged meals, quick log |
| `/log` | auth | log a meal (recipe / place dish / custom) |
| `/recipes`, `/recipes/[id]` | public | search & filter; real nutrition; "fits your plan" |
| `/explore` | public | map + list of nearby spots, popular & trending |
| `/places/[id]` | public | place info, dishes people logged, ratings, "log here" |
| `/profile` | auth | edit profile & targets, sign out |

Old routes `/recipe/[id]`, `/search`, `/favorites` redirect to the new ones.

---

## 6. Build phases

- [x] **Phase 0 – Foundation:** Drizzle + PGlite/Postgres, schema & migrations, Better Auth, env handling, new app shell & nav.
- [x] **Phase 1 – Nutrition engine:** USDA ingredient dataset, measure parser, recipe import script, real nutrition on recipe pages, tests.
- [x] **Phase 2 – Profile & targets:** onboarding flow, targets calculator, profile page, tests.
- [x] **Phase 3 – Planner & Today:** plan generator, `/today` dashboard, regenerate, tests.
- [x] **Phase 4 – Places:** Overpass fetch + area cache, Nominatim locality search, `/explore` map, `/places/[id]`, add-a-place.
- [x] **Phase 5 – Logging & community:** `/log`, dish creation, ratings, popular & trending, streak.
- [x] **Phase 6 – Polish & ship:** landing page, empty states, loading/error states, README, Vercel + Neon deploy guide.

---

## 7. Environment variables

```
DATABASE_URL=            # Neon pooled connection string
BETTER_AUTH_SECRET=      # required, 32+ random chars
BETTER_AUTH_URL=         # e.g. http://localhost:3000
MEALDB_API_KEY=1         # "1" = TheMealDB test key (dev only)
NEXT_PUBLIC_TILE_URL=    # optional; defaults to OSM tiles
```

## 8. Risks
* **OSM coverage** varies by city → "add a missing place" from day one.
* **Overpass is slow / rate-limited** → per-area cache in DB, refresh weekly.
* **Nutrition is an estimate** → show coverage, label "≈", never claim medical accuracy.
* **TheMealDB & OSM tile licensing** for production → supporter key; switch tile provider.
* **Fake ratings** later → one rating per user per dish per day; rate limits.
