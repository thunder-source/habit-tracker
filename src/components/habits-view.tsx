"use client";

import { useState } from "react";
import { BellRing, Pencil, Plus, Trash2, X, Clock } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { HabitActions } from "@/lib/store";
import type { ConfirmRequest } from "@/components/confirm-dialog";
import { REPEAT_OPTIONS, type AppState, type HabitType } from "@/lib/habits";
import { Section } from "@/components/today-view";
import { TimePicker, formatTime } from "@/components/time-picker";

interface Props {
  state: AppState;
  actions: HabitActions;
  ask: (req: ConfirmRequest) => void;
  editingId: string | null;
  onEdit: (id: string) => void;
  onDoneEditing: () => void;
}

const REPEAT_LABEL: Record<number, string> = {
  0: "Once only",
  5: "Every 5 min",
  10: "Every 10 min",
  15: "Every 15 min",
  30: "Every 30 min",
  60: "Every hour",
};

const MAX_TIMES = 4;

type FormValues = { name: string; type: HabitType; times: string[]; repeatMin: number };

export function HabitsView({ state, actions, ask, editingId, onEdit, onDoneEditing }: Props) {
  const editing = state.habits.find((h) => h.id === editingId) ?? null;

  return (
    <div className="grid items-start gap-3 lg:grid-cols-[380px_minmax(0,1fr)] lg:gap-6">
      {/* key forces a fresh form when switching between habits */}
      <div className="lg:sticky lg:top-28">
        <HabitForm
          key={editing?.id ?? "new"}
          editing={editing}
          onSubmit={(input) => {
            if (editing) {
              actions.updateHabit(editing.id, input);
              toast.success("Saved");
              onDoneEditing();
            } else {
              actions.addHabit(input);
              toast.success("Habit added");
            }
          }}
          onCancel={onDoneEditing}
        />
      </div>

      <Section title="Your habits" cols="">
        {!state.habits.length && <p className="px-1 text-(--muted)">Nothing yet.</p>}
        {state.habits.map((h) => (
          <Card key={h.id} className="glass flex-row items-center gap-3 rounded-3xl border-0 p-4">
            <CardContent className="min-w-0 flex-1 p-0">
              <div className="truncate text-[17px] font-semibold">{h.name}</div>
              <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[13px] text-(--muted)">
                <span>{h.type === "build" ? "✅ Build" : "🚫 Quit"}</span>
                {h.times.length > 0 && (
                  <span className="inline-flex items-center gap-1">
                    <Clock className="size-3.5" />
                    {h.times.map(formatTime).join(" · ")}
                  </span>
                )}
                {h.times.length > 0 && (h.repeatMin ?? 0) > 0 && (
                  <span className="inline-flex items-center gap-1">
                    <BellRing className="size-3.5" />
                    {REPEAT_LABEL[h.repeatMin ?? 0]} until done
                  </span>
                )}
              </div>
            </CardContent>
            <Button
              variant="ghost"
              size="icon"
              className="rounded-xl"
              aria-label={`Edit ${h.name}`}
              onClick={() => onEdit(h.id)}
            >
              <Pencil className="size-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="rounded-xl text-red-500 hover:text-red-600"
              aria-label={`Delete ${h.name}`}
              onClick={() =>
                ask({
                  title: `Delete "${h.name}"?`,
                  description: "Its history will be removed. This can't be undone.",
                  actionLabel: "Delete",
                  destructive: true,
                  onConfirm: () => {
                    actions.deleteHabit(h.id);
                    if (editingId === h.id) onDoneEditing();
                    toast("Deleted");
                  },
                })
              }
            >
              <Trash2 className="size-4" />
            </Button>
          </Card>
        ))}
      </Section>
    </div>
  );
}

