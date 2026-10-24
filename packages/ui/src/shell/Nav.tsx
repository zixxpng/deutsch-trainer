import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { type ReactNode, useLayoutEffect, useRef } from "react";
import { Button, Link } from "react-aria-components";
import { Emoji, type EmojiName } from "../emoji/Emoji.js";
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
  /** The 3D emoji of a section (design v5): drawn in a round well in the rail and the tab dock instead of the icon. */
  emoji?: EmojiName | undefined;
  /** A short count or state at the end of the rail row ("2 offen", "57"). */
  badge?: string | undefined;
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
 * Bottom tab dock for phones and tablets (Lavendel): a white pill floating above the home indicator. The current
 * section's icon sits in a filled pill of its hue. The app reserves the dock's height and margin with
 * `--app-bottom-inset` (set while `[data-app-tabbar]` is in the page, see apps/web/src/styles).
 */
export function TabBar({ items, onReselect, label = uiStrings.mainNav, className }: TabBarProps) {
  return (
    <nav
      aria-label={label}
      data-app-tabbar=""
      className={cx(
        "pointer-events-none fixed inset-x-0 bottom-0 z-40",
        "pr-[max(0.75rem,env(safe-area-inset-right))] pb-[max(0.75rem,env(safe-area-inset-bottom))] pl-[max(0.75rem,env(safe-area-inset-left))]",
        className,
      )}
    >
      <ul
        className="pointer-events-auto mx-auto grid h-16 max-w-xl rounded-full bg-surface px-1.5 shadow-overlay"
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
                  "group flex flex-1 flex-col items-center justify-center gap-0.5 rounded-full px-0.5 text-xs outline-none",
                  "transition-colors duration-fast data-focus-visible:focus-ring data-focus-visible:-outline-offset-2",
                  active ? "font-bold text-ink" : "font-semibold text-ink-2 data-hovered:text-ink",
                )}
              >
                <span
                  aria-hidden="true"
                  className={cx(
                    "grid h-8 w-12 place-items-center rounded-full transition-[background-color,transform] duration-fast [&_svg]:size-5",
                    item.emoji
                      ? active
                        ? "scale-105 bg-ink"
                        : "group-data-pressed:scale-95"
                      : active
                        ? cx(tone ? tone.mark : "bg-ink", "text-on-brand")
                        : tone?.icon,
                  )}
                >
                  {item.emoji ? <Emoji name={item.emoji} size="sm" /> : item.icon}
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
  /** Icons only, for more room on the page; the learner toggles it with the button at the top. */
  collapsed?: boolean;
  onCollapsedChange?: (collapsed: boolean) => void;
  label?: string;
  className?: string;
}

const railLink =
  "group relative flex min-h-12 items-center gap-3 rounded-full outline-none transition-[background-color,color,transform] duration-fast " +
  "data-pressed:scale-[0.98] data-focus-visible:focus-ring [&_svg]:size-5 [&_svg]:shrink-0";

function railTone(item: ShellNavItem): string {
  if (item.current === "page" || item.current === "section") return "bg-ink font-semibold text-on-ink shadow-xs";
  return "text-ink-2 data-hovered:bg-surface-2 data-hovered:text-ink";
}

/** The section's emoji in a round well: its soft tint at rest, white on the ink pill of the current section. */
function RailWell({ item }: { item: ShellNavItem }) {
  const active = item.current !== undefined;
  return (
    <span
      aria-hidden="true"
      className={cx(
        "grid size-9 shrink-0 place-items-center rounded-full transition-transform duration-base group-data-hovered:scale-105",
        active ? "bg-surface" : (toneClasses(item.tone)?.soft ?? "bg-surface-2"),
        !item.emoji && toneClasses(item.tone)?.icon,
      )}
    >
      {item.emoji ? <Emoji name={item.emoji} size="sm" /> : item.icon}
    </span>
  );
}

/**
 * Left rail for desktops (from 1024 px), design v5: each section as a row with its emoji in a well, a count at the
 * end, the current section as an ink pill and its own pages under it; brand and search on top, the daily goal and
 * Profil at the bottom. Collapsed, only the wells stay (the labels remain for screen readers and as tooltips).
 */
