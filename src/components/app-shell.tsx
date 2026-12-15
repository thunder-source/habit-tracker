"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useHabitStore } from "@/lib/store";
import { pendingReminders, notifyUser, notificationPermission } from "@/lib/reminders";
import { Skeleton } from "@/components/ui/skeleton";
import { GlassTabBar, type Tab } from "@/components/glass-tab-bar";
import { ConfirmDialog, type ConfirmRequest } from "@/components/confirm-dialog";
import { TodayView } from "@/components/today-view";
import { HabitsView } from "@/components/habits-view";
import { ProgressView } from "@/components/progress-view";
import { QuitView } from "@/components/quit-view";
import { SettingsView } from "@/components/settings-view";

const TITLES: Record<Tab, { title: string; subtitle: string }> = {
  today: { title: "Today", subtitle: "" },
  habits: { title: "Habits", subtitle: "Build good ones, quit bad ones" },
  charts: { title: "Progress", subtitle: "" },
  quit: { title: "Quit tracker", subtitle: "Your bad habits, day by day" },
  settings: { title: "Settings", subtitle: "Notifications and your data" },
};

export function AppShell() {
  const { state, ready, actions } = useHabitStore();
  const [tab, setTab] = useState<Tab>("today");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<ConfirmRequest | null>(null);

  // `now` ticks every 30s (and on return to the app) so streaks, timers and reminders stay fresh.
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    const tick = () => setNow(new Date());
    tick();
    const id = setInterval(tick, 30_000);
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", tick);
    };
  }, []);

  // Fire due reminders whenever data or time changes.
  useEffect(() => {
    if (!ready || !now) return;
    const due = pendingReminders(state, now);
    if (!due.length) return;
    due.forEach((r) => void notifyUser(r.title, r.body, r.key));
    actions.markFired(due.map((r) => r.key));
  }, [state, now, ready, actions]);

  const ask = useCallback((req: ConfirmRequest) => setConfirm(req), []);

  // The content column is the scroll container, so scroll it (not the window) to the top.
  const scrollRef = useRef<HTMLDivElement>(null);
  const toTop = () => scrollRef.current?.scrollTo({ top: 0 });

  const goTo = (t: Tab) => {
    setTab(t);
    setEditingId(null);
    toTop();
  };

  const editHabit = (id: string) => {
    setEditingId(id);
    setTab("habits");
    toTop();
  };

  const { title, subtitle } = TITLES[tab];
  const headerSub =
    tab === "charts"
      ? "Your habits in charts"
      : tab === "today" && now
        ? now.toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "short" })
        : subtitle;

  // `now` is only read below once `ready && now` is true (client-side), so the cast is safe.
  const common = { state, now: now as Date, actions, ask };

  // Layout: a full-height flex container. Phones: content scrolls above a bottom tab bar.
  // md+: sidebar on the left, content on the right. Nothing is `fixed`, so the bar stays at the bottom on iOS.
  return (
    <div className="app-bg flex h-dvh flex-col overflow-hidden md:flex-row">
      <div className="order-last md:order-first">
        <GlassTabBar tab={tab} onChange={goTo} />
      </div>

      <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <div className="mx-auto w-full max-w-2xl lg:max-w-6xl">
          <header className="sticky top-0 z-20 px-5 pt-[calc(env(safe-area-inset-top)+18px)] pb-3 backdrop-blur-xl md:px-8 md:pt-8 md:pb-4">
            <h1 className="text-3xl font-bold tracking-tight md:text-4xl">{title}</h1>
            <p className="mt-0.5 text-sm text-(--muted) md:text-base">{headerSub}</p>
          </header>

          <main className="space-y-3 px-4 pb-6 md:px-8 md:pb-12">
        {!ready || !now ? (
          <div className="space-y-3">
            <Skeleton className="glass h-24 rounded-3xl" />
            <Skeleton className="glass h-20 rounded-3xl" />
            <Skeleton className="glass h-20 rounded-3xl" />
          </div>
        ) : tab === "today" ? (
          <TodayView {...common} />
        ) : tab === "habits" ? (
          <HabitsView
            {...common}
            editingId={editingId}
            onEdit={editHabit}
            onDoneEditing={() => setEditingId(null)}
          />
        ) : tab === "charts" ? (
          <ProgressView {...common} />
        ) : tab === "quit" ? (
          <QuitView {...common} />
        ) : (
          <SettingsView
            state={state}
            actions={actions}
            ask={ask}
            permission={notificationPermission()}
            onPermissionChange={() => setNow(new Date())}
          />
        )}
          </main>
        </div>
      </div>

      <ConfirmDialog request={confirm} onClose={() => setConfirm(null)} />
    </div>
  );
}
