"use client";

import { useState } from "react";
import { Bar, BarChart, Cell, XAxis, YAxis } from "recharts";
import { Card, CardContent } from "@/components/ui/card";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { Heatmap, HeatLegend } from "@/components/heatmap";
import { Section } from "@/components/today-view";
import {
  AppState,
  DayStatus,
  buildStreak,
  cleanSince,
  countOn,
  countsByDay,
  countsOf,
  dayKeys,
  fmtDuration,
  rangePct,
  status,
} from "@/lib/habits";

type Range = 7 | 30 | 90;

const overallConfig = {
  pct: { label: "Completion", color: "var(--chart-accent)" },
} satisfies ChartConfig;

const STATUS_COLOR: Partial<Record<DayStatus, string>> = {
  done: "var(--heat-done)",
  slip: "var(--heat-slip)",
  miss: "var(--heat-miss)",
};

/** Short x-axis labels: weekday letters for 7 days, day-of-month ticks otherwise. */
function axisLabel(k: string, i: number, n: number): string {
  const d = new Date(k + "T00:00:00");
  if (n <= 7) return d.toLocaleDateString(undefined, { weekday: "narrow" });
  const step = n <= 30 ? 7 : 15;
  if (i % step === 0) return String(d.getDate());
  // mark today on the last bar, unless it would crowd the previous tick
  if (i === n - 1 && n - 1 - (Math.floor((n - 2) / step) * step) >= Math.ceil(step / 2)) {
    return String(d.getDate());
  }
  return "";
}

