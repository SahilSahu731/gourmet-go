"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Armchair,
  ArrowLeft,
  ArrowRight,
  Bike,
  Carrot,
  Check,
  ChefHat,
  Cookie,
  Drumstick,
  Dumbbell,
  Fish,
  Flame,
  Footprints,
  Loader2,
  Salad,
  Sprout,
  Store,
  Utensils,
  UtensilsCrossed,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";
import type { Activity, CookPreference, DietType, Goal, Sex } from "@/db/schema";
import { computeTargets } from "@/lib/plan/targets";
import { saveProfile } from "@/app/onboarding/actions";
import { btn, field } from "@/lib/ui";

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
};

const ACTIVITIES: { value: Activity; title: string; body: string; icon: LucideIcon }[] = [
  { value: "sedentary", title: "Mostly sitting", body: "Desk job or studying, little exercise", icon: Armchair },
  { value: "light", title: "Lightly active", body: "Walking around, exercise 1–3 days a week", icon: Footprints },
  { value: "moderate", title: "Moderately active", body: "Exercise 3–5 days a week", icon: Bike },
  { value: "active", title: "Very active", body: "Hard training 6–7 days a week", icon: Dumbbell },
  { value: "very_active", title: "Athlete / physical job", body: "Training twice a day or manual work", icon: Zap },
];
const GOALS: { value: Goal; title: string; body: string; icon: LucideIcon }[] = [
  { value: "lose", title: "Lose fat", body: "Steady deficit, high protein to keep muscle", icon: Flame },
  { value: "maintain", title: "Eat better", body: "Stay at your weight, eat balanced", icon: Salad },
  { value: "gain", title: "Build muscle", body: "Small surplus with plenty of protein", icon: Dumbbell },
];
const DIETS: { value: DietType; title: string; icon: LucideIcon }[] = [
  { value: "any", title: "I eat everything", icon: Drumstick },
  { value: "pescatarian", title: "Pescatarian", icon: Fish },
  { value: "vegetarian", title: "Vegetarian", icon: Carrot },
  { value: "vegan", title: "Vegan", icon: Sprout },
];
const COOKING: { value: CookPreference; title: string; body: string; icon: LucideIcon }[] = [
  { value: "mostly_cook", title: "I mostly cook", body: "Plan recipes for most meals", icon: ChefHat },
  { value: "mix", title: "A mix", body: "Cook some meals, eat out for lunch", icon: Utensils },
  { value: "mostly_eat_out", title: "I mostly eat out", body: "Plan meals out with a calorie and protein budget", icon: Store },
];

