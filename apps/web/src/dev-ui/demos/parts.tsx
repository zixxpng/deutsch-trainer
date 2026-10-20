import { Section } from "@dt/ui";
import type { ReactNode } from "react";

/** A group of components in the gallery (h2). */
export function DemoGroup({
  title,
  description,
  children,
}: { title: string; description?: string; children: ReactNode }) {
  return (
    <Section title={title} {...(description ? { description } : {})} className="gap-4">
      <div className="flex flex-col gap-6">{children}</div>
    </Section>
  );
}

/** One component with its states (h3). */
export function Demo({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <Section title={title} level={3} {...(note ? { description: note } : {})}>
      {children}
    </Section>
  );
}

/** A row of examples that wraps on small screens. */
export function Row({ children }: { children: ReactNode }) {
  return <div className="flex flex-wrap items-center gap-3">{children}</div>;
}
