"use client";

import { useRef, useState } from "react";
import { BellRing, Download, Upload, Trash2, Smartphone } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { notifyUser } from "@/lib/reminders";
import type { HabitActions } from "@/lib/store";
import type { ConfirmRequest } from "@/components/confirm-dialog";
import { AppState, emptyState, todayStr } from "@/lib/habits";
import { Section } from "@/components/today-view";

interface Props {
  state: AppState;
  actions: HabitActions;
  ask: (req: ConfirmRequest) => void;
  permission: NotificationPermission | "unsupported";
  onPermissionChange: () => void;
}

const isInstalled = () =>
  typeof window !== "undefined" &&
  (window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true);

export function SettingsView({ state, actions, ask, permission, onPermissionChange }: Props) {
  const [perm, setPerm] = useState(permission);
  const fileRef = useRef<HTMLInputElement>(null);
  const permText: Record<string, string> = {
    granted: "✅ Enabled",
    denied: "❌ Blocked. Turn on in iPhone Settings → Notifications.",
    default: "Not enabled yet",
    unsupported: "Not supported here. Add to Home Screen first (iOS 16.4+).",
  };

  const enable = async () => {
    const p = await Notification.requestPermission();
    setPerm(p);
    onPermissionChange();
    toast(p === "granted" ? "Notifications enabled ✅" : "Notifications not allowed");
  };

  const exportData = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `habits-backup-${todayStr()}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const importFile = async (file: File) => {
    try {
      const data = JSON.parse(await file.text());
      if (!Array.isArray(data.habits)) throw new Error("bad");
      actions.replaceAll({ ...emptyState(), ...data });
      toast.success("Backup imported");
    } catch {
      toast.error("That file is not a valid backup");
    }
  };

  return (
    <div className="space-y-3">
      {!isInstalled() && (
        <Card className="glass rounded-3xl border-0 py-4">
          <CardContent className="space-y-2 px-5 text-sm">
            <div className="flex items-center gap-2 font-semibold">
              <Smartphone className="size-4" /> Install it on your iPhone
            </div>
            <ol className="list-decimal space-y-1 pl-5 text-(--muted)">
              <li>Open this page in Safari.</li>
              <li>Tap the Share button.</li>
              <li>Tap &quot;Add to Home Screen&quot;.</li>
              <li>Open the app from your Home Screen, then enable notifications.</li>
            </ol>
          </CardContent>
        </Card>
      )}

      <Section title="Notifications">
        <Card className="glass gap-4 rounded-3xl border-0 py-5">
          <CardContent className="space-y-4 px-5">
            <div>
              <div className="font-semibold">Reminders</div>
              <div className="text-sm text-(--muted)">{permText[perm]}</div>
            </div>
            <div className="flex gap-2">
              {perm === "default" && (
                <Button onClick={enable} className="h-11 flex-1 rounded-2xl bg-(--accent) text-white">
                  <BellRing className="size-4" /> Enable notifications
                </Button>
              )}
              {perm === "granted" && (
                <Button
                  variant="outline"
                  className="h-11 flex-1 rounded-2xl"
                  onClick={() => {
                    void notifyUser("Test ✅", "Notifications are working.", `test-${Date.now()}`);
                    toast("Test sent");
                  }}
                >
                  Send test notification
                </Button>
              )}
            </div>
            <p className="text-xs text-(--muted)">
              Reminders fire while the app is open or in the background. If the app is fully closed, iOS may not deliver them.
            </p>
          </CardContent>
        </Card>
      </Section>

      <Section title="Your data">
        <Card className="glass gap-4 rounded-3xl border-0 py-5">
          <CardContent className="space-y-3 px-5">
            <div className="grid grid-cols-2 gap-2">
              <Button variant="outline" className="h-11 rounded-2xl" onClick={exportData}>
                <Download className="size-4" /> Export
              </Button>
              <Button variant="outline" className="h-11 rounded-2xl" onClick={() => fileRef.current?.click()}>
                <Upload className="size-4" /> Import
              </Button>
              <input
                ref={fileRef}
                type="file"
                accept="application/json"
                hidden
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void importFile(f);
                  e.target.value = "";
                }}
              />
            </div>
            <Button
              variant="outline"
              className="h-11 w-full rounded-2xl text-red-500"
              onClick={() =>
                ask({
                  title: "Erase all data?",
                  description: "All habits and history on this device will be deleted. Export first if you want a backup.",
                  actionLabel: "Erase everything",
                  destructive: true,
                  onConfirm: () => {
                    actions.replaceAll(emptyState());
                    toast("All data erased");
                  },
                })
              }
            >
              <Trash2 className="size-4" /> Erase all data
            </Button>
            <p className="text-xs text-(--muted)">Data is stored only on this device.</p>
          </CardContent>
        </Card>
      </Section>
    </div>
  );
}
