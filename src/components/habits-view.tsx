"use client";

import { useState } from "react";
import { Pencil, Plus, Trash2, X, Clock } from "lucide-react";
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
import type { AppState, HabitType } from "@/lib/habits";
import { Section } from "@/components/today-view";

interface Props {
  state: AppState;
  actions: HabitActions;
  ask: (req: ConfirmRequest) => void;
  editingId: string | null;
  onEdit: (id: string) => void;
  onDoneEditing: () => void;
}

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
              <div className="mt-0.5 flex items-center gap-2 text-[13px] text-(--muted)">
                <span>{h.type === "build" ? "✅ Build" : "🚫 Quit"}</span>
                {h.time && (
                  <span className="inline-flex items-center gap-1">
                    <Clock className="size-3.5" />
                    {h.time}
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
  editing: { name: string; type: HabitType; time: string } | null;
  onSubmit: (input: { name: string; type: HabitType; time: string }) => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState(editing?.name ?? "");
  const [type, setType] = useState<HabitType>(editing?.type ?? "build");
  const [time, setTime] = useState(editing?.time ?? "");

  return (
    <Card className="glass gap-4 rounded-3xl border-0 py-5">
      <CardContent className="px-5">
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            const trimmed = name.trim();
            if (!trimmed) return;
            onSubmit({ name: trimmed, type, time });
            if (!editing) {
              setName("");
              setTime("");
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
              placeholder="e.g. Read 10 pages, Scroll less at night"
              className="h-11 rounded-2xl border-white/50 bg-white/50 text-base dark:bg-white/10"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Type</Label>
              <Select value={type} onValueChange={(v) => setType(v as HabitType)}>
                <SelectTrigger className="h-11! w-full rounded-2xl border-white/50 bg-white/50 dark:bg-white/10">
                  <SelectValue>{type === "build" ? "✅ Build" : "🚫 Quit"}</SelectValue>
                </SelectTrigger>
                <SelectContent className="glass rounded-2xl">
                  <SelectItem value="build">✅ Build</SelectItem>
                  <SelectItem value="quit">🚫 Quit</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="habit-time">Reminder</Label>
              <Input
                id="habit-time"
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="h-11 rounded-2xl border-white/50 bg-white/50 text-base dark:bg-white/10"
              />
            </div>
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
