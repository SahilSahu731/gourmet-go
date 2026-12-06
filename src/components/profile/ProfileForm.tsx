"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, Loader2 } from "lucide-react";
import { toast } from "sonner";
import type { Activity, CookPreference, DietType, Goal, Sex } from "@/db/schema";
import { computeTargets } from "@/lib/plan/targets";
import { saveProfile } from "@/app/onboarding/actions";
import LocationPicker, { type PickedLocation } from "./LocationPicker";

export interface ProfileValues {
  sex: Sex;
  birthYear: number | "";
  heightCm: number | "";
  weightKg: number | "";
  activity: Activity;
  goal: Goal;
  dietType: DietType;
  cookPreference: CookPreference;
  mealsPerDay: 3 | 4;
  location: PickedLocation | null;
}

const DEFAULTS: ProfileValues = {
  sex: "male",
  birthYear: "",
  heightCm: "",
  weightKg: "",
  activity: "light",
  goal: "maintain",
  dietType: "any",
  cookPreference: "mix",
  mealsPerDay: 3,
  location: null,
};

const ACTIVITIES: { value: Activity; title: string; body: string }[] = [
  { value: "sedentary", title: "Mostly sitting", body: "Desk job or studying, little exercise" },
  { value: "light", title: "Lightly active", body: "Walking around, exercise 1–3 days a week" },
  { value: "moderate", title: "Moderately active", body: "Exercise 3–5 days a week" },
  { value: "active", title: "Very active", body: "Hard training 6–7 days a week" },
  { value: "very_active", title: "Athlete / physical job", body: "Training twice a day or manual work" },
];
const GOALS: { value: Goal; title: string; body: string }[] = [
  { value: "lose", title: "Lose fat", body: "Steady deficit, high protein to keep muscle" },
  { value: "maintain", title: "Eat better", body: "Stay at your weight, eat balanced" },
  { value: "gain", title: "Build muscle", body: "Small surplus with plenty of protein" },
];
const DIETS: { value: DietType; title: string }[] = [
  { value: "any", title: "I eat everything" },
  { value: "pescatarian", title: "Pescatarian" },
  { value: "vegetarian", title: "Vegetarian" },
  { value: "vegan", title: "Vegan" },
];
const COOKING: { value: CookPreference; title: string; body: string }[] = [
  { value: "mostly_cook", title: "I mostly cook", body: "Plan recipes for most meals" },
  { value: "mix", title: "A mix", body: "Cook some meals, eat out for lunch" },
  { value: "mostly_eat_out", title: "I mostly eat out", body: "Suggest places nearby, cook sometimes" },
];

