"use client";

import { Check, Flame, Clock, ShieldCheck, TriangleAlert } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { HabitActions } from "@/lib/store";
import type { ConfirmRequest } from "@/components/confirm-dialog";
import {
  AppState,
  buildStreak,
  cleanSince,
  fmtDuration,
  isDone,
} from "@/lib/habits";

interface Props {
  state: AppState;
  now: Date;
  actions: HabitActions;
  ask: (req: ConfirmRequest) => void;
}

export function TodayView({ state, now, actions, ask }: Props) {
  if (!state.habits.length) {
    return <EmptyState />;
  }

  const builds = state.habits.filter((h) => h.type === "build");
  const quits = state.habits.filter((h) => h.type === "quit");
  const doneCount = state.habits.filter((h) => isDone(state, h.id)).length;
  const pct = Math.round((doneCount / state.habits.length) * 100);

  return (
    <div className="space-y-3">
      <Card className="glass gap-3 rounded-3xl border-0 py-4">
        <CardContent className="space-y-2 px-5">
          <div className="flex items-baseline justify-between">
            <span className="text-sm font-semibold">Today&apos;s progress</span>
            <span className="text-sm text-(--muted)">
              {doneCount}/{state.habits.length} done
            </span>
          </div>
          <Progress value={pct} className="h-2.5 bg-(--track)" />
        </CardContent>
      </Card>

      {builds.length > 0 && (
        <Section title="Build">
          {builds.map((h) => {
            const done = isDone(state, h.id);
            return (
              <button
                key={h.id}
                type="button"
                onClick={() => {
                  actions.setToday(h.id, !done);
                  if (!done) toast.success(`${h.name} done. Keep it up! 🔥`);
                }}
                className={`glass flex w-full items-center gap-4 rounded-3xl p-4 text-left transition-transform active:scale-[0.985] ${
                  done ? "opacity-90" : ""
                }`}
              >
                <span
                  className={`grid size-8 shrink-0 place-items-center rounded-full border transition-colors ${
                    done
                      ? "border-transparent bg-linear-to-br from-emerald-300 to-green-500 text-white shadow-[0_6px_16px_rgba(34,197,94,.4)]"
                      : "border-(--glass-border) bg-(--glass-solid)"
                  }`}
                >
                  {done && <Check className="size-4" strokeWidth={3} />}
                </span>
                <span className="min-w-0 flex-1">
                  <span
                    className={`block truncate text-[17px] font-semibold ${
                      done ? "line-through opacity-60" : ""
                    }`}
                  >
                    {h.name}
                  </span>
                  <span className="mt-0.5 flex items-center gap-3 text-[13px] text-(--muted)">
                    <span className="inline-flex items-center gap-1">
                      <Flame className="size-3.5 text-orange-500" />
                      {buildStreak(state, h.id)} day streak
                    </span>
                    {h.time && (
                      <span className="inline-flex items-center gap-1">
                        <Clock className="size-3.5" />
                        {h.time}
                      </span>
                    )}
                  </span>
                </span>
              </button>
            );
          })}
        </Section>
      )}

      {quits.length > 0 && (
        <Section title="Quit">
          {quits.map((h) => {
            const ok = isDone(state, h.id);
            const clean = now.getTime() - cleanSince(state, h);
            return (
              <Card key={h.id} className="glass gap-3 rounded-3xl border-0 py-4">
                <CardContent className="space-y-3 px-5">
                  <div>
                    <div className="text-[17px] font-semibold">{h.name}</div>
                    <div className="text-[13px] text-(--muted)">
                      Clean for {fmtDuration(clean)}
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <Button
                      variant="outline"
                      className={`h-11 rounded-2xl border-white/50 bg-white/50 font-semibold dark:bg-white/10 ${
                        ok ? "border-transparent bg-linear-to-br from-emerald-300 to-green-600 text-white" : ""
                      }`}
                      disabled={ok}
                      onClick={() => {
                        actions.setToday(h.id, true);
                        toast.success("Nice. One more clean day 💪");
                      }}
                    >
                      <ShieldCheck className="size-4" />
                      {ok ? "Clean today" : "Stayed clean"}
                    </Button>
                    <Button
                      variant="outline"
                      className="h-11 rounded-2xl border-white/50 bg-white/50 font-semibold text-red-500 dark:bg-white/10"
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
                      <TriangleAlert className="size-4" />
                      I slipped
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </Section>
      )}
    </div>
  );
}

/** Titled group. Single column on phones, 2-3 columns on tablet/desktop (override with `cols`). */
export function Section({
  title,
  children,
  cols = "md:grid-cols-2 xl:grid-cols-3",
}: {
  title: string;
  children: React.ReactNode;
  cols?: string;
}) {
  return (
    <section className="space-y-3 pt-2">
      <h2 className="px-1 text-[12px] font-semibold tracking-[0.08em] text-(--muted) uppercase">
        {title}
      </h2>
      <div className={`grid gap-3 ${cols}`}>{children}</div>
    </section>
  );
}

export function EmptyState() {
  return (
    <Card className="glass items-center gap-2 rounded-3xl border-0 py-10 text-center">
      <CardContent className="space-y-2">
        <div className="text-5xl">🌱</div>
        <p className="text-(--muted)">No habits yet. Open Habits and add your first one.</p>
        <Badge variant="secondary" className="mx-auto">
          Tip: add a reminder time too
        </Badge>
      </CardContent>
    </Card>
  );
}
