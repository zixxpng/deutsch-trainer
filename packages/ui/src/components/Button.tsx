import { LoaderCircle } from "lucide-react";
import type { ReactNode } from "react";
import {
  Button as AriaButton,
  type ButtonProps as AriaButtonProps,
  Link as AriaLink,
  type LinkProps as AriaLinkProps,
  type ButtonRenderProps,
  type LinkRenderProps,
  composeRenderProps,
} from "react-aria-components";
import { cx, withBase } from "../lib/cx.js";
import { Tooltip, TooltipTrigger } from "./Tooltip.js";

/**
 * `raised` is the secondary action on a tinted panel (feedback, highlight card), where `secondary` would vanish.
 * `ink` is the strong second action on a feature panel ("Weiter"), a dark pill next to the violet one.
 */
export type ButtonVariant = "primary" | "secondary" | "raised" | "ink" | "ghost" | "danger";

const variants: Record<ButtonVariant, string> = {
  primary: "bg-brand text-on-brand shadow-xs data-hovered:bg-brand/90",
  secondary: "bg-surface-2 text-ink data-hovered:bg-surface-3",
  ghost: "bg-transparent text-ink data-hovered:bg-surface-2",
  raised: "bg-surface text-ink shadow-xs data-hovered:bg-surface-2",
  ink: "bg-ink text-on-ink data-hovered:bg-ink/85",
  danger: "bg-surface-2 text-bad data-hovered:bg-bad-soft",
};

const base =
  "relative inline-flex select-none items-center justify-center gap-2 rounded-full font-semibold " +
  "transition-[background-color,color,transform] duration-fast data-pressed:scale-[0.97] " +
  "data-disabled:cursor-default data-disabled:opacity-40 [&_svg]:size-5 [&_svg]:shrink-0";

export interface ButtonProps extends AriaButtonProps {
  variant?: ButtonVariant;
  /** `md` is 44 px high, `lg` 50 px for the main action of a screen. */
  size?: "md" | "lg";
  /** Stretch to the width of the container (the main action on phones). */
  fullWidth?: boolean;
}

export function Button({ variant = "primary", size = "md", fullWidth, className, children, ...props }: ButtonProps) {
  return (
    <AriaButton
      {...props}
      className={withBase<ButtonRenderProps>(
        className,
        cx(
          base,
          variants[variant],
          size === "lg" ? "min-h-[3.25rem] px-6 text-base" : "min-h-touch px-5 text-base",
          fullWidth && "w-full",
        ),
      )}
    >
      {composeRenderProps(children, (content, { isPending }) => (
        <>
          {isPending && <LoaderCircle aria-hidden="true" className="animate-spin" />}
          {content}
        </>
      ))}
    </AriaButton>
  );
}

export interface IconButtonProps extends Omit<AriaButtonProps, "children" | "aria-label"> {
  /** Accessible name, also shown as a tooltip on hover and keyboard focus. */
  label: string;
  icon: ReactNode;
  variant?: Exclude<ButtonVariant, "danger">;
  /** Show the label as a tooltip (default). Turn off where the meaning is obvious and tooltips would crowd. */
  tooltip?: boolean;
}

/** A square 44 px button with an icon and an accessible name. */
export function IconButton({ label, icon, variant = "ghost", tooltip = true, className, ...props }: IconButtonProps) {
  const button = (
    <AriaButton
      {...props}
      aria-label={label}
      className={withBase<ButtonRenderProps>(className, cx(base, variants[variant], "size-touch shrink-0"))}
    >
      <span aria-hidden="true" className="contents">
        {icon}
      </span>
    </AriaButton>
  );
  if (!tooltip) return button;
  return (
    <TooltipTrigger>
      {button}
      <Tooltip>{label}</Tooltip>
    </TooltipTrigger>
  );
}

export interface ButtonLinkProps extends AriaLinkProps {
  variant?: Exclude<ButtonVariant, "danger">;
  size?: "md" | "lg";
  fullWidth?: boolean;
}

/** A link that looks like a Button: the main way into a place ("Wiederholung starten"). It navigates, so it is a link. */
export function ButtonLink({ variant = "primary", size = "md", fullWidth, className, ...props }: ButtonLinkProps) {
  return (
    <AriaLink
      {...props}
      className={withBase<LinkRenderProps>(
        className,
        cx(
          base,
          variants[variant],
          "no-underline outline-none data-focus-visible:focus-ring",
          size === "lg" ? "min-h-[3.125rem] px-5 text-base" : "min-h-touch px-4 text-base",
          fullWidth && "w-full",
        ),
      )}
    />
  );
}
