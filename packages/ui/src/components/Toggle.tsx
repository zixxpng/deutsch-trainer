import { Switch, type SwitchProps, type SwitchRenderProps } from "react-aria-components";
import { cx, withBase } from "../lib/cx.js";

export interface ToggleProps extends SwitchProps {
  /** A second line under the label, e.g. what the setting changes. */
  description?: string;
}

/**
 * An on/off setting (a switch): the whole row is the touch target, the track shows the state by fill and by the
 * thumb's position and size, not by colour alone.
 */
export function Toggle({ description, className, children, ...props }: ToggleProps) {
  return (
    <Switch
      {...props}
      className={withBase<SwitchRenderProps>(
        className,
        "group flex min-h-touch cursor-pointer items-center justify-between gap-4 py-1 " +
          "data-disabled:cursor-default data-disabled:opacity-40",
      )}
    >
      {(renderProps) => (
        <>
          <span className="flex min-w-0 flex-col">
            <span className="font-medium">{typeof children === "function" ? children(renderProps) : children}</span>
            {description && <span className="text-ink-2 text-sm">{description}</span>}
          </span>
          <span
            aria-hidden="true"
            className={cx(
              "flex h-[1.75rem] w-[3rem] shrink-0 items-center rounded-full border-2 transition-colors duration-fast",
              renderProps.isSelected ? "border-brand bg-brand" : "border-line-strong bg-surface-2",
              renderProps.isFocusVisible && "outline-2 outline-focus outline-offset-2",
            )}
          >
            <span
              className={cx(
                "block rounded-full transition-[transform,width,height,background-color] duration-fast",
                renderProps.isSelected
                  ? "size-5 translate-x-[1.375rem] bg-on-brand"
                  : "size-3.5 translate-x-[0.3125rem] bg-ink-2",
              )}
            />
          </span>
        </>
      )}
    </Switch>
  );
}
