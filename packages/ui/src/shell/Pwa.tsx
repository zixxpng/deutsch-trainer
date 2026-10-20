import { CircleCheck, Download, Share, WifiOff } from "lucide-react";
import { Button } from "../components/Button.js";
import { Card } from "../components/Card.js";
import { cx } from "../lib/cx.js";
import { uiStrings } from "../strings.js";

export interface OfflineBadgeProps {
  /** The device has no network right now. */
  offline: boolean;
  className?: string;
}

/**
 * "Offline" in the header or rail while there is no network. A status region that exists before it is needed,
 * so screen readers hear the change; practice keeps working offline, so the tone is calm, not an error.
 */
export function OfflineBadge({ offline, className }: OfflineBadgeProps) {
  return (
    <output className={cx("block empty:hidden", className)}>
      {offline && (
        <span className="flex min-h-8 items-center gap-1.5 rounded-full bg-surface-2 px-3 font-semibold text-ink-2 text-sm">
          <WifiOff aria-hidden="true" className="size-4 shrink-0" />
          <span aria-hidden="true">{uiStrings.offline}</span>
          <span className="sr-only">{uiStrings.offlineHint}</span>
        </span>
      )}
    </output>
  );
}

/** `available`: the browser can install the app now; `ios`: only by hand (Safari's share menu). */
export type InstallState = "available" | "ios" | "installed" | "unavailable";

export interface InstallCardProps {
  state: InstallState;
  onInstall: () => void;
  /** Heading level in the page outline. */
  level?: 2 | 3;
  className?: string;
}

/**
 * Offers to install the web app (for the Profil screen, WS-09 task 9.5). Renders nothing where installing is not
 * possible (desktop Firefox, the single file).
 */
export function InstallCard({ state, onInstall, level = 2, className }: InstallCardProps) {
  if (state === "unavailable") return null;
  const H = level === 2 ? "h2" : "h3";
  const text = uiStrings.install[state];
  const Icon = state === "installed" ? CircleCheck : state === "ios" ? Share : Download;
  return (
    <Card as="section" aria-label={text.title} {...(className ? { className } : {})}>
      <div className="flex items-start gap-4">
        <span
          aria-hidden="true"
          className="grid size-10 shrink-0 place-items-center rounded-full bg-surface-2 text-ink-2"
        >
          <Icon className="size-5" />
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <H className="type-subheading">{text.title}</H>
          <p className="text-ink-2 text-sm">{text.description}</p>
          {state === "available" && (
            <Button variant="secondary" onPress={onInstall} className="self-start">
              {uiStrings.install.action}
            </Button>
          )}
        </div>
      </div>
    </Card>
  );
}
