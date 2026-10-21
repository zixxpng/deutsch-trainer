import { type ReactNode, useLayoutEffect, useRef } from "react";
import { Link } from "react-aria-components";
import { cx } from "../lib/cx.js";
import { type SectionTone, toneClasses } from "../lib/section.js";
import { uiStrings } from "../strings.js";

/** One destination in the app navigation. */
export interface ShellNavItem {
  id: string;
  label: string;
  href: string;
  /** A lucide icon element. */
  icon?: ReactNode;
  /**
   * `page`: this item links to the page on screen (`aria-current="page"`). `section`: the page on screen belongs to
   * this item's section (`aria-current="true"`), e.g. the Üben tab while Karteikarten is open.
   */
  current?: "page" | "section" | undefined;
  /** The section's hue (design v3): its icon is drawn in it, and the active row takes its soft tint. */
  tone?: SectionTone | undefined;
  /** Secondary destinations of a section, shown under it in the rail. */
  children?: ShellNavItem[] | undefined;
}

function ariaCurrent(item: ShellNavItem): { "aria-current"?: "page" | "true" } {
  if (item.current === "page") return { "aria-current": "page" };
  if (item.current === "section") return { "aria-current": "true" };
  return {};
}

export interface TabBarProps {
  items: ShellNavItem[];
  /** Called when the learner taps the tab that is already current (the shell scrolls to the top). */
  onReselect?: (item: ShellNavItem) => void;
  label?: string;
  className?: string;
}

/**
 * Bottom tab bar for phones and tablets. Fixed to the bottom edge above the home indicator; the app reserves its
 * height with `--app-bottom-inset` (set while `[data-app-tabbar]` is in the page, see apps/web/src/styles).
 */
