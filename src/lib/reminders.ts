import { AppState, buildStreak, isDone, ymd } from "./habits";

export function notificationPermission(): NotificationPermission | "unsupported" {
  if (typeof window === "undefined" || !("Notification" in window)) return "unsupported";
  return Notification.permission;
}

/** Show a notification through the service worker (works better on iOS), falling back to the page API. */
export async function notifyUser(title: string, body: string, tag: string) {
  if (notificationPermission() !== "granted") return;
  const opts: NotificationOptions = { body, tag, icon: "/icon-192.png", badge: "/icon-192.png" };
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
  key: string;
  title: string;
  body: string;
}

/**
 * Which reminders are due right now. Each habit fires at most once per day,
 * at or after its reminder time, if it is not done yet (so a missed one still shows up once).
 */
export function pendingReminders(s: AppState, now: Date): PendingReminder[] {
  if (notificationPermission() !== "granted") return [];
  const date = ymd(now);
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const out: PendingReminder[] = [];

  for (const h of s.habits) {
    if (!h.time || isDone(s, h.id, date)) continue;
    const [hh, mm] = h.time.split(":").map(Number);
    if (nowMin < hh * 60 + mm) continue;
    const key = `${date}|${h.id}`;
    if (s.fired[key]) continue;
    out.push(
      h.type === "build"
        ? {
            key,
            title: `✅ ${h.name}`,
            body: `Time to do it. Current streak: ${buildStreak(s, h.id)} days 🔥`,
          }
        : {
            key,
            title: "🚫 Quit check-in",
            body: `Did you stay clean from "${h.name}" today?`,
          },
    );
  }
  return out;
}
