import type { ReactNode } from "react";

/** Page body for features that are not built yet; each lane replaces its own. */
export function PlaceholderPage({ title, lead, children }: { title: string; lead: string; children?: ReactNode }) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-6 md:px-8 md:py-10">
      <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
      <p className="mt-2 text-ink-muted">{lead}</p>
      <div className="mt-6 rounded-xl bg-surface p-4">{children ?? <p>Dieser Bereich entsteht gerade.</p>}</div>
    </div>
  );
}
