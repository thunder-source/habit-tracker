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

/*
 * Not `fixed`: the app shell is a full-height flex layout, so this sits at the
 * bottom of the column on phones (below the scrolling content), and becomes a
 * full-height left column on md+.
 */
export function GlassTabBar({ tab, onChange }: { tab: Tab; onChange: (t: Tab) => void }) {
  return (
    <div className="shrink-0 px-3 pt-2 pb-[calc(10px+env(safe-area-inset-bottom))] md:h-full md:p-4">
      <nav
        aria-label="Main"
        className="glass grid w-full max-w-md mx-auto grid-cols-5 gap-1 rounded-[30px] p-1.5 md:mx-0 md:h-full md:w-56 md:max-w-none md:flex md:flex-col md:justify-start md:gap-1 md:rounded-[28px] md:p-3"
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
                "flex min-w-0 touch-manipulation flex-col items-center justify-center gap-1 rounded-[24px] py-2 text-[11px] font-semibold transition-all duration-200 outline-none focus-visible:ring-2 focus-visible:ring-(--accent) md:h-11 md:w-full md:flex-row md:justify-start md:gap-3 md:rounded-2xl md:px-4 md:py-0 md:text-[15px]",
                active ? "glass-pill text-(--text)" : "text-(--muted)",
              )}
            >
              <Icon className={cn("size-5 shrink-0 transition-transform duration-200", active && "scale-110")} />
              <span className="max-w-full truncate">{label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