function Option({
  selected,
  onClick,
  title,
  body,
  icon: Icon,
}: {
  selected: boolean;
  onClick: () => void;
  title: string;
  body?: string;
  icon?: LucideIcon;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={`group flex w-full items-center gap-3.5 rounded-[20px] border p-3.5 text-left transition-all duration-200 active:scale-[0.99] ${
        selected
          ? "border-tint/60 bg-[linear-gradient(135deg,rgb(255_160_60/0.14),rgb(255_106_20/0.03))] shadow-[0_16px_40px_-24px_rgb(255_140_40/0.8)]"
          : "border-white/[0.08] bg-[#0c0c0d] hover:border-white/20"
      }`}
    >
      {Icon && (
        <span
          className={`flex size-11 shrink-0 items-center justify-center rounded-2xl transition-colors duration-200 ${
            selected ? "bg-brand text-primary-foreground" : "bg-white/[0.06] text-muted-foreground group-hover:text-foreground"
          }`}
        >
          <Icon className="size-5" />
        </span>
      )}
      <span className="min-w-0 flex-1">
        <span className="block type-headline">{title}</span>
        {body && <span className="mt-0.5 block type-subhead text-muted-foreground">{body}</span>}
      </span>
      <span
        className={`flex size-[22px] shrink-0 items-center justify-center rounded-full transition-all duration-200 ${
          selected ? "scale-100 bg-brand" : "scale-90 ring-[1.5px] ring-inset ring-white/25"
        }`}
        aria-hidden
      >
        {selected && <Check className="size-3.5 text-primary-foreground" strokeWidth={3} />}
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
      <span className="px-1 type-subhead font-medium">{label}</span>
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
          className={`${field} pr-14 tabular-nums`}
        />
        <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 type-subhead text-muted-foreground">
          {suffix}
        </span>
      </span>
      {invalid && (
        <span className="mt-1 block px-1 type-footnote text-destructive">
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
  const [saved, setSaved] = useState<ProfileValues>({ ...DEFAULTS, ...initial });
  const dirty = JSON.stringify(saved) !== JSON.stringify(v);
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

  const savedTargets = useMemo(
    () =>
      saved.birthYear !== "" && saved.heightCm !== "" && saved.weightKg !== ""
        ? computeTargets({
            sex: saved.sex,
            birthYear: Number(saved.birthYear),
            heightCm: Number(saved.heightCm),
            weightKg: Number(saved.weightKg),
            activity: saved.activity,
            goal: saved.goal,
          })
        : null,
    [saved],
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
      });
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success(mode === "edit" ? "Saved. Your targets and plan are updated." : "Your plan is ready!");
      if (mode === "edit") {
        setSaved({ ...v });
        router.refresh();
        return;
      }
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
              icon={a.icon}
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
                icon={g.icon}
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
                icon={d.icon}
              />
            ))}
          </div>
        </div>
      ),
    },
    {
      title: "How do you eat?",
      hint: "Decides which meals we plan as recipes and which as meals out with a calorie and protein budget.",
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
                icon={c.icon}
              />
            ))}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Option
              selected={v.mealsPerDay === 3}
              onClick={() => set("mealsPerDay", 3)}
              title="3 meals"
              body="Breakfast, lunch, dinner"
              icon={UtensilsCrossed}
            />
            <Option
              selected={v.mealsPerDay === 4}
              onClick={() => set("mealsPerDay", 4)}
              title="3 meals + snack"
              body="Add an afternoon snack"
              icon={Cookie}
            />
          </div>
        </div>
      ),
    },
  ];

  const summary = targets && (
    <div className="relative overflow-hidden rounded-[28px] border border-tint/25 bg-[radial-gradient(ellipse_at_0%_0%,rgb(255_140_40/0.18),transparent_60%),linear-gradient(180deg,#110c07,#080808)] p-6 sm:p-7">
      <div aria-hidden className="absolute -right-16 -top-16 size-56 rounded-full bg-[#ff7a1a]/15 blur-3xl" />
      <div className="relative type-eyebrow text-tint">Your daily targets</div>
      <div className="relative mt-3 font-display text-[56px] font-bold leading-none tracking-[-0.05em] tabular-nums">
        <span className="text-gradient-brand">{targets.kcal.toLocaleString()}</span>
        <span className="ml-2 text-lg font-semibold tracking-normal text-muted-foreground">kcal</span>
      </div>
      {mode === "edit" && savedTargets && savedTargets.kcal !== targets.kcal && (
        <p className="relative mt-2 inline-flex items-center gap-1.5 rounded-full bg-white/[0.06] px-2.5 py-1 type-caption tabular-nums text-muted-foreground">
          was {savedTargets.kcal.toLocaleString()} ·{" "}
          <span className={targets.kcal > savedTargets.kcal ? "text-tint" : "text-protein"}>
            {targets.kcal > savedTargets.kcal ? "+" : "−"}
            {Math.abs(targets.kcal - savedTargets.kcal)} kcal
          </span>
        </p>
      )}
      <dl className="relative mt-6 grid grid-cols-3 gap-4">
        {(
          [
            ["Protein", targets.protein, "var(--protein)", targets.protein * 4],
            ["Carbs", targets.carbs, "var(--carbs)", targets.carbs * 4],
            ["Fat", targets.fat, "var(--fat)", targets.fat * 9],
          ] as const
        ).map(([label, g, color, kcal]) => (
          <div key={label}>
            <dt className="flex items-center gap-1.5 type-caption font-semibold uppercase tracking-wide text-muted-foreground">
              <span className="size-2 rounded-full" style={{ background: color }} aria-hidden />
              {label}
            </dt>
            <dd className="mt-1 font-display text-2xl font-bold tabular-nums tracking-tight">{g} g</dd>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/[0.07]">
              <div className="bar-progress h-full rounded-full" style={{ width: `${Math.min(100, (kcal / targets.kcal) * 100)}%`, background: color }} />
            </div>
          </div>
        ))}
      </dl>
      <p className="relative mt-6 border-t border-white/10 pt-4 type-footnote text-muted-foreground">
        Maintenance is about {targets.tdee.toLocaleString()} kcal.
        {v.goal === "lose" && ` That's a ${targets.tdee - targets.kcal} kcal daily deficit.`}
        {v.goal === "gain" && ` That's a ${targets.kcal - targets.tdee} kcal daily surplus.`} An
        estimate, not medical advice.
      </p>
    </div>
  );

  if (mode === "edit") {
    const section = sections[step];
    return (
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0">
          <div role="tablist" aria-label="Profile sections" className="no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
            {sections.map((s, i) => (
              <button
                key={s.title}
                type="button"
                role="tab"
                aria-selected={step === i}
                onClick={() => setStep(i)}
                className={`inline-flex h-10 shrink-0 items-center gap-2 rounded-full px-4 type-subhead font-medium transition-colors ${
                  step === i ? "bg-foreground text-background" : "bg-card text-muted-foreground ring-1 ring-inset ring-border hover:text-foreground"
                }`}
              >
                <span className={`flex size-5 items-center justify-center rounded-full text-[11px] font-bold ${step === i ? "bg-background text-foreground" : "bg-white/[0.08]"}`}>{i + 1}</span>
                {s.title}
              </button>
            ))}
          </div>
          <section key={section.title} role="tabpanel" className="rise mt-4 space-y-5 rounded-[28px] border border-white/[0.07] bg-[linear-gradient(180deg,#0d0d0e,#080808)] p-5 sm:p-7">
            <div>
              <h2 className="type-title3">{section.title}</h2>
              <p className="mt-0.5 type-subhead text-muted-foreground">{section.hint}</p>
            </div>
            {section.content}
            <div className="flex justify-between gap-2 border-t border-white/[0.06] pt-5">
              <button type="button" onClick={() => setStep(step - 1)} disabled={step === 0} className={btn("ghost", "sm")}>
                <ArrowLeft /> Back
              </button>
              {step < sections.length - 1 && (
                <button type="button" onClick={() => setStep(step + 1)} className={btn("secondary", "sm")}>
                  {sections[step + 1].title} <ArrowRight />
                </button>
              )}
            </div>
          </section>
        </div>
        <aside className="space-y-3 lg:sticky lg:top-[calc(var(--nav-h)+1rem)]">
          {summary}
          <button type="button" onClick={submit} disabled={pending || !bodyValid || !dirty} className={`${btn("primary", "lg")} w-full`}>
            {pending ? <Loader2 className="animate-spin" /> : <Check strokeWidth={2.75} />} {dirty ? "Save changes" : "All saved"}
          </button>
          {dirty && (
            <button type="button" onClick={() => setV(saved)} className={`${btn("ghost", "sm")} w-full`}>
              Undo changes
            </button>
          )}
        </aside>
      </div>
    );
  }

  const current = sections[step];
  const last = step === sections.length - 1;
  return (
    <div className="space-y-8">
      <div>
        <div
          className="flex gap-1.5"
          role="progressbar"
          aria-valuemin={1}
          aria-valuemax={sections.length}
          aria-valuenow={step + 1}
          aria-label={`Step ${step + 1} of ${sections.length}`}
        >
          {sections.map((s, i) => (
            <div
              key={s.title}
              className={`h-1.5 flex-1 rounded-full transition-all duration-500 ${i <= step ? "bg-brand shadow-[0_0_12px_rgb(255_140_40/0.6)]" : "bg-fill-strong"}`}
            />
          ))}
        </div>
        <p className="mt-3 type-footnote font-medium tabular-nums text-muted-foreground">
          Step {step + 1} of {sections.length}
        </p>
      </div>
      <div key={step} className="rise space-y-8">
        <div>
          <h1 className="type-large-title">{current.title}</h1>
          <p className="mt-2 type-callout text-muted-foreground">{current.hint}</p>
        </div>
        {current.content}
      </div>
      {last && summary}
      <div className="flex gap-3">
        {step > 0 && (
          <button
            type="button"
            onClick={() => setStep(step - 1)}
            className={btn("secondary", "lg")}
          >
            <ArrowLeft /> Back
          </button>
        )}
        <button
          type="button"
          disabled={!current.valid || pending}
          onClick={() => (last ? submit() : setStep(step + 1))}
          className={`${btn("primary", "lg")} flex-1`}
        >
          {pending && <Loader2 className="animate-spin" />}
          {last ? "Build my plan" : "Continue"}
          {!last && <ArrowRight />}
        </button>
      </div>
    </div>
  );
}
