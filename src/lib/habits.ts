// Pure habit logic: no React, no storage. Easy to test and reuse.

export type HabitType = "build" | "quit";

export interface Habit {
  id: string;
  name: string;
  type: HabitType;
  times: string[]; // reminder times "HH:MM" (e.g. morning + evening); [] = no reminder
  createdAt: number; // epoch ms
  repeatMin?: number; // re-remind every N minutes until done; 0 or missing = once
}

/** Minutes between repeat reminders (0 = only once). */
export const REPEAT_OPTIONS = [0, 5, 10, 15, 30, 60] as const;

export interface AppState {
  habits: Habit[];
  logs: Record<string, Record<string, boolean>>; // date -> habitId -> done/clean (all slots done)
  slotLogs: Record<string, Record<string, boolean>>; // date -> "habitId|HH:MM" -> done for that slot
  slips: Record<string, number[]>; // habitId -> slip timestamps
  counts: Record<string, number[]>; // habitId -> timestamp of each counted occurrence
  // reminder key ("YYYY-MM-DD|habitId") -> when we last notified and how many times today
  nudges: Record<string, { at: number; count: number }>;
}

export type DayStatus = "done" | "slip" | "pending" | "miss" | "none";

export const DAY = 86_400_000;

export const emptyState = (): AppState => ({
  habits: [],
  logs: {},
  slotLogs: {},
  slips: {},
  counts: {},
  nudges: {},
});

const pad = (n: number) => String(n).padStart(2, "0");

export const ymd = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const todayStr = () => ymd(new Date());

/** Last n day keys (YYYY-MM-DD), oldest first, ending today. */
export function dayKeys(n: number): string[] {
  const out: string[] = [];
  for (let i = n - 1; i >= 0; i--) {
    const x = new Date();
    x.setDate(x.getDate() - i);
    out.push(ymd(x));
  }
  return out;
}

export function isDone(s: AppState, habitId: string, date = todayStr()): boolean {
  return !!s.logs[date]?.[habitId];
}

/** Whether one reminder slot (e.g. the morning one) is done on a given day. */
export function isSlotDone(s: AppState, habitId: string, time: string, date = todayStr()): boolean {
  return !!s.slotLogs[date]?.[`${habitId}|${time}`];
}

/** Friendly name for a reminder slot, based on its hour. */
export function slotLabel(time: string): string {
  const h = Number(time.split(":")[0]);
  if (h < 12) return "☀️ Morning";
  if (h < 17) return "🌤 Afternoon";
  return "🌙 Evening";
}

export function slipsOf(s: AppState, habitId: string): number[] {
  return s.slips[habitId] ?? [];
}

/** Timestamps of every counted occurrence for a habit. */
export function countsOf(s: AppState, habitId: string): number[] {
  return s.counts[habitId] ?? [];
}

/** How many times a habit was counted on one day. */
export function countOn(s: AppState, habitId: string, date = todayStr()): number {
  return countsOf(s, habitId).filter((t) => ymd(new Date(t)) === date).length;
}

/** Per-day counts for the given day keys (same order). */
export function countsByDay(s: AppState, habitId: string, keys: string[]): number[] {
  const perDay = new Map<string, number>();
  for (const t of countsOf(s, habitId)) {
    const k = ymd(new Date(t));
    perDay.set(k, (perDay.get(k) ?? 0) + 1);
  }
  return keys.map((k) => perDay.get(k) ?? 0);
}

export function slipDaySet(s: AppState, h: Habit): Set<string> {
  return new Set(slipsOf(s, h.id).map((t) => ymd(new Date(t))));
}

/** When the current clean run started: last slip, or when the habit was created. */
export function cleanSince(s: AppState, h: Habit): number {
  const list = slipsOf(s, h.id);
  return list.length ? list[list.length - 1] : h.createdAt;
}

export function status(s: AppState, h: Habit, k: string): DayStatus {
  if (k < ymd(new Date(h.createdAt))) return "none";
  if (h.type === "quit" && slipDaySet(s, h).has(k)) return "slip";
  if (isDone(s, h.id, k)) return "done";
  return k === todayStr() ? "pending" : "miss";
}

/** Consecutive days done, counting back from today. Today not done yet doesn't break it. */
export function buildStreak(s: AppState, habitId: string): number {
  const d = new Date();
  if (!isDone(s, habitId, ymd(d))) d.setDate(d.getDate() - 1);
  let n = 0;
  while (isDone(s, habitId, ymd(d))) {
    n++;
    d.setDate(d.getDate() - 1);
  }
  return n;
}

/** Completion % over the last n days, skipping days before creation and today if pending. */
export function rangePct(s: AppState, h: Habit, n: number): number {
  let done = 0;
  let total = 0;
  for (const k of dayKeys(n)) {
    const st = status(s, h, k);
    if (st === "none" || st === "pending") continue;
    total++;
    if (st === "done") done++;
  }
  return total ? Math.round((done / total) * 100) : 0;
}

/** Longest gap (ms) between slips, including the current run. */
export function quitBest(s: AppState, h: Habit): number {
  const pts = [h.createdAt, ...slipsOf(s, h.id), Date.now()].sort((a, b) => a - b);
  let best = 0;
  for (let i = 1; i < pts.length; i++) best = Math.max(best, pts[i] - pts[i - 1]);
  return best;
}

export function fmtDuration(ms: number): string {
  const d = Math.floor(ms / DAY);
  const h = Math.floor((ms % DAY) / 3_600_000);
  const m = Math.floor((ms % 3_600_000) / 60_000);
  if (d > 0) return `${d}d ${h}h`;
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
}
