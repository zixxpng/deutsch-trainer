import { ChevronsUpDown, CircleUser } from "lucide-react";
import { type ReactNode, useEffect, useId, useRef, useState } from "react";
import { Button, Link } from "react-aria-components";
import { cx } from "../lib/cx.js";
import { uiStrings } from "../strings.js";
import type { ShellNavItem } from "./Nav.js";

export interface ProfileMenuProps {
  items: ShellNavItem[];
  /**
   * `icon` in the phone header (opens below), `row` at the bottom of the desktop rail (opens above), `rail` the
   * avatar alone at the bottom of the collapsed rail (opens above).
   */
  variant?: "icon" | "row" | "rail";
  /** One line under the label in the `row` variant (level and goals). */
  detail?: ReactNode;
  label?: string;
  /** The learner's avatar in place of the person icon (Lavendel live). */
  avatar?: ReactNode;
}

/**
 * The Profil button and its pages (Profil und Einstellungen, Feedback, Einstieg …), built as a disclosure
 * navigation (ARIA APG): a button with `aria-expanded` and a small `nav` of links. Links, not a `role="menu"`,
 * because these are places to go; Tab moves through them, Escape or a click outside closes the panel and returns
 * focus to the button. While one of its pages is open the button carries `aria-current="true"` and the highlighter.
 */
export function ProfileMenu({ items, variant = "icon", label = uiStrings.profile, avatar, detail }: ProfileMenuProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelId = useId();
  const current = items.some((i) => i.current === "page");

  useEffect(() => {
    if (!open) return;
    const root = rootRef.current;
    const onPointer = (e: PointerEvent) => {
      if (root && !root.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.preventDefault();
      setOpen(false);
      buttonRef.current?.focus();
    };
    const onFocus = (e: FocusEvent) => {
      if (root && e.target instanceof Node && !root.contains(e.target)) setOpen(false);
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    document.addEventListener("focusin", onFocus);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("focusin", onFocus);
    };
  }, [open]);

  return (
    <div ref={rootRef} className={cx("relative", variant === "row" && "w-full")}>
      <Button
        ref={buttonRef}
        // The row shows its name ("Dein Lernprofil"); the round variants need one.
        {...(variant === "row" ? {} : { "aria-label": label })}
        aria-expanded={open}
        aria-controls={panelId}
        {...(current ? { "aria-current": "true" as const } : {})}
        onPress={() => setOpen((o) => !o)}
        className={cx(
          "flex min-h-touch shrink-0 items-center gap-3 rounded-full outline-none transition-colors duration-fast",
          "data-focus-visible:focus-ring data-pressed:bg-surface-3",
          variant === "row" ? "w-full py-1.5 pr-3 pl-1.5" : "size-touch justify-center",
          current ? "bg-brand-soft text-ink" : "text-ink-2 data-hovered:bg-surface-2 data-hovered:text-ink",
          current && variant === "row" && "font-semibold",
        )}
      >
        {avatar ? (
          <span aria-hidden="true" className="contents">
            {avatar}
          </span>
        ) : (
          <CircleUser aria-hidden="true" className="size-6 shrink-0" />
        )}
        {variant === "row" && (
          <>
            <span className="flex min-w-0 flex-1 flex-col text-left leading-tight">
              <span className="font-semibold text-ink">{uiStrings.profileRow}</span>
              {detail && <span className="truncate text-ink-2 text-sm">{detail}</span>}
            </span>
            <ChevronsUpDown aria-hidden="true" className="size-4 shrink-0" />
          </>
        )}
      </Button>
      <nav
        id={panelId}
        aria-label={label}
        hidden={!open}
        className={cx(
          "absolute z-50 min-w-60 max-w-[min(20rem,calc(100vw-2rem))] rounded-lg bg-surface p-1.5 shadow-overlay",
          "motion-safe:animate-scale-in",
          variant === "icon"
            ? "top-full right-0 mt-1.5 origin-top-right"
            : "bottom-full left-0 mb-1.5 origin-bottom-left",
        )}
      >
        <ul className="flex flex-col gap-0.5">
          {items.map((item) => (
            <li key={item.id}>
              <Link
                href={item.href}
                {...(item.current === "page" ? { "aria-current": "page" as const } : {})}
                onPress={() => setOpen(false)}
                className={cx(
                  "flex min-h-touch items-center gap-3 rounded-full px-3 py-1.5 text-ink outline-none",
                  "transition-colors duration-fast data-hovered:bg-surface-2 data-pressed:bg-surface-3",
                  "data-focus-visible:focus-ring",
                  item.current === "page" && "font-semibold",
                )}
              >
                <span
                  aria-hidden="true"
                  className={cx(
                    "grid size-8 shrink-0 place-items-center rounded-full [&_svg]:size-5",
                    item.current === "page" ? "bg-brand-soft text-brand" : "text-ink-2",
                  )}
                >
                  {item.icon}
                </span>
                {item.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
