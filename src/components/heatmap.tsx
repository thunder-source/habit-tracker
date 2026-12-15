"use client";

import { cn } from "@/lib/utils";
import { AppState, DayStatus, Habit, dayKeys, status } from "@/lib/habits";

const CELL: Record<DayStatus, string> = {
  done: "bg-(--heat-done) shadow-[0_2px_6px_rgba(52,199,123,.35)]",
  slip: "bg-(--heat-slip) shadow-[0_2px_6px_rgba(239,68,68,.35)]",
  pending: "bg-(--heat-pending)",
  miss: "bg-(--heat-miss)",
  none: "bg-transparent",
};

const LABEL: Record<DayStatus, string> = {
  done: "Done / clean",
  slip: "Slip",
  pending: "Today",
  miss: "Missed",
  none: "",
};

/** 13-week calendar grid for one habit. Columns are weeks, rows are weekdays (Sun to Sat). */
export function Heatmap({ state, habit, weeks = 13 }: { state: AppState; habit: Habit; weeks?: number }) {
  const days = weeks * 7;
  const keys = dayKeys(days);
  const first = new Date();
  first.setDate(first.getDate() - (days - 1));

  const cells: { s: DayStatus; k: string }[] = [];
  for (let i = 0; i < first.getDay(); i++) cells.push({ s: "none", k: "" });
  for (const k of keys) cells.push({ s: status(state, habit, k), k });
  while (cells.length % 7) cells.push({ s: "none", k: "" });

  return (
    <div className="space-y-2">
      <div
        role="img"
        aria-label={`Calendar for ${habit.name}`}
        className="grid grid-flow-col auto-cols-fr grid-rows-7 gap-1"
      >
        {cells.map((c, i) => (
          <span
            key={i}
            title={c.k ? `${c.k}: ${LABEL[c.s]}` : undefined}
            className={cn("aspect-square rounded-[5px]", CELL[c.s])}
          />
        ))}
      </div>
    </div>
  );
}

export function HeatLegend() {
  const items: DayStatus[] = ["done", "slip", "miss", "pending"];
  return (
    <div className="flex flex-wrap gap-3 text-xs text-(--muted)">
      {items.map((s) => (
        <span key={s} className="inline-flex items-center gap-1.5">
          <span className={cn("inline-block size-2.5 rounded-[3px]", CELL[s])} />
          {LABEL[s]}
        </span>
      ))}
    </div>
  );
}
