import { ChevronRight } from "lucide-react";
import type { HTMLAttributes, ReactNode } from "react";
import { Button, Link, type LinkProps } from "react-aria-components";
import { cx } from "../lib/cx.js";
import { useFirstLoadStagger } from "../motion/stagger.js";

/** A list of rows on one surface; rows are separated by tone, not lines. */
export interface ListProps extends HTMLAttributes<HTMLUListElement> {
  /**
   * Rows rise in one after another on first load (task 1.4). `true` staggers on this mount; a string key staggers
   * only the first time a list with that key mounts in this visit, so coming back to the page shows it at once.
   */
  stagger?: boolean | string;
}

export function List({ className, stagger, ...props }: ListProps) {
  const staggering = useFirstLoadStagger(stagger);
  return (
    <ul
      {...props}
      data-stagger={staggering || undefined}
      className={cx(
        "flex flex-col gap-0.5 rounded-lg bg-surface p-1.5 shadow-card",
        staggering && "stagger",
        className,
      )}
    />
  );
}

export interface ListItemProps {
  title: ReactNode;
  subtitle?: ReactNode;
  /** Icon, number or avatar on the left. */
  leading?: ReactNode;
  /** Value, badge or switch on the right. Links show a chevron when this is empty. */
  trailing?: ReactNode;
  /** Makes the row a link (in-app paths go through the router). */
  href?: LinkProps["href"];
  /** Makes the row a button. */
  onPress?: () => void;
  isDisabled?: boolean;
  className?: string;
}

const row = "flex min-h-touch w-full items-center gap-3 rounded-md px-3.5 py-3 text-left";
const pressable =
  "transition-colors duration-fast data-hovered:bg-surface-2 data-pressed:bg-surface-3 " +
  "data-disabled:cursor-default data-disabled:opacity-40";

/** One row: leading visual, title and subtitle, trailing value. Static, a link (`href`) or a button (`onPress`). */
export function ListItem({ title, subtitle, leading, trailing, href, onPress, isDisabled, className }: ListItemProps) {
  const content = (
    <>
      <span className="flex min-w-6 shrink-0 items-center justify-center text-ink-2 empty:hidden [&_svg]:size-5">
        {leading}
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="font-semibold leading-snug">{title}</span>
        {subtitle && <span className="text-ink-2 text-sm">{subtitle}</span>}
      </span>
      <span className="flex shrink-0 items-center gap-2 text-ink-2 text-sm empty:hidden">
        {trailing ?? (href !== undefined && <ChevronRight aria-hidden="true" className="size-5 text-ink-3" />)}
      </span>
    </>
  );
  return (
    <li className={className}>
      {href !== undefined ? (
        <Link href={href} {...(isDisabled ? { isDisabled } : {})} className={cx(row, pressable)}>
          {content}
        </Link>
      ) : onPress ? (
        <Button onPress={onPress} {...(isDisabled ? { isDisabled } : {})} className={cx(row, pressable)}>
          {content}
        </Button>
      ) : (
        <div className={row}>{content}</div>
      )}
    </li>
  );
}