export function TabBar({ items, onReselect, label = uiStrings.mainNav, className }: TabBarProps) {
  return (
    <nav
      aria-label={label}
      data-app-tabbar=""
      className={cx(
        "fixed inset-x-0 bottom-0 z-40 bg-surface shadow-[0_-1px_0_var(--color-line)]",
        "pr-[max(0.5rem,env(safe-area-inset-right))] pb-[env(safe-area-inset-bottom)] pl-[max(0.5rem,env(safe-area-inset-left))]",
        className,
      )}
    >
      <ul
        className="mx-auto grid h-16 max-w-xl"
        style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}
      >
        {items.map((item) => {
          const active = item.current !== undefined;
          const tone = toneClasses(item.tone);
          return (
            <li key={item.id} className="flex">
              <Link
                href={item.href}
                {...ariaCurrent(item)}
                {...(onReselect && active ? { onPress: () => onReselect(item) } : {})}
                className={cx(
                  "flex flex-1 flex-col items-center justify-center gap-1 rounded-md px-0.5 text-xs outline-none",
                  "transition-colors duration-fast data-focus-visible:focus-ring data-focus-visible:-outline-offset-2",
                  active ? "font-bold text-ink" : "font-semibold text-ink-2 data-hovered:text-ink",
                )}
              >
                <span
                  aria-hidden="true"
                  className={cx(
                    "grid h-8 w-14 place-items-center rounded-full transition-colors duration-fast [&_svg]:size-[1.375rem]",
                    tone?.icon,
                    active && (tone ? tone.soft : "bg-surface-3"),
                  )}
                >
                  {item.icon}
                </span>
                <span className="max-w-full truncate leading-tight">{item.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export interface NavRailProps {
  items: ShellNavItem[];
  /** Brand and search above the destinations. */
  header?: ReactNode;
  /** Daily status and the Profil menu at the bottom. */
  footer?: ReactNode;
  label?: string;
  className?: string;
}

const railLink =
  "relative flex min-h-touch items-center gap-3 rounded-md px-3 outline-none transition-colors duration-fast " +
  "data-focus-visible:focus-ring [&_svg]:size-5 [&_svg]:shrink-0";

/** A short stripe in the section hue on the leading edge of the current row. */
const stripe = "before:absolute before:inset-y-2.5 before:left-0 before:w-1 before:rounded-full before:content-['']";
const STRIPE: Record<SectionTone, string> = {
  heute: "before:bg-heute",
  kurs: "before:bg-kurs",
  ueben: "before:bg-ueben",
  medien: "before:bg-medien",
  sprechen: "before:bg-sprechen",
};

function railTone(item: ShellNavItem, tone: SectionTone | undefined): string {
  if (item.current === "page")
    return cx("font-semibold text-ink", tone ? cx(toneClasses(tone)?.soft, stripe, STRIPE[tone]) : "bg-surface-3");
  if (item.current === "section") return "font-semibold text-ink data-hovered:bg-surface-2";
  return "text-ink-2 data-hovered:bg-surface-2 data-hovered:text-ink";
}

/**
 * Left rail for desktops (from 1024 px): every section with its label, the secondary destinations of a section
 * indented under it, the brand and search on top and the Profil menu at the bottom.
 */
export function NavRail({ items, header, footer, label = uiStrings.mainNav, className }: NavRailProps) {
  return (
    <div
      data-app-rail=""
      className={cx(
        "sticky top-0 flex h-dvh w-64 shrink-0 flex-col gap-5 overflow-y-auto bg-surface",
        "pt-[max(1.25rem,env(safe-area-inset-top))] pr-3 pb-[max(1rem,env(safe-area-inset-bottom))] pl-[max(0.75rem,env(safe-area-inset-left))]",
        className,
      )}
    >
      {header && <div className="flex flex-col gap-4">{header}</div>}
      <nav aria-label={label}>
        <ul className="flex flex-col gap-0.5">
          {items.map((item) => (
            <li key={item.id}>
              <Link href={item.href} {...ariaCurrent(item)} className={cx(railLink, railTone(item, item.tone))}>
                <span aria-hidden="true" className={cx("contents", toneClasses(item.tone)?.icon)}>
                  {item.icon}
                </span>
                {item.label}
              </Link>
              {item.children && item.children.length > 0 && (
                <ul className="mt-0.5 mb-1 flex flex-col gap-0.5 pl-8">
                  {item.children.map((child) => (
                    <li key={child.id}>
                      <Link
                        href={child.href}
                        {...ariaCurrent(child)}
                        className={cx(railLink, "text-sm", railTone(child, child.tone ?? item.tone))}
                      >
                        {child.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ul>
      </nav>
      {footer && <div className="mt-auto flex flex-col gap-2">{footer}</div>}
    </div>
  );
}

export interface SubNavProps {
  /** Names the navigation, usually the section ("Üben", "Medien"). */
  label: string;
  items: ShellNavItem[];
  /** The section's hue for the current pill. */
  tone?: SectionTone | undefined;
  className?: string;
}

const PILL_RING: Record<SectionTone, string> = {
  heute: "ring-heute",
  kurs: "ring-kurs",
  ueben: "ring-ueben",
  medien: "ring-medien",
  sprechen: "ring-sprechen",
};

/**
 * The destinations of one section as a row of pills under the header, on phones and tablets (the rail shows them
 * on desktops). The row scrolls sideways when it does not fit; the current pill is scrolled into view.
 */
export function SubNav({ label, items, tone, className }: SubNavProps) {
  const listRef = useRef<HTMLUListElement>(null);
  const currentId = items.find((i) => i.current === "page")?.id;
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs again when another pill becomes the current one
  useLayoutEffect(() => {
    const list = listRef.current;
    const current = list?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!list || !current) return;
    const overflowEnd = current.offsetLeft + current.offsetWidth - (list.scrollLeft + list.clientWidth);
    const overflowStart = list.scrollLeft - current.offsetLeft;
    if (overflowEnd > 0) list.scrollLeft += overflowEnd + 16;
    else if (overflowStart > 0) list.scrollLeft -= overflowStart + 16;
  }, [currentId]);

  return (
    <nav aria-label={label} data-app-subnav="" className={className}>
      <ul
        ref={listRef}
        className="mx-auto flex max-w-wide gap-1.5 overflow-x-auto px-gutter py-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {items.map((item) => (
          <li key={item.id} className="shrink-0">
            <Link
              href={item.href}
              {...ariaCurrent(item)}
              className={cx(
                "flex min-h-touch items-center whitespace-nowrap rounded-full px-4 font-semibold text-sm outline-none",
                "transition-colors duration-fast data-focus-visible:focus-ring",
                item.current === "page"
                  ? tone
                    ? cx(toneClasses(tone)?.soft, "text-ink ring-2 ring-inset", PILL_RING[tone])
                    : "bg-ink text-on-ink"
                  : "bg-surface-2 text-ink-2 data-hovered:bg-surface-3 data-hovered:text-ink",
              )}
            >
              {item.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
