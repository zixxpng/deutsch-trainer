import { CircleAlert, CircleCheck, X } from "lucide-react";
import {
  UNSTABLE_Toast as AriaToast,
  UNSTABLE_ToastContent as AriaToastContent,
  UNSTABLE_ToastQueue as AriaToastQueue,
  UNSTABLE_ToastRegion as AriaToastRegion,
  Button,
  Text,
} from "react-aria-components";
import { cx } from "../lib/cx.js";
import { uiStrings } from "../strings.js";

// React Aria's toast API is still marked UNSTABLE; this file is the only place that touches it.

export interface ToastData {
  title: string;
  description?: string;
  /** `ok` and `bad` only for the result of something the learner did ("Gespeichert", "Import fehlgeschlagen"). */
  tone?: "neutral" | "ok" | "bad";
  /** One action the message offers ("Neu laden"); pressing it also closes the toast. */
  action?: { label: string; onAction: () => void };
}

export type ToastQueue = AriaToastQueue<ToastData>;

export function createToastQueue(): ToastQueue {
  return new AriaToastQueue<ToastData>({ maxVisibleToasts: 3 });
}

/** The app-wide queue; the shell mounts one ToastRegion for it. */
export const toastQueue = createToastQueue();

/**
 * Shows a short message. It closes itself after `timeout` ms (default 6 s, paused while hovered or focused);
 * pass `timeout: 0` for a message that waits for the learner. Returns the key for `toastQueue.close(key)`.
 */
export function showToast(data: ToastData, { timeout = 6000, queue = toastQueue } = {}): string {
  return queue.add(data, timeout > 0 ? { timeout } : {});
}

const icons = {
  ok: <CircleCheck aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-ok" />,
  bad: <CircleAlert aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-bad" />,
  neutral: null,
};

export interface ToastRegionProps {
  queue?: ToastQueue;
  closeLabel?: string;
}

/** Live region for toasts: bottom centre, above a bottom tab bar (the shell sets --app-bottom-inset). */
export function ToastRegion({ queue = toastQueue, closeLabel = uiStrings.close }: ToastRegionProps) {
  return (
    <AriaToastRegion
      queue={queue}
      className={cx(
        "fixed inset-x-0 z-60 mx-auto flex w-[min(28rem,calc(100%-2rem))] flex-col-reverse gap-2 outline-none",
        "bottom-[calc(var(--app-bottom-inset,0px)+env(safe-area-inset-bottom)+1rem)]",
      )}
    >
      {({ toast }) => (
        <AriaToast
          toast={toast}
          className="flex items-start gap-3 rounded-lg bg-surface py-2 pr-2 pl-4 shadow-overlay outline-none data-focus-visible:focus-ring motion-safe:animate-rise-in"
        >
          {icons[toast.content.tone ?? "neutral"]}
          <AriaToastContent className="flex min-w-0 flex-1 flex-col py-1.5">
            <Text slot="title" className="font-semibold">
              {toast.content.title}
            </Text>
            {toast.content.description && (
              <Text slot="description" className="text-ink-2 text-sm">
                {toast.content.description}
              </Text>
            )}
          </AriaToastContent>
          {toast.content.action && (
            <Button
              onPress={() => {
                toast.content.action?.onAction();
                queue.close(toast.key);
              }}
              className="min-h-touch shrink-0 self-center rounded-full bg-ink px-3 font-semibold text-on-ink outline-none transition-colors duration-fast data-hovered:bg-ink/85 data-focus-visible:focus-ring"
            >
              {toast.content.action.label}
            </Button>
          )}
          <Button
            slot="close"
            aria-label={closeLabel}
            className="grid size-touch shrink-0 place-items-center rounded-full text-ink-2 transition-colors duration-fast data-hovered:bg-surface-2 data-hovered:text-ink"
          >
            <X aria-hidden="true" className="size-5" />
          </Button>
        </AriaToast>
      )}
    </AriaToastRegion>
  );
}
