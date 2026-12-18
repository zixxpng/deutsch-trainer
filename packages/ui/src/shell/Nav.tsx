import type { ReactNode } from "react";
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

/** Fixed tab bar. Its minimum height matches the inset reserved by the app shell. */
export function TabBar({ items, onReselect, label = uiStrings.mainNav, className }: TabBarProps) {
  return (
    <nav
      aria-label={label}
      data-app-tabbar=""
      className={cx(
        "fixed inset-x-0 bottom-0 z-40 border-line border-t bg-surface",
        "pr-[max(0.75rem,env(safe-area-inset-right))] pb-[max(0.75rem,env(safe-area-inset-bottom))] pl-[max(0.75rem,env(safe-area-inset-left))]",
        className,
      )}
    >
      <ul
        className="mx-auto grid h-16 max-w-xl"
        style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}
      >
        {items.map((item) => {
          const active = item.current !== undefined;

          return (
            <li key={item.id} className="flex">
              <Link
                href={item.href}
                {...ariaCurrent(item)}
                {...(onReselect && active ? { onPress: () => onReselect(item) } : {})}
                className={cx(
                  "flex flex-1 flex-col items-center justify-center gap-0.5 rounded-full px-0.5 text-xs outline-none",
                  "transition-colors duration-fast data-focus-visible:focus-ring data-focus-visible:-outline-offset-2",
                  active ? "font-bold text-brand" : "font-medium text-ink-3 data-hovered:text-ink",
                )}
              >
                <span
                  aria-hidden="true"
                  className={cx(
                    "grid h-8 w-12 place-items-center rounded-full transition-colors duration-fast [&_svg]:size-5",
                    active && "[&_svg]:stroke-[2.6]",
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
  "relative flex min-h-touch items-center gap-3 rounded-sm px-3 outline-none transition-colors duration-fast " +
  "data-focus-visible:focus-ring [&_svg]:size-5 [&_svg]:shrink-0";

function railTone(item: ShellNavItem, tone: SectionTone | undefined): string {
  if (item.current === "page") return cx("font-semibold text-ink", tone ? toneClasses(tone)?.soft : "bg-surface-2");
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
        "sticky top-0 flex h-dvh w-64 shrink-0 flex-col gap-5 overflow-y-auto border-line border-r bg-surface",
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
                        {child.icon && (
                          <span aria-hidden="true" className="contents">
                            {child.icon}
                          </span>
                        )}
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
  /** The section's hue. The current pill is ink in every section (Lavendel: ink marks where you are). */
  tone?: SectionTone | undefined;
  className?: string;
}

/** Show every destination without horizontal scrolling, including all four training choices on phones. */
export function SubNav({ label, items, className, tone }: SubNavProps) {
  return (
    <nav aria-label={label} data-app-subnav="" className={className}>
      <ul className="mx-auto grid max-w-wide grid-cols-2 gap-1.5 px-gutter py-2 sm:flex sm:flex-wrap">
        {items.map((item) => (
          <li key={item.id}>
            <Link
              href={item.href}
              {...ariaCurrent(item)}
              className={cx(
                "flex min-h-touch items-center justify-center gap-2 rounded-sm px-2 text-center font-semibold text-sm outline-none sm:px-4",
                "transition-colors duration-fast data-focus-visible:focus-ring",
                item.current === "page"
                  ? "bg-ink text-on-ink shadow-xs"
                  : "text-ink-2 data-hovered:bg-surface data-hovered:text-ink",
              )}
            >
              {item.icon && (
                <span
                  aria-hidden="true"
                  className={cx("shrink-0 [&_svg]:size-4", item.current !== "page" && toneClasses(tone)?.icon)}
                >
                  {item.icon}
                </span>
              )}
              <span className="min-w-0 [overflow-wrap:anywhere]">{item.label}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
