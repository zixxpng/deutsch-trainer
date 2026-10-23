import { ArrowBigUp } from "lucide-react";
import { type RefObject, useState } from "react";
import { Button, ToggleButton } from "react-aria-components";
import { cx } from "../lib/cx.js";
import { insertAtCursor } from "../lib/text.js";
import { uiStrings } from "../strings.js";

const LOWER = ["ä", "ö", "ü", "ß"] as const;

/** Upper case of a key; ß stays ß (capital ẞ is only for all-caps text). */
export function upperOf(char: string): string {
  return char === "ß" ? char : char.toUpperCase();
}

export interface UmlautBarProps {
  /** The input or textarea to type into. Focus stays there (or returns there after a key press). */
  targetRef: RefObject<HTMLInputElement | HTMLTextAreaElement | null>;
  /** Called with each inserted character. */
  onInsert?: (char: string) => void;
  chars?: readonly string[];
  label?: string;
  shiftLabel?: string;
  isDisabled?: boolean;
  className?: string;
}

/**
 * ä ö ü ß, and Ä Ö Ü with the shift key or the shift toggle (one capital, like a phone keyboard). Inserts at the
 * cursor of the target field, replacing a selection, and fires the field's onChange.
 */
export function UmlautBar({
  targetRef,
  onInsert,
  chars = LOWER,
  label = uiStrings.umlautGroup,
  shiftLabel = uiStrings.umlautShift,
  isDisabled,
  className,
}: UmlautBarProps) {
  const [shift, setShift] = useState(false);

  const insert = (char: string) => {
    const el = targetRef.current;
    if (!el) return;
    el.focus({ preventScroll: true });
    insertAtCursor(el, char);
    onInsert?.(char);
    setShift(false);
  };

  const key =
    "grid size-touch place-items-center rounded-full bg-surface-2 font-serif text-lg transition-[background-color,transform] duration-fast data-hovered:bg-surface-3 data-pressed:scale-95 data-disabled:opacity-40";

  return (
    <fieldset aria-label={label} className={cx("flex min-w-0 flex-wrap gap-1.5", className)}>
      {chars.map((char) => {
        const shown = shift ? upperOf(char) : char;
        return (
          <Button
            key={char}
            preventFocusOnPress
            {...(isDisabled ? { isDisabled } : {})}
            onPress={(e) => insert(e.shiftKey ? upperOf(char) : shown)}
            className={key}
          >
            {shown}
          </Button>
        );
      })}
      <ToggleButton
        aria-label={shiftLabel}
        preventFocusOnPress
        isSelected={shift}
        onChange={setShift}
        {...(isDisabled ? { isDisabled } : {})}
        className={cx(key, "font-sans data-selected:bg-brand data-selected:text-on-brand")}
      >
        <ArrowBigUp aria-hidden="true" className="size-5" />
      </ToggleButton>
    </fieldset>
  );
}
