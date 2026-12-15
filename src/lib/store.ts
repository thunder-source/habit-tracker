"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { AppState, Habit, HabitType, emptyState, todayStr } from "./habits";

const KEY = "habit-tracker-v1";

export interface HabitInput {
  name: string;
  type: HabitType;
  time: string;
}

function loadState(): AppState {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "null");
    if (raw && Array.isArray(raw.habits)) return { ...emptyState(), ...raw };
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
    setState((s) => ({
      ...s,
      habits: s.habits.map((h) => (h.id === id ? { ...h, ...input } : h)),
    }));
  }, []);

  const deleteHabit = useCallback((id: string) => {
    setState((s) => {
      const logs: AppState["logs"] = {};
      for (const [d, row] of Object.entries(s.logs)) {
        const copy = { ...row };
        delete copy[id];
        logs[d] = copy;
      }
      const slips = { ...s.slips };
      delete slips[id];
      return { ...s, habits: s.habits.filter((h) => h.id !== id), logs, slips };
    });
  }, []);

  /** Set today's done/clean flag for a habit. */
  const setToday = useCallback((id: string, value: boolean) => {
    const t = todayStr();
    setState((s) => ({
      ...s,
      logs: { ...s.logs, [t]: { ...(s.logs[t] ?? {}), [id]: value } },
    }));
  }, []);

  /** Record a slip now: resets the clean timer and clears today's clean check. */
  const logSlip = useCallback((id: string) => {
    setState((s) => ({
      ...s,
      slips: { ...s.slips, [id]: [...(s.slips[id] ?? []), Date.now()] },
    }));
    setToday(id, false);
  }, [setToday]);

  const markFired = useCallback((keys: string[]) => {
    if (!keys.length) return;
    const today = todayStr();
    setState((s) => {
      const fired: Record<string, boolean> = {};
      for (const k of Object.keys(s.fired)) if (k.startsWith(today)) fired[k] = true;
      for (const k of keys) fired[k] = true;
      return { ...s, fired };
    });
  }, []);

  const replaceAll = useCallback((next: AppState) => setState({ ...emptyState(), ...next }), []);

  return {
    state,
    ready,
    actions: { addHabit, updateHabit, deleteHabit, setToday, logSlip, markFired, replaceAll },
  };
}

export type HabitActions = ReturnType<typeof useHabitStore>["actions"];
