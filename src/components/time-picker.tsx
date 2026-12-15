"use client";

import { useEffect, useRef, useState } from "react";
import { Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

const pad = (n: number) => String(n).padStart(2, "0");

/** 24h "HH:MM" -> { hour: 1..12, minute: 0..59, period: "AM" | "PM" } */
function toParts(value: string) {
  const [h, m] = value.split(":").map(Number);
  return { hour: h % 12 === 0 ? 12 : h % 12, minute: m, period: h >= 12 ? "PM" : "AM" } as const;
}

/** 12h parts -> 24h "HH:MM" */
function toValue(hour: number, minute: number, period: "AM" | "PM") {
  const h24 = (hour % 12) + (period === "PM" ? 12 : 0);
  return `${pad(h24)}:${pad(minute)}`;
}

/** "21:05" -> "9:05 PM" */
export function formatTime(value: string): string {
  if (!value) return "";
  const { hour, minute, period } = toParts(value);
  return `${hour}:${pad(minute)} ${period}`;
}

interface TimePickerProps {
  id?: string;
  value: string; // "HH:MM" (24h) or ""
  onChange: (value: string) => void;
  placeholder?: string;
}

/**
 * Glass time picker with hour (1-12), minute (00-59) and AM/PM columns.
 * The app stores the value as 24h "HH:MM", so the rest of the code is unchanged.
 */
export function TimePicker({ id, value, onChange, placeholder = "Set time" }: TimePickerProps) {
  const [open, setOpen] = useState(false);
  // Defaults when nothing is set yet: 9:00 AM
  const current = value ? toParts(value) : { hour: 9, minute: 0, period: "AM" as const };

  const update = (patch: Partial<{ hour: number; minute: number; period: "AM" | "PM" }>) => {
    const next = { ...current, ...patch };
    onChange(toValue(next.hour, next.minute, next.period));
  };

  const hourItems = Array.from({ length: 12 }, (_, i) => ({ value: i + 1, label: String(i + 1) }));
  const minuteItems = Array.from({ length: 60 }, (_, i) => ({ value: i, label: pad(i) }));
  const periodItems = [
    { value: "AM", label: "AM" },
    { value: "PM", label: "PM" },
  ];

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        id={id}
        className={cn(
          "flex h-11 w-full items-center justify-between gap-2 rounded-2xl border border-white/50 bg-white/50 px-3.5 text-left text-base outline-none transition-colors dark:bg-white/10",
          "focus-visible:ring-2 focus-visible:ring-(--accent)",
          !value && "text-(--muted)",
        )}
      >
        <span>{value ? formatTime(value) : placeholder}</span>
        <Clock className="size-4 text-(--muted)" />
      </PopoverTrigger>

      <PopoverContent
        align="center"
        sideOffset={8}
        className="glass w-[min(17rem,calc(100vw-2rem))] gap-3 rounded-3xl border-white/40 p-3"
      >
        <div className="grid grid-cols-[1fr_1fr_0.8fr] gap-2">
          <Column
            label="Hour"
            items={hourItems}
            selected={value ? current.hour : undefined}
            onSelect={(hour) => update({ hour })}
          />
          <Column
            label="Min"
            items={minuteItems}
            selected={value ? current.minute : undefined}
            onSelect={(minute) => update({ minute })}
          />
          <Column
            label="AM/PM"
            items={periodItems}
            selected={value ? current.period : undefined}
            onSelect={(period) => update({ period: period as "AM" | "PM" })}
          />
        </div>

        <div className="flex gap-2">
          <Button
            variant="ghost"
            className="h-10 flex-1 rounded-2xl"
            onClick={() => {
              onChange("");
              setOpen(false);
            }}
          >
            Clear
          </Button>
          <Button
            className="h-10 flex-1 rounded-2xl bg-(--accent) text-white hover:opacity-90"
            onClick={() => setOpen(false)}
          >
            Done
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}

type Item<T> = { value: T; label: string };

function Column<T extends number | string>({
  label,
  items,
  selected,
  onSelect,
}: {
  label: string;
  items: Item<T>[];
  selected: T | undefined;
  onSelect: (value: T) => void;
}) {
  const listRef = useRef<HTMLDivElement>(null);

  // Scroll the selected value into view when the popover opens.
  useEffect(() => {
    const el = listRef.current?.querySelector<HTMLButtonElement>("[data-selected='true']");
    el?.scrollIntoView({ block: "center" });
  }, []);

  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <span className="px-1 text-center text-[11px] font-semibold tracking-wide text-(--muted) uppercase">
        {label}
      </span>
      <div
        ref={listRef}
        className="h-52 overflow-y-auto overscroll-contain rounded-2xl bg-(--track) p-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {items.map((item) => {
          const isSel = item.value === selected;
          return (
            <button
              key={String(item.value)}
              type="button"
              data-selected={isSel}
              onClick={() => onSelect(item.value)}
              className={cn(
                "touch-manipulation mb-1 flex h-10 w-full items-center justify-center rounded-xl text-base font-semibold tabular-nums transition-colors outline-none last:mb-0 focus-visible:ring-2 focus-visible:ring-(--accent)",
                isSel ? "bg-(--accent) text-white shadow-sm" : "hover:bg-white/40 dark:hover:bg-white/10",
              )}
            >
              {item.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