export function ProgressView({ state, now }: { state: AppState; now: Date }) {
  const [range, setRange] = useState<Range>(30);
  const keys = dayKeys(range);

  // Overall: share of habits completed each day
  const overall = keys.map((k, i) => {
    const active = state.habits.filter((h) => status(state, h, k) !== "none");
    const done = active.filter((h) => status(state, h, k) === "done").length;
    return {
      label: axisLabel(k, i, range),
      pct: active.length ? Math.round((done / active.length) * 100) : 0,
    };
  });

  const totalCheckins = keys.reduce(
    (sum, k) => sum + state.habits.filter((h) => status(state, h, k) === "done").length,
    0,
  );
  const avg = state.habits.length
    ? Math.round(state.habits.reduce((s, h) => s + rangePct(state, h, range), 0) / state.habits.length)
    : 0;
  const bestStreak = Math.max(0, ...state.habits.filter((h) => h.type === "build").map((h) => buildStreak(state, h.id)));

  if (!state.habits.length) {
    return (
      <Card className="glass rounded-3xl border-0 py-10 text-center">
        <CardContent>
          <p className="text-(--muted)">Add habits first and your charts will show up here.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-3">
      <ToggleGroup
        value={[String(range)]}
        onValueChange={(v: unknown[]) => v[0] && setRange(Number(v[0]) as Range)}
        className="glass grid w-full grid-cols-3 rounded-2xl p-1"
      >
        {([7, 30, 90] as Range[]).map((n) => (
          <ToggleGroupItem
            key={n}
            value={String(n)}
            className="h-9 rounded-xl text-sm font-semibold data-pressed:bg-white/70 data-pressed:shadow-sm dark:data-pressed:bg-white/15"
          >
            {n}D
          </ToggleGroupItem>
        ))}
      </ToggleGroup>

      <div className="grid grid-cols-3 gap-2.5">
        <Stat value={totalCheckins} label="Check-ins" />
        <Stat value={`${avg}%`} label="Avg completion" />
        <Stat value={`🔥 ${bestStreak}`} label="Best streak" />
      </div>

      <Card className="glass gap-2 rounded-3xl border-0 py-5">
        <CardContent className="px-4">
          <div className="px-1">
            <div className="font-semibold">Daily completion</div>
            <div className="text-xs text-(--muted)">Share of your habits done each day</div>
          </div>
          <ChartContainer config={overallConfig} className="mt-3 aspect-auto h-36 w-full">
            <BarChart data={overall} margin={{ top: 6, right: 4, bottom: 0, left: 0 }}>
              <XAxis dataKey="label" tickLine={false} axisLine={false} interval={0} tick={{ fontSize: 10 }} />
              <YAxis hide domain={[0, 100]} />
              <ChartTooltip
                cursor={{ fill: "var(--track)" }}
                content={<ChartTooltipContent hideLabel formatter={(v) => `${v}%`} />}
              />
              <Bar dataKey="pct" fill="var(--color-pct)" radius={[6, 6, 0, 0]} maxBarSize={22} isAnimationActive={false} />
            </BarChart>
          </ChartContainer>
        </CardContent>
      </Card>

      <Section title="Per habit">
        {state.habits.map((h) => {
          const pct = rangePct(state, h, range);
          const perDay = keys.map((k, i) => {
            const s = status(state, h, k);
            return {
              label: axisLabel(k, i, range),
              v: s === "none" || s === "pending" ? null : s === "done" ? 1 : 0,
              s,
            };
          });
          const config = { v: { label: h.type === "build" ? "Done" : "Clean", color: "var(--heat-done)" } } satisfies ChartConfig;
          return (
            <Card key={h.id} className="glass gap-3 rounded-3xl border-0 py-5">
              <CardContent className="space-y-3 px-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="truncate font-semibold">{h.name}</div>
                    <span className="mt-1 inline-block rounded-full border border-white/40 bg-white/40 px-2.5 py-0.5 text-[11px] font-semibold text-(--muted) dark:bg-white/10">
                      {h.type === "build" ? "✅ Build" : "🚫 Quit"}
                    </span>
                  </div>
                  <div className="text-right text-xs text-(--muted)">
                    {h.type === "build"
                      ? `🔥 ${buildStreak(state, h.id)} now`
                      : `${fmtDuration(now.getTime() - cleanSince(state, h))} clean`}
                  </div>
                </div>

                <div>
                  <div className="bg-linear-to-r from-(--accent) to-(--accent2) bg-clip-text text-4xl font-extrabold tracking-tight text-transparent">
                    {pct}%
                  </div>
                  <div className="text-xs text-(--muted)">
                    {h.type === "build" ? "done" : "clean"} in last {range} days
                  </div>
                  {h.type === "build" && (
                    <div className="mt-2 flex gap-2 text-[12px]">
                      <span className="rounded-full border border-white/40 bg-white/40 px-2.5 py-0.5 font-semibold dark:bg-white/10">
                        🔢 {countsOf(state, h.id).length} total
                      </span>
                      <span className="rounded-full border border-white/40 bg-white/40 px-2.5 py-0.5 font-semibold dark:bg-white/10">
                        {countOn(state, h.id)} today
                      </span>
                      <span className="rounded-full border border-white/40 bg-white/40 px-2.5 py-0.5 font-semibold dark:bg-white/10">
                        {countsByDay(state, h.id, keys).reduce((a, b) => a + b, 0)} in {range}d
                      </span>
                    </div>
                  )}
                </div>

                <ChartContainer config={config} className="aspect-auto h-14 w-full">
                  <BarChart data={perDay} margin={{ top: 2, right: 0, bottom: 0, left: 0 }}>
                    <XAxis dataKey="label" hide />
                    <YAxis hide domain={[0, 1]} />
                    <Bar dataKey="v" radius={[3, 3, 0, 0]} maxBarSize={14} isAnimationActive={false}>
                      {perDay.map((d, i) => (
                        <Cell key={i} fill={STATUS_COLOR[d.s] ?? "var(--heat-miss)"} />
                      ))}
                    </Bar>
                  </BarChart>
                </ChartContainer>

                <Heatmap state={state} habit={h} />
              </CardContent>
            </Card>
          );
        })}
      </Section>

      <Card className="glass rounded-3xl border-0 py-4">
        <CardContent className="px-5">
          <HeatLegend />
        </CardContent>
      </Card>
    </div>
  );
}

function Stat({ value, label }: { value: string | number; label: string }) {
  return (
    <Card className="glass gap-0 rounded-2xl border-0 py-3 text-center">
      <CardContent className="px-2">
        <div className="text-xl font-bold tracking-tight">{value}</div>
        <div className="text-[11px] text-(--muted)">{label}</div>
      </CardContent>
    </Card>
  );
}
