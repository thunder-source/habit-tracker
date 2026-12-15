"use client";

import { TriangleAlert } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Heatmap, HeatLegend } from "@/components/heatmap";
import type { HabitActions } from "@/lib/store";
import type { ConfirmRequest } from "@/components/confirm-dialog";
import {
  AppState,
  DAY,
  cleanSince,
  fmtDuration,
  quitBest,
  rangePct,
  slipsOf,
} from "@/lib/habits";

interface Props {
  state: AppState;
  now: Date;
  actions: HabitActions;
  ask: (req: ConfirmRequest) => void;
}

const fmtTime = (t: number) =>
  new Date(t).toLocaleString(undefined, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

export function QuitView({ state, now, actions, ask }: Props) {
  const quits = state.habits.filter((h) => h.type === "quit");

  if (!quits.length) {
    return (
      <Card className="glass rounded-3xl border-0 py-10 text-center">
        <CardContent>
          <p className="text-(--muted)">
            No quit habits yet. In Habits, add one with type &quot;Quit&quot;.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
      {quits.map((h) => {
        const ms = now.getTime() - cleanSince(state, h);
        const days = Math.floor(ms / DAY);
        const slips = slipsOf(state, h.id);
        const recent = slips.slice(-5).reverse();

        return (
          <Card key={h.id} className="glass gap-4 rounded-3xl border-0 py-5">
            <CardContent className="space-y-4 px-5">
              <div>
                <div className="font-semibold">{h.name}</div>
                <div className="mt-2 bg-linear-to-br from-(--accent) to-(--accent2) bg-clip-text text-6xl leading-none font-extrabold tracking-tight text-transparent">
                  {days}
                </div>
                <div className="mt-1 text-xs text-(--muted)">
                  days clean · since {fmtTime(cleanSince(state, h))}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <MiniStat value={fmtDuration(quitBest(state, h))} label="Longest clean" />
                <MiniStat value={slips.length} label="Total slips" />
                <MiniStat value={`${rangePct(state, h, 30)}%`} label="Clean (30d)" />
              </div>

              <Heatmap state={state} habit={h} />
              <HeatLegend />

              {recent.length > 0 && (
                <ul className="divide-y divide-white/30 text-[13px] text-(--muted)">
                  {recent.map((t) => (
                    <li key={t} className="py-2">
                      Slip on {fmtTime(t)}
                    </li>
                  ))}
                </ul>
              )}

              <Button
                variant="outline"
                className="h-11 w-full rounded-2xl border-white/50 bg-white/50 font-semibold text-red-500 dark:bg-white/10"
                onClick={() =>
                  ask({
                    title: "Log a slip?",
                    description: "Your clean timer will reset to zero from now.",
                    actionLabel: "Log slip",
                    destructive: true,
                    onConfirm: () => {
                      actions.logSlip(h.id);
                      toast("Slip logged. Restart now, one hour at a time.");
                    },
                  })
                }
              >
                <TriangleAlert className="size-4" /> I slipped
              </Button>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}

function MiniStat({ value, label }: { value: string | number; label: string }) {
  return (
    <div className="rounded-2xl border border-white/40 bg-white/40 p-2.5 text-center dark:bg-white/10">
      <div className="text-[15px] font-bold">{value}</div>
      <div className="text-[11px] text-(--muted)">{label}</div>
    </div>
  );
}
