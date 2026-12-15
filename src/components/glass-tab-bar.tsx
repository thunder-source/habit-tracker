"use client";

import { Ban, BarChart3, CircleCheck, ListChecks, Settings } from "lucide-react";
import { cn } from "@/lib/utils";

export type Tab = "today" | "habits" | "charts" | "quit" | "settings";

const ITEMS: { id: Tab; label: string; Icon: typeof CircleCheck }[] = [
  { id: "today", label: "Today", Icon: CircleCheck },
  { id: "habits", label: "Habits", Icon: ListChecks },
  { id: "charts", label: "Progress", Icon: BarChart3 },
  { id: "quit", label: "Quit", Icon: Ban },
  { id: "settings", label: "Settings", Icon: Settings },
];

export function GlassTabBar({ tab, onChange }: { tab: Tab; onChange: (t: Tab) => void }) {
  return (
    <nav
      aria-label="Main"
      className="glass fixed bottom-[calc(12px+env(safe-area-inset-bottom))] left-1/2 z-30 grid h-17 w-[min(440px,calc(100%-24px))] -translate-x-1/2 grid-cols-5 gap-0.5 rounded-[34px] p-1.5"
    >
      {ITEMS.map(({ id, label, Icon }) => {
        const active = id === tab;
        return (
          <button
            key={id}
            type="button"
            onClick={() => onChange(id)}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex flex-col items-center justify-center gap-0.5 rounded-[26px] text-[10.5px] font-semibold transition-all duration-200",
              active ? "glass-pill text-(--text)" : "text-(--muted)",
            )}
          >
            <Icon className={cn("size-5 transition-transform duration-200", active && "scale-110")} />
            <span>{label}</span>
          </button>
        );
      })}
    </nav>
  );
}
