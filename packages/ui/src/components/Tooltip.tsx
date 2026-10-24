import {
  Tooltip as AriaTooltip,
  type TooltipProps as AriaTooltipProps,
  TooltipTrigger as AriaTooltipTrigger,
  type TooltipRenderProps,
  type TooltipTriggerComponentProps,
} from "react-aria-components";
import { withBase } from "../lib/cx.js";

/** Wraps a focusable element and a Tooltip. Shows on hover (after a short delay) and on keyboard focus. */
export function TooltipTrigger({ delay = 600, closeDelay = 200, ...props }: TooltipTriggerComponentProps) {
  return <AriaTooltipTrigger delay={delay} closeDelay={closeDelay} {...props} />;
}

/** A short label for an icon or control. Never the only place for essential information (touch has no hover). */
export function Tooltip({ offset = 6, className, ...props }: AriaTooltipProps) {
  return (
    <AriaTooltip
      offset={offset}
      {...props}
      className={withBase<TooltipRenderProps>(
        className,
        "max-w-xs rounded-md bg-ink px-3 py-1.5 text-on-ink text-sm leading-snug shadow-overlay " +
          "data-entering:animate-fade-in data-exiting:animate-fade-out",
      )}
    />
  );
}
