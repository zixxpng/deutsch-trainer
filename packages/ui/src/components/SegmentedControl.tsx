import type { ReactNode } from "react";
import { type Key, ToggleButton, ToggleButtonGroup } from "react-aria-components";
import { cx } from "../lib/cx.js";

export interface SegmentedOption<K extends Key> {
  id: K;
  label: ReactNode;
  /** Accessible name when the label is not plain text. */
  "aria-label"?: string;
  isDisabled?: boolean;
}

export interface SegmentedControlProps<K extends Key> {
  /** Names the group for screen readers, e.g. "Niveau". */
  "aria-label"?: string;
  "aria-labelledby"?: string;
  options: readonly SegmentedOption<K>[];
  value?: K;
  defaultValue?: K;
  onChange?: (value: K) => void;
  isDisabled?: boolean;
  /** Stretch to the container width with equal segments. */
  fullWidth?: boolean;
  className?: string;
}

/**
 * One choice out of two to five short options (level, view, speed). A radio group: arrow keys move between
 * segments, one is always selected.
 */
export function SegmentedControl<K extends Key>({
  options,
  value,
  defaultValue,
  onChange,
  isDisabled,
  fullWidth,
  className,
  ...aria
}: SegmentedControlProps<K>) {
  const keys = (k: K | undefined) => (k === undefined ? undefined : [k]);
  const selection = keys(value);
  const defaultSelection = keys(defaultValue);
  return (
    <ToggleButtonGroup
      {...aria}
      selectionMode="single"
      disallowEmptySelection
      {...(selection ? { selectedKeys: selection } : {})}
      {...(defaultSelection ? { defaultSelectedKeys: defaultSelection } : {})}
      onSelectionChange={(next) => {
        const [first] = next;
        const option = options.find((o) => o.id === first);
        if (option) onChange?.(option.id);
      }}
      {...(isDisabled ? { isDisabled } : {})}
      className={cx(
        "grid auto-cols-fr grid-flow-col gap-1 rounded-full bg-surface-2 p-1",
        fullWidth ? "w-full" : "w-fit max-w-full",
        className,
      )}
    >
      {options.map((option) => (
        <ToggleButton
          key={option.id}
          id={option.id}
          {...(option["aria-label"] ? { "aria-label": option["aria-label"] } : {})}
          {...(option.isDisabled ? { isDisabled: true } : {})}
          className={cx(
            "inline-flex min-h-touch min-w-0 items-center justify-center rounded-full border-2 border-transparent px-4",
            "font-semibold text-ink-2 hc:data-selected:border-on-ink",
            "transition-[background-color,color] duration-fast data-hovered:text-ink",
            "data-selected:bg-ink data-selected:text-on-ink data-selected:shadow-xs",
            "data-disabled:cursor-default data-disabled:opacity-40",
          )}
        >
          {option.label}
        </ToggleButton>
      ))}
    </ToggleButtonGroup>
  );
}
