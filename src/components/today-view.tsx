"use client";

import { Check, Flame, Clock, Minus, Plus, ShieldCheck, TriangleAlert } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { HabitActions } from "@/lib/store";
import type { ConfirmRequest } from "@/components/confirm-dialog";
import {
  AppState,
  Habit,
  buildStreak,
  cleanSince,
  countOn,
  countsOf,
  fmtDuration,
  isDone,
  isSlotDone,
  slotLabel,
} from "@/lib/habits";
import { formatTime } from "@/components/time-picker";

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
            if (h.times.length > 1) {
              return <SlotCard key={h.id} habit={h} state={state} actions={actions} />;
            }
            return (
              <div
                key={h.id}
                className={`glass flex w-full items-center gap-3 rounded-3xl p-4 ${done ? "opacity-90" : ""}`}
              >
              <button
                type="button"
                onClick={() => {
                  actions.setToday(h.id, !done);
                  if (!done) toast.success(`${h.name} done. Keep it up! 🔥`);
                }}
                className="flex min-w-0 flex-1 items-center gap-4 text-left transition-transform active:scale-[0.985]"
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
                    {h.times.length > 0 && (
                      <span className="inline-flex items-center gap-1">
                        <Clock className="size-3.5" />
                        {formatTime(h.times[0])}
                      </span>
                    )}
                  </span>
                </span>
              </button>
              <CounterControl habit={h} state={state} actions={actions} />
              </div>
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

/** A habit with several reminder times (e.g. skin care morning + evening): one toggle per slot. */
function SlotCard({ habit, state, actions }: { habit: Habit; state: AppState; actions: HabitActions }) {
  const doneSlots = habit.times.filter((t) => isSlotDone(state, habit.id, t)).length;
  const allDone = doneSlots === habit.times.length;
  return (
    <div className={`glass rounded-3xl p-4 ${allDone ? "opacity-90" : ""}`}>
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className={`truncate text-[17px] font-semibold ${allDone ? "line-through opacity-60" : ""}`}>
            {habit.name}
          </div>
          <div className="mt-0.5 flex items-center gap-1 text-[13px] text-(--muted)">
            <Flame className="size-3.5 text-orange-500" />
            {buildStreak(state, habit.id)} day streak
          </div>
        </div>
        <span className="shrink-0 text-xs font-semibold text-(--muted)">
          {doneSlots}/{habit.times.length}
        </span>
      </div>

      <div className="mt-3 grid gap-2" style={{ gridTemplateColumns: `repeat(${habit.times.length}, minmax(0, 1fr))` }}>
        {habit.times.map((t) => {
          const done = isSlotDone(state, habit.id, t);
          return (
            <button
              key={t}
              type="button"
              onClick={() => {
                actions.setSlot(habit.id, t, !done);
                if (!done) toast.success(`${habit.name} · ${slotLabel(t)} done 🔥`);
              }}
              className={`touch-manipulation flex h-12 items-center justify-center gap-2 rounded-2xl border text-sm font-semibold transition-colors ${
                done
                  ? "border-transparent bg-linear-to-br from-emerald-300 to-green-500 text-white shadow-[0_6px_16px_rgba(34,197,94,.35)]"
                  : "border-white/40 bg-white/40 text-(--text) dark:bg-white/10"
              }`}
            >
              {done ? <Check className="size-4" strokeWidth={3} /> : null}
              <span className="truncate">
                {slotLabel(t)} · {formatTime(t)}
              </span>
            </button>
          );
        })}
      </div>
      <div className="mt-3 flex justify-end">
        <CounterControl habit={habit} state={state} actions={actions} />
      </div>
    </div>
  );
}

/** "− [today] +" control to count how many times a habit was done. Undo removes today's last count. */
function CounterControl({ habit, state, actions }: { habit: Habit; state: AppState; actions: HabitActions }) {
  const today = countOn(state, habit.id);
  const total = countsOf(state, habit.id).length;
  return (
    <div className="flex shrink-0 items-center gap-1.5">
      <Button
        type="button"
        variant="outline"
        size="icon"
        className="size-9 rounded-xl border-white/50 bg-white/50 dark:bg-white/10"
        aria-label={`Undo one count for ${habit.name}`}
        disabled={today === 0}
        onClick={() => actions.removeCount(habit.id)}
      >
        <Minus className="size-4" />
      </Button>
      <div className="min-w-[56px] text-center leading-tight">
        <div className="text-lg font-bold tabular-nums">{today}</div>
        <div className="text-[10px] whitespace-nowrap text-(--muted)">today · {total} total</div>
      </div>
      <Button
        type="button"
        variant="outline"
        size="icon"
        className="size-9 rounded-xl border-white/50 bg-white/50 dark:bg-white/10"
        aria-label={`Count one ${habit.name}`}
        onClick={() => {
          actions.addCount(habit.id);
          toast.success(`${habit.name}: ${today + 1} today 👍`);
        }}
      >
        <Plus className="size-4" />
      </Button>
    </div>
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
