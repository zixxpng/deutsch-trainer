import { InProgressState, Link } from "@dt/ui";
import { ArrowRight } from "lucide-react";
import type { ReactNode } from "react";

const copy = {
  meanwhile: "Bis dahin: gemischt üben",
} as const;

/**
 * Page body for features that are not built yet; each lane replaces its own. Without children it shows the shared
 * InProgressState: what will be here, and the nearest thing that already works (a mixed practice round).
 */
export function PlaceholderPage({ title, lead, children }: { title: string; lead: string; children?: ReactNode }) {
  return (
    <div className="mx-auto flex max-w-page flex-col gap-6 px-gutter py-6 md:py-10">
      <h1 className="type-title">{title}</h1>
      {children ? (
        <>
          <p className="-mt-4 max-w-reader text-ink-2">{lead}</p>
          <div className="rounded-lg bg-surface shadow-card p-4 md:p-5">{children}</div>
        </>
      ) : (
        <InProgressState
          description={lead}
          action={
            <Link
              href="/ueben/mix"
              variant="quiet"
              className="inline-flex min-h-touch items-center gap-2 font-semibold"
            >
              {copy.meanwhile}
              <ArrowRight aria-hidden="true" className="size-4" />
            </Link>
          }
        />
      )}
    </div>
  );
}
