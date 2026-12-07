"use client";

import { Bar, BarChart, CartesianGrid, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export interface DailyPoint {
  day: string;
  label: string;
  value: number;
  logged: boolean;
}

/** Validated (dark surface) chart steps. Text never wears these. */
export const CHART = {
  energy: "#f08a1c",
  protein: "#5e97f2",
  carbs: "#26b083",
  fat: "#a682ef",
} as const;

function Tip({ active, payload, unit, target }: { active?: boolean; payload?: { payload: DailyPoint }[]; unit: string; target: number }) {
  if (!active || !payload?.length) return null;
  const p = payload[0].payload;
  return (
    <div className="rounded-xl border border-white/10 bg-elevated px-3 py-2 shadow-[0_20px_40px_-10px_rgb(0_0_0/0.8)]">
      <p className="type-caption text-muted-foreground">{p.label}</p>
      {p.logged ? (
        <p className="type-subhead font-semibold tabular-nums">
          {Math.round(p.value).toLocaleString()} {unit}
          <span className="ml-1.5 font-normal text-muted-foreground">{Math.round((p.value / target) * 100)}% of target</span>
        </p>
      ) : (
        <p className="type-subhead text-muted-foreground">Nothing logged</p>
      )}
    </div>
  );
}

export default function DailyChart({ data, target, unit, color, label }: { data: DailyPoint[]; target: number; unit: string; color: string; label: string }) {
  const max = Math.max(target * 1.25, ...data.map((d) => d.value));
  return (
    <div className="h-[220px] w-full" role="img" aria-label={`${label} per day for the last ${data.length} days, with your target of ${target} ${unit}`}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 4, bottom: 0, left: -8 }} barCategoryGap={2}>
          <CartesianGrid vertical={false} stroke="rgb(255 255 255 / 0.06)" />
          <XAxis
            dataKey="label"
            tickLine={false}
            axisLine={false}
            interval="preserveStartEnd"
            minTickGap={24}
            tick={{ fill: "#8a8a8a", fontSize: 11 }}
          />
          <YAxis
            tickLine={false}
            axisLine={false}
            width={44}
            domain={[0, Math.ceil(max / 100) * 100]}
            tick={{ fill: "#8a8a8a", fontSize: 11 }}
            tickFormatter={(v: number) => v.toLocaleString()}
          />
          <Tooltip cursor={{ fill: "rgb(255 255 255 / 0.04)" }} content={<Tip unit={unit} target={target} />} />
          <ReferenceLine
            y={target}
            stroke="rgb(245 245 243 / 0.45)"
            strokeWidth={1}
            label={{ value: `Target ${target.toLocaleString()}`, position: "insideTopRight", fill: "#bdbdbd", fontSize: 11 }}
          />
          <Bar dataKey="value" fill={color} radius={[4, 4, 0, 0]} maxBarSize={24} isAnimationActive />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
