/// <reference types="vite/client" />
// The bundled study texts as Markdown strings, by file name. Imported lazily (its own chunk), so the texts only load
// when Lesen opens.

import { BUNDLED_TEXTS, type BundledText } from "./catalog.js";

const FILES = import.meta.glob<string>("./texte/*.md", { query: "?raw", import: "default", eager: true });

export function bundledMarkdown(): { meta: BundledText; markdown: string }[] {
  return BUNDLED_TEXTS.flatMap((meta) => {
    const markdown = FILES[`./texte/${meta.file}.md`];
    return markdown === undefined ? [] : [{ meta, markdown }];
  });
}
