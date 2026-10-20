import type { ReactNode } from "react";
import { cx } from "../lib/cx.js";
import { uiStrings } from "../strings.js";

/** A placeholder block while content loads. Hidden from screen readers; wrap a group in `Loading`. */
export function Skeleton({ className }: { className?: string }) {
  return <span aria-hidden="true" className={cx("block h-4 animate-pulse rounded-sm bg-surface-2", className)} />;
}

/** Lines of text-like skeletons; the last one is shorter. */
export function SkeletonText({ lines = 3, className }: { lines?: number; className?: string }) {
  return (
    <span aria-hidden="true" className={cx("flex flex-col gap-2", className)}>
      {Array.from({ length: lines }, (_, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: static placeholders without identity
        <Skeleton key={i} className={i === lines - 1 && lines > 1 ? "w-3/5" : "w-full"} />
      ))}
    </span>
  );
}

/**
 * Marks a region as loading: `aria-busy` while `isLoading`, one polite status message, the skeletons as visuals.
 * Renders `children` once loaded.
 */
export function Loading({
  isLoading,
  skeleton,
  label = uiStrings.loading,
  children,
  className,
}: {
  isLoading: boolean;
  skeleton: ReactNode;
  label?: string;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <div aria-busy={isLoading} className={className}>
      <output className="sr-only">{isLoading ? label : ""}</output>
      {isLoading ? skeleton : children}
    </div>
  );
}
