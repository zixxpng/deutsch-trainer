import { Check } from "lucide-react";
import {
  ToggleButton,
  ToggleButtonGroup,
  type ToggleButtonGroupProps,
  type ToggleButtonProps,
  type ToggleButtonRenderProps,
  composeRenderProps,
} from "react-aria-components";
import { cx, withBase } from "../lib/cx.js";

/** A pill that can be switched on and off, for filters and topics. Selected chips also show a check mark. */
export function Chip({ className, children, ...props }: ToggleButtonProps) {
  return (
    <ToggleButton
      {...props}
      className={withBase<ToggleButtonRenderProps>(
        className,
        "inline-flex min-h-touch shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-4 font-semibold " +
          "text-sm transition-[background-color,color,transform] duration-fast data-pressed:scale-[0.98] " +
          "bg-surface-2 text-ink data-hovered:bg-surface-3 " +
          "data-selected:bg-brand data-selected:text-on-brand " +
          "data-disabled:cursor-default data-disabled:opacity-40",
      )}
    >
      {composeRenderProps(children, (content, { isSelected }) => (
        <>
          {isSelected && <Check aria-hidden="true" className="-ml-1 size-4" />}
          {content}
        </>
      ))}
    </ToggleButton>
  );
}

/** A set of chips; arrow keys move between them. Defaults to multiple selection. */
export function ChipGroup({ selectionMode = "multiple", className, ...props }: ToggleButtonGroupProps) {
  return (
    <ToggleButtonGroup
      selectionMode={selectionMode}
      {...props}
      className={withBase(className, cx("flex flex-wrap gap-2"))}
    />
  );
}