function HabitForm({
  editing,
  onSubmit,
  onCancel,
}: {
  editing: { name: string; type: HabitType; times: string[]; repeatMin?: number } | null;
  onSubmit: (input: FormValues) => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState(editing?.name ?? "");
  const [type, setType] = useState<HabitType>(editing?.type ?? "build");
  // one row per reminder time; "" = not picked yet
  const [times, setTimes] = useState<string[]>(editing?.times.length ? editing.times : [""]);
  const [repeatMin, setRepeatMin] = useState<number>(editing?.repeatMin ?? 15);

  const isQuit = type === "quit";
  const maxRows = isQuit ? 1 : MAX_TIMES;
  const rows = isQuit ? times.slice(0, 1) : times;
  const setRow = (i: number, v: string) => setTimes(rows.map((t, j) => (j === i ? v : t)));
  const removeRow = (i: number) => setTimes(rows.filter((_, j) => j !== i));
  const hasTime = rows.some(Boolean);

  return (
    <Card className="glass gap-4 rounded-3xl border-0 py-5">
      <CardContent className="px-5">
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            const trimmed = name.trim();
            if (!trimmed) return;
            const cleaned = [...new Set(rows.filter(Boolean))].sort();
            onSubmit({
              name: trimmed,
              type,
              times: cleaned,
              repeatMin: cleaned.length ? repeatMin : 0,
            });
            if (!editing) {
              setName("");
              setTimes([""]);
            }
          }}
        >
          <div className="space-y-1.5">
            <Label htmlFor="habit-name">Name</Label>
            <Input
              id="habit-name"
              required
              maxLength={60}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Skin care, Read 10 pages"
              className="h-11 rounded-2xl border-white/50 bg-white/50 text-base dark:bg-white/10"
            />
          </div>

          <div className="space-y-1.5">
            <Label>Type</Label>
            <Select
              value={type}
              onValueChange={(v) => {
                setType(v as HabitType);
                if (v === "quit") setTimes((t) => t.slice(0, 1));
              }}
            >
              <SelectTrigger className="h-11! w-full rounded-2xl border-white/50 bg-white/50 dark:bg-white/10">
                <SelectValue>{type === "build" ? "✅ Build" : "🚫 Quit"}</SelectValue>
              </SelectTrigger>
              <SelectContent className="glass rounded-2xl">
                <SelectItem value="build">✅ Build</SelectItem>
                <SelectItem value="quit">🚫 Quit</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>{isQuit ? "Check-in reminder" : "Reminder times"}</Label>
            {rows.map((t, i) => (
              <div key={i} className="flex items-center gap-2">
                <div className="min-w-0 flex-1">
                  <TimePicker
                    id={i === 0 ? "habit-time" : undefined}
                    value={t}
                    onChange={(v) => setRow(i, v)}
                    placeholder={rows.length > 1 ? `Reminder ${i + 1}` : "Set time"}
                  />
                </div>
                {rows.length > 1 && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="size-11 shrink-0 rounded-2xl"
                    aria-label={`Remove reminder ${i + 1}`}
                    onClick={() => removeRow(i)}
                  >
                    <X className="size-4" />
                  </Button>
                )}
              </div>
            ))}
            {rows.length < maxRows && (
              <Button
                type="button"
                variant="outline"
                className="h-10 w-full rounded-2xl border-dashed border-white/60 bg-transparent"
                onClick={() => setTimes([...rows, ""])}
              >
                <Plus className="size-4" /> Add another time
              </Button>
            )}
            {!isQuit && (
              <p className="px-1 text-xs text-(--muted)">
                e.g. Skin care: one at 8:00 AM and one at 9:00 PM. Each time is tracked separately.
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label>Remind me again</Label>
            <Select
              value={String(repeatMin)}
              onValueChange={(v) => setRepeatMin(Number(v))}
              disabled={!hasTime}
            >
              <SelectTrigger className="h-11! w-full rounded-2xl border-white/50 bg-white/50 dark:bg-white/10">
                <SelectValue>{REPEAT_LABEL[repeatMin] ?? "Once only"}</SelectValue>
              </SelectTrigger>
              <SelectContent className="glass rounded-2xl">
                {REPEAT_OPTIONS.map((m) => (
                  <SelectItem key={m} value={String(m)}>
                    {REPEAT_LABEL[m]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="px-1 text-xs text-(--muted)">
              {hasTime
                ? "Keeps notifying at this interval for each reminder until it is done today."
                : "Set a reminder time first."}
            </p>
          </div>

          <div className="flex gap-2 pt-1">
            <Button type="submit" className="h-11 flex-1 rounded-2xl bg-(--accent) text-white hover:opacity-90">
              {editing ? "Save changes" : <><Plus className="size-4" /> Add habit</>}
            </Button>
            {editing && (
              <Button type="button" variant="outline" className="h-11 rounded-2xl" onClick={onCancel}>
                <X className="size-4" /> Cancel
              </Button>
            )}
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