function Option({
  selected,
  onClick,
  title,
  body,
}: {
  selected: boolean;
  onClick: () => void;
  title: string;
  body?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={`flex w-full items-start justify-between gap-3 rounded-2xl border p-4 text-left transition ${
        selected
          ? "border-orange-500 bg-orange-500/10"
          : "border-white/10 bg-white/5 hover:border-white/30"
      }`}
    >
      <span>
        <span className="block font-semibold text-white">{title}</span>
        {body && <span className="mt-0.5 block text-sm text-zinc-400">{body}</span>}
      </span>
      <span
        className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
          selected ? "border-orange-500 bg-orange-500" : "border-white/30"
        }`}
      >
        {selected && <Check className="h-3 w-3 text-white" />}
      </span>
    </button>
  );
}

function NumberField({
  label,
  suffix,
  value,
  onChange,
  min,
  max,
  placeholder,
}: {
  label: string;
  suffix: string;
  value: number | "";
  onChange: (v: number | "") => void;
  min: number;
  max: number;
  placeholder: string;
}) {
  const invalid = value !== "" && (value < min || value > max);
  return (
    <label className="block">
      <span className="text-sm font-medium text-zinc-300">{label}</span>
      <span className="relative mt-2 block">
        <input
          type="number"
          inputMode="decimal"
          value={value}
          min={min}
          max={max}
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value === "" ? "" : Number(e.target.value))}
          aria-invalid={invalid}
          className={`h-12 w-full rounded-2xl border bg-zinc-900 px-4 pr-14 text-white placeholder:text-zinc-600 focus:outline-none ${
            invalid ? "border-red-500" : "border-white/10 focus:border-orange-500"
          }`}
        />
        <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-sm text-zinc-500">
          {suffix}
        </span>
      </span>
      {invalid && (
        <span className="mt-1 block text-xs text-red-400">
          Between {min} and {max}
        </span>
      )}
    </label>
  );
}

const thisYear = new Date().getFullYear();

export default function ProfileForm({
  mode,
  initial,
}: {
  mode: "onboarding" | "edit";
  initial?: Partial<ProfileValues>;
}) {
  const router = useRouter();
  const [v, setV] = useState<ProfileValues>({ ...DEFAULTS, ...initial });
  const [step, setStep] = useState(0);
  const [pending, startTransition] = useTransition();
  const set = <K extends keyof ProfileValues>(k: K, val: ProfileValues[K]) =>
    setV((prev) => ({ ...prev, [k]: val }));

  const bodyValid =
    v.birthYear !== "" &&
    v.birthYear >= thisYear - 100 &&
    v.birthYear <= thisYear - 13 &&
    v.heightCm !== "" &&
    v.heightCm >= 120 &&
    v.heightCm <= 230 &&
    v.weightKg !== "" &&
    v.weightKg >= 30 &&
    v.weightKg <= 300;

  const targets = useMemo(
    () =>
      bodyValid
        ? computeTargets({
            sex: v.sex,
            birthYear: Number(v.birthYear),
            heightCm: Number(v.heightCm),
            weightKg: Number(v.weightKg),
            activity: v.activity,
            goal: v.goal,
          })
        : null,
    [bodyValid, v.sex, v.birthYear, v.heightCm, v.weightKg, v.activity, v.goal],
  );

  function submit() {
    startTransition(async () => {
      const result = await saveProfile({
        sex: v.sex,
        birthYear: v.birthYear,
        heightCm: v.heightCm,
        weightKg: v.weightKg,
        activity: v.activity,
        goal: v.goal,
        dietType: v.dietType,
        cookPreference: v.cookPreference,
        mealsPerDay: v.mealsPerDay,
        lat: v.location?.lat ?? null,
        lng: v.location?.lng ?? null,
        localityName: v.location?.name ?? null,
      });
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success(mode === "edit" ? "Saved. Your plan has been updated." : "Your plan is ready!");
      router.push("/today");
      router.refresh();
    });
  }

  const sections = [
    {
      title: "About you",
      hint: "Used to estimate how much energy your body needs.",
      valid: bodyValid,
      content: (
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-3">
            <Option selected={v.sex === "male"} onClick={() => set("sex", "male")} title="Male" />
            <Option selected={v.sex === "female"} onClick={() => set("sex", "female")} title="Female" />
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <NumberField
              label="Birth year"
              suffix=""
              value={v.birthYear}
              onChange={(x) => set("birthYear", x)}
              min={thisYear - 100}
              max={thisYear - 13}
              placeholder="2002"
            />
            <NumberField
              label="Height"
              suffix="cm"
              value={v.heightCm}
              onChange={(x) => set("heightCm", x)}
              min={120}
              max={230}
              placeholder="172"
            />
            <NumberField
              label="Weight"
              suffix="kg"
              value={v.weightKg}
              onChange={(x) => set("weightKg", x)}
              min={30}
              max={300}
              placeholder="68"
            />
          </div>
        </div>
      ),
    },
    {
      title: "How active are you?",
      hint: "Be honest: most people overestimate this.",
      valid: true,
      content: (
        <div className="space-y-3">
          {ACTIVITIES.map((a) => (
            <Option
              key={a.value}
              selected={v.activity === a.value}
              onClick={() => set("activity", a.value)}
              title={a.title}
              body={a.body}
            />
          ))}
        </div>
      ),
    },
    {
      title: "Your goal & diet",
      hint: "We only suggest food that fits your diet.",
      valid: true,
      content: (
        <div className="space-y-6">
          <div className="space-y-3">
            {GOALS.map((g) => (
              <Option
                key={g.value}
                selected={v.goal === g.value}
                onClick={() => set("goal", g.value)}
                title={g.title}
                body={g.body}
              />
            ))}
          </div>
          <div className="grid grid-cols-2 gap-3">
            {DIETS.map((d) => (
              <Option
                key={d.value}
                selected={v.dietType === d.value}
                onClick={() => set("dietType", d.value)}
                title={d.title}
              />
            ))}
          </div>
        </div>
      ),
    },
    {
      title: "How do you eat?",
      hint: "Decides which meals we plan as recipes and which as places nearby.",
      valid: true,
      content: (
        <div className="space-y-6">
          <div className="space-y-3">
            {COOKING.map((c) => (
              <Option
                key={c.value}
                selected={v.cookPreference === c.value}
                onClick={() => set("cookPreference", c.value)}
                title={c.title}
                body={c.body}
              />
            ))}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Option
              selected={v.mealsPerDay === 3}
              onClick={() => set("mealsPerDay", 3)}
              title="3 meals"
              body="Breakfast, lunch, dinner"
            />
            <Option
              selected={v.mealsPerDay === 4}
              onClick={() => set("mealsPerDay", 4)}
              title="3 meals + snack"
              body="Add an afternoon snack"
            />
          </div>
        </div>
      ),
    },
    {
      title: "Where are you?",
      hint: "So we can show food spots near you. You can skip this and add it later.",
      valid: true,
      content: <LocationPicker value={v.location} onChange={(l) => set("location", l)} />,
    },
  ];

  const summary = targets && (
    <div className="rounded-3xl border border-orange-500/30 bg-linear-to-br from-orange-500/15 to-transparent p-6">
      <div className="text-sm font-medium text-orange-300">Your daily targets</div>
      <div className="mt-3 flex flex-wrap items-end gap-x-8 gap-y-3">
        <div>
          <span className="text-4xl font-black text-white">{targets.kcal.toLocaleString()}</span>
          <span className="ml-1 text-zinc-400">kcal</span>
        </div>
        <div className="text-zinc-300">
          <b className="text-white">{targets.protein}g</b> protein ·{" "}
          <b className="text-white">{targets.carbs}g</b> carbs ·{" "}
          <b className="text-white">{targets.fat}g</b> fat
        </div>
      </div>
      <p className="mt-3 text-xs text-zinc-400">
        Maintenance is about {targets.tdee.toLocaleString()} kcal.
        {v.goal === "lose" && ` That's a ${targets.tdee - targets.kcal} kcal daily deficit.`}
        {v.goal === "gain" && ` That's a ${targets.kcal - targets.tdee} kcal daily surplus.`} An
        estimate, not medical advice.
      </p>
    </div>
  );

  if (mode === "edit") {
    return (
      <div className="space-y-10">
        {sections.map((s) => (
          <section key={s.title} className="space-y-4">
            <div>
              <h2 className="text-xl font-bold text-white">{s.title}</h2>
              <p className="text-sm text-zinc-400">{s.hint}</p>
            </div>
            {s.content}
          </section>
        ))}
        {summary}
        <button
          type="button"
          onClick={submit}
          disabled={pending || !bodyValid}
          className="flex h-14 w-full items-center justify-center gap-2 rounded-full bg-orange-500 text-lg font-bold text-white hover:bg-orange-600 disabled:opacity-50"
        >
          {pending && <Loader2 className="h-5 w-5 animate-spin" />} Save changes
        </button>
      </div>
    );
  }

  const current = sections[step];
  const last = step === sections.length - 1;
  return (
    <div className="space-y-8">
      <div className="flex gap-1.5" aria-label={`Step ${step + 1} of ${sections.length}`}>
        {sections.map((s, i) => (
          <div
            key={s.title}
            className={`h-1.5 flex-1 rounded-full ${i <= step ? "bg-orange-500" : "bg-white/10"}`}
          />
        ))}
      </div>
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-white">{current.title}</h1>
        <p className="mt-2 text-zinc-400">{current.hint}</p>
      </div>
      {current.content}
      {last && summary}
      <div className="flex gap-3">
        {step > 0 && (
          <button
            type="button"
            onClick={() => setStep(step - 1)}
            className="flex h-14 items-center gap-2 rounded-full border border-white/10 px-6 font-semibold text-white hover:bg-white/5"
          >
            <ArrowLeft className="h-5 w-5" /> Back
          </button>
        )}
        <button
          type="button"
          disabled={!current.valid || pending}
          onClick={() => (last ? submit() : setStep(step + 1))}
          className="flex h-14 flex-1 items-center justify-center gap-2 rounded-full bg-orange-500 text-lg font-bold text-white hover:bg-orange-600 disabled:opacity-50"
        >
          {pending && <Loader2 className="h-5 w-5 animate-spin" />}
          {last ? (v.location ? "Build my plan" : "Skip & build my plan") : "Continue"}
          {!last && <ArrowRight className="h-5 w-5" />}
        </button>
      </div>
    </div>
  );
}
