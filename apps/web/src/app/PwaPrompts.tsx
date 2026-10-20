// Registers the service worker (web build only) and turns its events into toasts: "Neue Version verfügbar" with a
// "Neu laden" button, and "Offline bereit" after the first install. Loaded lazily by the shell.

import { registerSW } from "virtual:pwa-register";
import { showToast } from "@dt/ui";
import { useEffect, useRef } from "react";
import { type UpdateController, createUpdateController } from "./update.js";

export const pwaStrings = {
  updateTitle: "Neue Version verfügbar",
  updateText: "Lade neu, wenn du so weit bist.",
  updateAction: "Neu laden",
  offlineTitle: "Offline bereit",
  offlineText: "Der Deutsch-Trainer funktioniert jetzt auch ohne Internet.",
} as const;

export default function PwaPrompts({ session }: { session: boolean }) {
  const controller = useRef<UpdateController | null>(null);

  useEffect(() => {
    let update: (reload?: boolean) => Promise<void> = async () => {};
    const c = createUpdateController((notice) => {
      if (notice === "update") {
        showToast(
          {
            title: pwaStrings.updateTitle,
            description: pwaStrings.updateText,
            action: { label: pwaStrings.updateAction, onAction: () => void update(true) },
          },
          { timeout: 0 },
        );
      } else {
        showToast({ title: pwaStrings.offlineTitle, description: pwaStrings.offlineText });
      }
    });
    controller.current = c;
    update = registerSW({
      immediate: true,
      onNeedRefresh: () => c.needRefresh(),
      onOfflineReady: () => c.offlineReady(),
    });
  }, []);

  useEffect(() => {
    controller.current?.setSessionActive(session);
  }, [session]);

  return null;
}
