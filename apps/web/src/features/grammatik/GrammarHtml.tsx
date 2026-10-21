import { sanitizeHtml } from "@dt/content/html";
import { cx } from "@dt/ui";
import "./grammar.css";

/**
 * Ported grammar HTML. The content compiler already sanitised it (allowlist: formatting and table tags, `class`
 * only); it is sanitised once more here, so nothing but that allowlist can reach the DOM.
 */
export function GrammarHtml({ html, className, inline }: { html: string; className?: string; inline?: boolean }) {
  // Tables scroll sideways on phones: their box must be reachable by keyboard (WCAG 2.1.1), so it gets a tab stop
  // and a name. Added after sanitising, with fixed text only.
  const clean = sanitizeHtml(html).replaceAll(
    '<div class="tbl">',
    '<div class="tbl" tabindex="0" role="region" aria-label="Tabelle">',
  );
  if (inline)
    // biome-ignore lint/security/noDangerouslySetInnerHtml: allowlist-sanitised content HTML (see above)
    return <span className={cx("grammar-html-inline", className)} dangerouslySetInnerHTML={{ __html: clean }} />;
  // biome-ignore lint/security/noDangerouslySetInnerHtml: allowlist-sanitised content HTML (see above)
  return <div className={cx("grammar-html", className)} dangerouslySetInnerHTML={{ __html: clean }} />;
}
