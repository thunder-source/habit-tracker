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
      className="glass fixed left-3 right-3 bottom-[calc(12px+env(safe-area-inset-bottom))] z-30 mx-auto grid h-17 max-w-md grid-cols-5 gap-0.5 rounded-[34px] p-1.5 md:right-auto md:top-4 md:bottom-4 md:left-4 md:mx-0 md:h-auto md:max-w-none md:w-56 md:flex md:flex-col md:justify-start md:gap-1 md:rounded-[28px] md:p-3"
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
              "touch-manipulation flex flex-col items-center justify-center gap-0.5 rounded-[26px] text-[10.5px] font-semibold transition-all duration-200 md:h-11 md:w-full md:flex-row md:justify-start md:gap-3 md:rounded-2xl md:px-4 md:text-[15px]",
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
