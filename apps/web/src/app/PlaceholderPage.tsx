import type { ReactNode } from "react";

/** Page body for features that are not built yet; each lane replaces its own. */
export function PlaceholderPage({ title, lead, children }: { title: string; lead: string; children?: ReactNode }) {
  return (
    <div className="mx-auto max-w-page px-gutter py-6 md:py-10">
      <h1 className="type-title">{title}</h1>
      <p className="mt-2 max-w-reader text-ink-2">{lead}</p>
      <div className="mt-6 rounded-lg bg-surface p-4 md:p-5">{children ?? <p>Dieser Bereich entsteht gerade.</p>}</div>
    </div>
  );
}
