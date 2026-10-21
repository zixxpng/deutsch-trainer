import { ExternalLink } from "lucide-react";
import { Link as AriaLink, type LinkProps as AriaLinkProps, type LinkRenderProps } from "react-aria-components";
import { cx, withBase } from "../lib/cx.js";
import { uiStrings } from "../strings.js";

export interface LinkProps extends AriaLinkProps {
  /** `inline` is underlined (inside running text), `quiet` shows the underline on hover only (lists, footers). */
  variant?: "inline" | "quiet";
  /** Opens in a new tab with rel="noopener noreferrer", an icon and a hint for screen readers. */
  isExternal?: boolean;
  externalHint?: string;
}

/**
 * A link. App routes go through the router when the app wraps its tree in React Aria's RouterProvider
 * (apps/web/src/routes/__root.tsx does).
 */
export function Link({
  variant = "inline",
  isExternal,
  externalHint = uiStrings.opensInNewTab,
  className,
  children,
  ...props
}: LinkProps) {
  return (
    <AriaLink
      {...props}
      {...(isExternal ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      className={withBase<LinkRenderProps>(
        className,
        cx(
          "rounded-xs font-medium text-brand underline-offset-3 transition-colors duration-fast",
          "data-disabled:cursor-default data-disabled:opacity-40",
          variant === "inline"
            ? "underline decoration-brand/45 data-hovered:decoration-brand"
            : "no-underline data-hovered:underline",
        ),
      )}
    >
      {(renderProps) => (
        <>
          {typeof children === "function" ? children(renderProps) : children}
          {isExternal && (
            <>
              <ExternalLink aria-hidden="true" className="ml-1 inline size-[0.9em] align-[-0.1em]" />
              <span className="sr-only">{` ${externalHint}`}</span>
            </>
          )}
        </>
      )}
    </AriaLink>
  );
}
