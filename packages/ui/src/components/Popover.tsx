import type { ReactNode } from "react";
import {
  Dialog as AriaDialog,
  Popover as AriaPopover,
  type PopoverProps as AriaPopoverProps,
  Heading,
} from "react-aria-components";
import { cx } from "../lib/cx.js";

export interface PopoverProps extends Omit<AriaPopoverProps, "children" | "className"> {
  /** Visible heading; without it pass `aria-label`. */
  title?: ReactNode;
  "aria-label"?: string;
  children?: ReactNode | ((opts: { close: () => void }) => ReactNode);
  className?: string;
}

/**
 * Non-modal content anchored to its trigger (word details, small menus of actions). Use inside a DialogTrigger.
 * Escape and a click outside close it; focus returns to the trigger.
 */
export function Popover({ title, children, className, "aria-label": ariaLabel, offset = 8, ...props }: PopoverProps) {
  return (
    <AriaPopover
      offset={offset}
      {...props}
      className={cx(
        "w-max max-w-[min(22rem,calc(100vw-2rem))] rounded-lg bg-surface shadow-overlay outline-none",
        "data-entering:animate-scale-in data-exiting:animate-fade-out",
        className,
      )}
    >
      <AriaDialog {...(ariaLabel ? { "aria-label": ariaLabel } : {})} className="flex flex-col gap-2 p-4 outline-none">
        {({ close }) => (
          <>
            {title && (
              <Heading slot="title" className="type-subheading">
                {title}
              </Heading>
            )}
            {typeof children === "function" ? children({ close }) : children}
          </>
        )}
      </AriaDialog>
    </AriaPopover>
  );
}
