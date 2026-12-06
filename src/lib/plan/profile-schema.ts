import { z } from "zod";

const thisYear = new Date().getFullYear();

export const profileSchema = z.object({
  sex: z.enum(["male", "female"]),
  birthYear: z.coerce.number().int().min(thisYear - 100).max(thisYear - 13),
  heightCm: z.coerce.number().min(120).max(230),
  weightKg: z.coerce.number().min(30).max(300),
  activity: z.enum(["sedentary", "light", "moderate", "active", "very_active"]),
  goal: z.enum(["lose", "maintain", "gain"]),
  dietType: z.enum(["any", "pescatarian", "vegetarian", "vegan"]),
  cookPreference: z.enum(["mostly_cook", "mix", "mostly_eat_out"]),
  mealsPerDay: z.coerce.number().int().min(3).max(4),
  lat: z.coerce.number().min(-90).max(90).nullable().optional(),
  lng: z.coerce.number().min(-180).max(180).nullable().optional(),
  localityName: z.string().trim().max(120).nullable().optional(),
});

export type ProfileInput = z.infer<typeof profileSchema>;
