import { type HTMLAttributes, type ReactNode, useId } from "react";
import { cx } from "../lib/cx.js";

export interface SectionProps extends Omit<HTMLAttributes<HTMLElement>, "title"> {
  title: ReactNode;
  /** One line under the heading. */
  description?: ReactNode;
  /** Buttons or links on the right of the heading (wrap below it on phones). */
  actions?: ReactNode;
  /** Heading level; 2 for sections of a page. */
  level?: 2 | 3;
}

/** A titled region of a page; the heading names it for screen readers. */
export function Section({ title, description, actions, level = 2, className, children, ...props }: SectionProps) {
  const id = useId();
  const Heading = level === 2 ? "h2" : "h3";
  return (
    <section {...props} aria-labelledby={id} className={cx("flex flex-col gap-3", className)}>
      <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
        <div className="flex min-w-0 flex-col gap-1">
          <Heading id={id} className={level === 2 ? "type-heading" : "type-subheading"}>
            {title}
          </Heading>
          {description && <p className="max-w-reader text-ink-2 text-sm">{description}</p>}
        </div>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </div>
      {children}
    </section>
  );
}
