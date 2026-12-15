import { AppState, buildStreak, isSlotDone, slotLabel, ymd } from "./habits";

export function notificationPermission(): NotificationPermission | "unsupported" {
  if (typeof window === "undefined" || !("Notification" in window)) return "unsupported";
  return Notification.permission;
}

/**
 * Show a notification through the service worker (works better on iOS), falling back to the page API.
 * Same tag per reminder slot + renotify, so a repeat replaces the old banner and still alerts again.
 */
export async function notifyUser(title: string, body: string, tag: string) {
  if (notificationPermission() !== "granted") return;
  const opts = {
    body,
    tag,
    renotify: true,
    icon: "/icon-192.png",
    badge: "/icon-192.png",
  } as NotificationOptions;
  try {
    const reg = await navigator.serviceWorker?.ready;
    if (reg) return void (await reg.showNotification(title, opts));
  } catch {
    /* fall through */
  }
  try {
    new Notification(title, opts);
  } catch {
    /* unsupported environment */
  }
}

export interface PendingReminder {
  key: string; // "YYYY-MM-DD|habitId|HH:MM"
  tag: string;
  title: string;
  body: string;
  count: number; // 1 = first reminder, 2+ = repeats
}

/**
 * Reminders that should go out right now. Each reminder slot (e.g. morning, evening) is tracked on its own:
 * - First one: once that slot's time has passed and it isn't done today.
 * - Repeats: if the habit has repeatMin > 0, again every repeatMin minutes until that slot is done.
 * Done slots stop immediately; a new day starts fresh.
 */
export function pendingReminders(s: AppState, now: Date): PendingReminder[] {
  if (notificationPermission() !== "granted") return [];
  const date = ymd(now);
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const out: PendingReminder[] = [];

  for (const h of s.habits) {
    const intervalMs = (h.repeatMin ?? 0) * 60_000;
    for (const time of h.times) {
      if (isSlotDone(s, h.id, time, date)) continue;
      const [hh, mm] = time.split(":").map(Number);
      if (nowMin < hh * 60 + mm) continue;

      const key = `${date}|${h.id}|${time}`;
      const prev = s.nudges[key];
      let count: number;
      if (!prev) {
        count = 1;
      } else if (intervalMs > 0 && now.getTime() - prev.at >= intervalMs) {
        count = prev.count + 1;
      } else {
        continue;
      }

      const streak = buildStreak(s, h.id);
      const slot = h.times.length > 1 ? ` · ${slotLabel(time)}` : "";
      const isBuild = h.type === "build";
      const title = isBuild ? `✅ ${h.name}${slot}` : `🚫 Quit check-in${slot}`;
      const body = isBuild
        ? count === 1
          ? `Time to do it. Streak: ${streak} days 🔥`
          : `Still not done (reminder #${count}). Your ${streak}-day streak is at risk 🔥`
        : count === 1
          ? `Did you stay clean from "${h.name}" today?`
          : `Still need your check-in (reminder #${count}): did you stay clean from "${h.name}"?`;

      out.push({ key, tag: `habit-${h.id}-${time}`, title, body, count });
    }
  }
  return out;
}
