// The learner's own notes under a text, rendered from Markdown as React elements (no HTML strings): headings, lists,
// tables, callouts, highlights in the learner's colours. Long notes start folded.

import { type Inline, type MdBlock, parseMarkdown } from "@dt/daily";
import { Button, Card, Link, cx } from "@dt/ui";
import { ChevronDown, ChevronUp } from "lucide-react";
import { type ReactNode, useMemo, useState } from "react";
import { t } from "../strings.js";
import { CATEGORY_STYLE } from "../ui/categories.js";

function inline(nodes: readonly Inline[]): ReactNode[] {
  return nodes.map((n, i) => {
    const k = `${i}-${n.t}`;
    switch (n.t) {
      case "text":
        return n.v;
      case "strong":
        return (
          <strong key={k} className="font-semibold">
            {inline(n.c)}
          </strong>
        );
      case "em":
        return <em key={k}>{inline(n.c)}</em>;
      case "code":
        return (
          <code key={k} className="rounded-sm bg-surface-3 px-1 text-[0.9em]">
            {n.v}
          </code>
        );
      case "link":
        return (
          <Link key={k} href={n.href} isExternal>
            {inline(n.c)}
          </Link>
        );
      case "mark":
        return (
          <mark key={k} className={cx("rounded-[0.2em] px-[0.08em] text-ink", CATEGORY_STYLE[n.category].mark)}>
            {inline(n.c)}
          </mark>
        );
    }
  });
}

const CALLOUT: Record<string, string> = {
  example: "bg-ueben-soft",
  tip: "bg-ueben-soft",
  info: "bg-sprechen-soft",
  note: "bg-sprechen-soft",
  summary: "bg-brand-soft",
  abstract: "bg-brand-soft",
  warning: "bg-hl-soft",
  important: "bg-hl-soft",
};

function blocks(list: readonly MdBlock[], depth = 0): ReactNode[] {
  return list.map((b, i) => {
    const k = `${depth}-${i}`;
    switch (b.t) {
      case "heading": {
        const H = b.level <= 2 ? "h3" : "h4";
        return (
          <H key={k} className={b.level <= 2 ? "type-heading pt-3" : "type-subheading pt-2"}>
            {inline(b.c)}
          </H>
        );
      }
      case "p":
        return <p key={k}>{inline(b.c)}</p>;
      case "hr":
        return <hr key={k} className="border-line" />;
      case "code":
        return (
          <pre key={k} className="overflow-x-auto rounded-md bg-surface-3 p-3 text-sm">
            {b.v}
          </pre>
        );
      case "list":
        return (
          <ul key={k} className="flex flex-col gap-1">
            {b.items.map((item, j) => (
              <li
                // biome-ignore lint/suspicious/noArrayIndexKey: items of a fixed note
                key={j}
                className="flex gap-2"
                style={{ paddingInlineStart: `${item.depth * 1.25}rem` }}
              >
                <span aria-hidden="true" className="select-none text-ink-3">
                  {item.checked === undefined ? (item.depth === 0 ? "•" : "◦") : item.checked ? "☑" : "☐"}
                </span>
                <span className="min-w-0">{inline(item.c)}</span>
              </li>
            ))}
          </ul>
        );
      case "table":
        return (
          <div key={k} className="-mx-1 overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr>
                  {b.head.map((c, j) => (
                    // biome-ignore lint/suspicious/noArrayIndexKey: columns of a fixed table
                    <th key={j} className="border-line border-b px-2 py-1.5 font-semibold">
                      {inline(c)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {b.rows.map((row, r) => (
                  // biome-ignore lint/suspicious/noArrayIndexKey: rows of a fixed table
                  <tr key={r} className="align-top">
                    {row.map((c, j) => (
                      // biome-ignore lint/suspicious/noArrayIndexKey: cells of a fixed row
                      <td key={j} className="border-line border-b px-2 py-1.5">
                        {inline(c)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      case "quote":
        return (
          <div
            key={k}
            className={cx(
              "flex flex-col gap-2 rounded-md px-4 py-3",
              b.callout ? (CALLOUT[b.callout] ?? "bg-surface-2") : "bg-surface-2",
            )}
          >
            {b.title && <p className="font-semibold">{inline(b.title)}</p>}
            {blocks(b.c, depth + 1)}
          </div>
        );
    }
  });
}

export function NotesView({ markdown }: { markdown: string }) {
  const tree = useMemo(() => parseMarkdown(markdown), [markdown]);
  const long = tree.length > 14;
  const [open, setOpen] = useState(false);
  if (tree.length === 0) return null;
  const shown = long && !open ? tree.slice(0, 10) : tree;
  return (
    <Card as="section" aria-labelledby="lesen-notes" className="flex flex-col gap-3">
      <h2 id="lesen-notes" className="type-heading">
        {t.notes}
      </h2>
      <div lang="de" className="flex flex-col gap-3 [overflow-wrap:anywhere]">
        {blocks(shown)}
      </div>
      {long && (
        <Button variant="secondary" className="self-start" onPress={() => setOpen((o) => !o)} aria-expanded={open}>
          {open ? <ChevronUp aria-hidden="true" /> : <ChevronDown aria-hidden="true" />}
          {open ? t.notesLess : t.notesMore}
        </Button>
      )}
    </Card>
  );
}
