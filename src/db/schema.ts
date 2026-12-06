import {
  boolean,
  doublePrecision,
  index,
  integer,
  pgTable,
  primaryKey,
  real,
  serial,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  date,
} from "drizzle-orm/pg-core";

const id = () =>
  text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID());
const createdAt = () =>
  timestamp("created_at", { withTimezone: true }).notNull().defaultNow();
const updatedAt = () =>
  timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date());

/* ------------------------------------------------------------------ */
/* Better Auth tables (field names must match Better Auth's model)     */
/* ------------------------------------------------------------------ */

export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const session = pgTable(
  "session",
  {
    id: text("id").primaryKey(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    token: text("token").notNull().unique(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
  },
  (t) => [index("session_user_idx").on(t.userId)],
);

export const account = pgTable(
  "account",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at", {
      withTimezone: true,
    }),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at", {
      withTimezone: true,
    }),
    scope: text("scope"),
    password: text("password"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("account_user_idx").on(t.userId)],
);

export const verification = pgTable("verification", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

/* ------------------------------------------------------------------ */
/* Profile                                                             */
/* ------------------------------------------------------------------ */

export type Sex = "male" | "female";
export type Activity = "sedentary" | "light" | "moderate" | "active" | "very_active";
export type Goal = "lose" | "maintain" | "gain";
export type DietType = "any" | "pescatarian" | "vegetarian" | "vegan";
export type CookPreference = "mostly_cook" | "mix" | "mostly_eat_out";

export const profile = pgTable("profile", {
  userId: text("user_id")
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  sex: text("sex").$type<Sex>().notNull(),
  birthYear: smallint("birth_year").notNull(),
  heightCm: real("height_cm").notNull(),
  weightKg: real("weight_kg").notNull(),
  activity: text("activity").$type<Activity>().notNull(),
  goal: text("goal").$type<Goal>().notNull(),
  dietType: text("diet_type").$type<DietType>().notNull(),
  cookPreference: text("cook_preference").$type<CookPreference>().notNull(),
  mealsPerDay: smallint("meals_per_day").notNull().default(3),
  lat: doublePrecision("lat"),
  lng: doublePrecision("lng"),
  localityName: text("locality_name"),
  targetKcal: integer("target_kcal").notNull(),
  targetProtein: integer("target_protein").notNull(),
  targetCarbs: integer("target_carbs").notNull(),
  targetFat: integer("target_fat").notNull(),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

/* ------------------------------------------------------------------ */
/* Recipes                                                             */
/* ------------------------------------------------------------------ */

export const recipe = pgTable(
  "recipe",
  {
    id: serial("id").primaryKey(),
    mealdbId: text("mealdb_id").unique(),
    /** Set for GourmetGo's own simple meals (no TheMealDB id). */
    slug: text("slug").unique(),
    name: text("name").notNull(),
    /** Prep time when known. */
    minutes: smallint("minutes"),
    category: text("category"),
    cuisine: text("cuisine"),
    image: text("image"),
    instructions: text("instructions").notNull().default(""),
    youtube: text("youtube"),
    tags: text("tags").array().notNull().default([]),
    diet: text("diet").$type<DietType>().notNull(),
    servings: smallint("servings").notNull(),
    kcal: real("kcal").notNull(),
    protein: real("protein").notNull(),
    carbs: real("carbs").notNull(),
    fat: real("fat").notNull(),
    fiber: real("fiber").notNull().default(0),
    /** Share of ingredient mass we could quantify (0–1). */
    nutritionCoverage: real("nutrition_coverage").notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("recipe_category_idx").on(t.category)],
);

export const recipeIngredient = pgTable(
  "recipe_ingredient",
  {
    recipeId: integer("recipe_id")
      .notNull()
      .references(() => recipe.id, { onDelete: "cascade" }),
    position: smallint("position").notNull(),
    name: text("name").notNull(),
    measure: text("measure").notNull().default(""),
    grams: real("grams"),
    ingredientKey: text("ingredient_key"),
  },
  (t) => [primaryKey({ columns: [t.recipeId, t.position] })],
);

/* ------------------------------------------------------------------ */
/* Places & dishes                                                     */
/* ------------------------------------------------------------------ */

export const place = pgTable(
  "place",
  {
    id: id(),
    source: text("source").$type<"osm" | "user">().notNull(),
    osmId: text("osm_id").unique(),
    name: text("name").notNull(),
    lat: doublePrecision("lat").notNull(),
    lng: doublePrecision("lng").notNull(),
    kind: text("kind").notNull(),
    cuisines: text("cuisines").array().notNull().default([]),
    address: text("address"),
    openingHours: text("opening_hours"),
    createdBy: text("created_by").references(() => user.id, {
      onDelete: "set null",
    }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("place_lat_lng_idx").on(t.lat, t.lng)],
);

/** Remembers which map cells were fetched from Overpass, and when. */
export const areaFetch = pgTable("area_fetch", {
  areaKey: text("area_key").primaryKey(),
  fetchedAt: timestamp("fetched_at", { withTimezone: true }).notNull(),
  placeCount: integer("place_count").notNull(),
});

export const dish = pgTable(
  "dish",
  {
    id: id(),
    placeId: text("place_id")
      .notNull()
      .references(() => place.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    nameKey: text("name_key").notNull(),
    kcal: real("kcal"),
    protein: real("protein"),
    carbs: real("carbs"),
    fat: real("fat"),
    createdBy: text("created_by").references(() => user.id, {
      onDelete: "set null",
    }),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("dish_place_name_idx").on(t.placeId, t.nameKey)],
);

/* ------------------------------------------------------------------ */
/* Plans & logs                                                        */
/* ------------------------------------------------------------------ */

export type Slot = "breakfast" | "lunch" | "dinner" | "snack";
export type PlanMode = "cook" | "eat_out";

export const mealPlan = pgTable(
  "meal_plan",
  {
    id: id(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    date: date("date").notNull(),
    seed: integer("seed").notNull(),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("meal_plan_user_date_idx").on(t.userId, t.date)],
);

export const mealPlanItem = pgTable(
  "meal_plan_item",
  {
    planId: text("plan_id")
      .notNull()
      .references(() => mealPlan.id, { onDelete: "cascade" }),
    position: smallint("position").notNull(),
    slot: text("slot").$type<Slot>().notNull(),
    mode: text("mode").$type<PlanMode>().notNull(),
    recipeId: integer("recipe_id").references(() => recipe.id, {
      onDelete: "set null",
    }),
    portion: real("portion").notNull().default(1),
    targetKcal: integer("target_kcal").notNull(),
    targetProtein: integer("target_protein").notNull(),
    kcal: real("kcal"),
    protein: real("protein"),
    carbs: real("carbs"),
    fat: real("fat"),
  },
  (t) => [primaryKey({ columns: [t.planId, t.position] })],
);

export type LogSource = "recipe" | "place" | "custom";

export const mealLog = pgTable(
  "meal_log",
  {
    id: id(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    eatenOn: date("eaten_on").notNull(),
    slot: text("slot").$type<Slot>().notNull(),
    source: text("source").$type<LogSource>().notNull(),
    recipeId: integer("recipe_id").references(() => recipe.id, {
      onDelete: "set null",
    }),
    placeId: text("place_id").references(() => place.id, {
      onDelete: "set null",
    }),
    dishId: text("dish_id").references(() => dish.id, { onDelete: "set null" }),
    name: text("name").notNull(),
    portion: real("portion").notNull().default(1),
    rating: smallint("rating"),
    kcal: real("kcal").notNull(),
    protein: real("protein").notNull(),
    carbs: real("carbs").notNull(),
    fat: real("fat").notNull(),
    createdAt: createdAt(),
  },
  (t) => [
    index("meal_log_user_day_idx").on(t.userId, t.eatenOn),
    index("meal_log_place_idx").on(t.placeId),
    index("meal_log_dish_idx").on(t.dishId),
    index("meal_log_recipe_idx").on(t.recipeId),
  ],
);

export type Profile = typeof profile.$inferSelect;
export type Recipe = typeof recipe.$inferSelect;
export type Place = typeof place.$inferSelect;
export type Dish = typeof dish.$inferSelect;
export type MealLog = typeof mealLog.$inferSelect;
