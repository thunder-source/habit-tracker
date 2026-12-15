"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { AppState, Habit, HabitType, emptyState, todayStr } from "./habits";

const KEY = "habit-tracker-v1";

export interface HabitInput {
  name: string;
  type: HabitType;
  times: string[];
  repeatMin: number;
}

/** Upgrade data saved by older versions (single `time`, boolean `fired`). */
type StoredHabit = Omit<Habit, "times" | "repeatMin"> & {
  times?: string[];
  time?: string; // v1 field
  repeatMin?: number;
};

function migrate(raw: Partial<Omit<AppState, "habits">> & { habits: StoredHabit[] }): AppState {
  const habits: Habit[] = raw.habits.map((h) => ({
    id: h.id,
    name: h.name,
    type: h.type,
    createdAt: h.createdAt,
    times: Array.isArray(h.times) ? h.times : h.time ? [h.time] : [],
    repeatMin: h.repeatMin ?? 0,
  }));
  return {
    ...emptyState(),
    habits,
    logs: raw.logs ?? {},
    slotLogs: raw.slotLogs ?? {},
    slips: raw.slips ?? {},
    nudges: raw.nudges ?? {},
  };
}

function loadState(): AppState {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "null");
    if (raw && Array.isArray(raw.habits)) return migrate(raw);
  } catch {
    /* corrupted storage: start fresh */
  }
  return emptyState();
}

/** Local-first store backed by localStorage. Loads after mount to avoid SSR mismatch. */
export function useHabitStore() {
  const [state, setState] = useState<AppState>(emptyState);
  const [ready, setReady] = useState(false);

  // One-time load after mount (not during render) so server and client markup match.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setState(loadState());
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch {
      toast.error("Could not save (storage blocked or full)");
    }
  }, [state, ready]);

  const addHabit = useCallback((input: HabitInput) => {
    const habit: Habit = { id: crypto.randomUUID(), ...input, createdAt: Date.now() };
    setState((s) => ({ ...s, habits: [...s.habits, habit] }));
  }, []);

  const updateHabit = useCallback((id: string, input: HabitInput) => {
    setState((s) => {
      const t = todayStr();
      const habits = s.habits.map((h) => (h.id === id ? { ...h, ...input } : h));
      // today's "all done" flag depends on the slots, so recompute it
      const updated = habits.find((h) => h.id === id);
      const slots = s.slotLogs[t] ?? {};
      const allDone = !!updated && updated.times.every((x) => !!slots[`${id}|${x}`]);
      return {
        ...s,
        habits,
        logs: updated?.times.length
          ? { ...s.logs, [t]: { ...(s.logs[t] ?? {}), [id]: allDone } }
          : s.logs,
      };
    });
  }, []);

  const deleteHabit = useCallback((id: string) => {
    setState((s) => {
      const strip = <T,>(rows: Record<string, Record<string, T>>) =>
        Object.fromEntries(
          Object.entries(rows).map(([d, row]) => [
            d,
            Object.fromEntries(Object.entries(row).filter(([k]) => k !== id && !k.startsWith(`${id}|`))),
          ]),
        ) as Record<string, Record<string, T>>;
      const slips = { ...s.slips };
      delete slips[id];
      return {
        ...s,
        habits: s.habits.filter((h) => h.id !== id),
        logs: strip(s.logs),
        slotLogs: strip(s.slotLogs),
        slips,
      };
    });
  }, []);

  /** Mark a whole habit done/undone for today (all of its slots too). */
  const setToday = useCallback((id: string, value: boolean) => {
    const t = todayStr();
    setState((s) => {
      const habit = s.habits.find((h) => h.id === id);
      const slots = { ...(s.slotLogs[t] ?? {}) };
      for (const time of habit?.times ?? []) slots[`${id}|${time}`] = value;
      return {
        ...s,
        logs: { ...s.logs, [t]: { ...(s.logs[t] ?? {}), [id]: value } },
        slotLogs: { ...s.slotLogs, [t]: slots },
      };
    });
  }, []);

  /** Mark one reminder slot (e.g. morning) done/undone; the habit is done when every slot is. */
  const setSlot = useCallback((id: string, time: string, value: boolean) => {
    const t = todayStr();
    setState((s) => {
      const habit = s.habits.find((h) => h.id === id);
      const slots = { ...(s.slotLogs[t] ?? {}), [`${id}|${time}`]: value };
      const allDone = (habit?.times ?? []).every((x) => !!slots[`${id}|${x}`]);
      return {
        ...s,
        logs: { ...s.logs, [t]: { ...(s.logs[t] ?? {}), [id]: allDone } },
        slotLogs: { ...s.slotLogs, [t]: slots },
      };
    });
  }, []);

  /** Record a slip now: resets the clean timer and clears today's clean check. */
  const logSlip = useCallback((id: string) => {
    setState((s) => ({
      ...s,
      slips: { ...s.slips, [id]: [...(s.slips[id] ?? []), Date.now()] },
    }));
    setToday(id, false);
  }, [setToday]);

  /** Record that reminders were just shown. Keeps only today's entries. */
  const markNudged = useCallback((shown: { key: string; count: number }[]) => {
    if (!shown.length) return;
    const today = todayStr();
    const at = Date.now();
    setState((s) => {
      const nudges: AppState["nudges"] = {};
      for (const [k, v] of Object.entries(s.nudges)) if (k.startsWith(today)) nudges[k] = v;
      for (const { key, count } of shown) nudges[key] = { at, count };
      return { ...s, nudges };
    });
  }, []);

  const replaceAll = useCallback((next: AppState) => setState({ ...emptyState(), ...next }), []);

  return {
    state,
    ready,
    actions: {
      addHabit,
      updateHabit,
      deleteHabit,
      setToday,
      setSlot,
      logSlip,
      markNudged,
      replaceAll,
    },
  };
}

export type HabitActions = ReturnType<typeof useHabitStore>["actions"];
