import { type ClassNameOrFunction, composeRenderProps } from "react-aria-components";

/** Joins class names, skipping falsy parts. */
export function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(" ");
}

/**
 * Merges a component's base classes with the consumer's `className`, which React Aria allows to be a string or a
 * function of the render props (`isSelected`, `isPressed` …). The consumer's classes come last.
 */
export function withBase<T>(
  className: ClassNameOrFunction<T> | undefined,
  base: string | ((renderProps: T) => string),
): (renderProps: T & { defaultClassName: string | undefined }) => string {
  return composeRenderProps(className, (own, renderProps) =>
    cx(typeof base === "function" ? base(renderProps) : base, own),
  );
}