export function NavRail({
  items,
  header,
  footer,
  collapsed = false,
  onCollapsedChange,
  label = uiStrings.mainNav,
  className,
}: NavRailProps) {
  return (
    <div
      data-app-rail=""
      data-collapsed={collapsed || undefined}
      className={cx(
        "sticky top-0 flex h-dvh shrink-0 flex-col gap-5 overflow-y-auto border-line border-r bg-surface",
        "pt-[max(1.25rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))]",
        collapsed ? "w-[5.25rem] items-center px-3" : "w-72 pr-4 pl-[max(1rem,env(safe-area-inset-left))]",
        className,
      )}
    >
      <div className={cx("flex gap-2", collapsed ? "flex-col items-center" : "items-start justify-between")}>
        {header && <div className={cx("flex min-w-0 flex-col gap-4", !collapsed && "flex-1")}>{header}</div>}
        {onCollapsedChange && (
          <Button
            aria-label={collapsed ? uiStrings.railExpand : uiStrings.railCollapse}
            aria-expanded={!collapsed}
            onPress={() => onCollapsedChange(!collapsed)}
            className={cx(
              "grid size-touch shrink-0 place-items-center rounded-full text-ink-2 outline-none transition-colors duration-fast",
              "data-hovered:bg-surface-2 data-hovered:text-ink data-pressed:bg-surface-3 data-focus-visible:focus-ring [&_svg]:size-5",
            )}
          >
            {collapsed ? <PanelLeftOpen aria-hidden="true" /> : <PanelLeftClose aria-hidden="true" />}
          </Button>
        )}
      </div>
      <nav aria-label={label} className={cx(collapsed && "w-full")}>
        <ul className="flex flex-col gap-1">
          {items.map((item) => {
            const open = !collapsed && item.current !== undefined && item.children && item.children.length > 0;
            return (
              <li key={item.id}>
                <Link
                  href={item.href}
                  {...ariaCurrent(item)}
                  {...(collapsed ? { "aria-label": item.label } : {})}
                  className={cx(
                    railLink,
                    railTone(item),
                    collapsed ? "mx-auto size-14 justify-center" : "py-1.5 pr-4 pl-1.5",
                  )}
                >
                  <RailWell item={item} />
                  {!collapsed && (
                    <>
                      <span className="min-w-0 flex-1 truncate text-[1.0625rem]">{item.label}</span>
                      {item.badge && (
                        <span
                          className={cx(
                            "shrink-0 rounded-full px-2 py-0.5 text-sm tabular-nums",
                            item.current !== undefined ? "bg-surface text-ink" : "text-ink-3",
                          )}
                        >
                          {item.badge}
                        </span>
                      )}
                    </>
                  )}
                </Link>
                {open && (
                  <ul className="mt-1 mb-2 ml-[1.375rem] flex flex-col gap-0.5 border-line border-l-2 pl-3 motion-safe:animate-rise-in">
                    {item.children?.map((child) => (
                      <li key={child.id}>
                        <Link
                          href={child.href}
                          {...ariaCurrent(child)}
                          className={cx(
                            "flex min-h-10 items-center rounded-full px-3.5 text-sm outline-none transition-colors duration-fast",
                            "data-focus-visible:focus-ring",
                            child.current === "page"
                              ? "bg-surface-2 font-semibold text-ink"
                              : "text-ink-2 data-hovered:bg-surface-2 data-hovered:text-ink",
                          )}
                        >
                          {child.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            );
          })}
        </ul>
      </nav>
      {footer && <div className={cx("mt-auto flex flex-col gap-3", collapsed && "items-center")}>{footer}</div>}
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

/**
 * The destinations of one section as a row of pills under the header, on phones and tablets (the rail shows them
 * on desktops). The row scrolls sideways when it does not fit; the current pill is scrolled into view.
 */
export function SubNav({ label, items, className }: SubNavProps) {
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
                  ? "bg-ink text-on-ink shadow-xs"
                  : "bg-surface text-ink-2 shadow-xs data-hovered:bg-surface-2 data-hovered:text-ink",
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
