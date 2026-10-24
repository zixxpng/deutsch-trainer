// "Dein Wortschatz": the learner's highlights in this text, grouped by colour, each one opening the word sheet; the
// keyboard way to mark any word ("Wort suchen und markieren"); and all highlights as flashcards in one go.

import { MARK_CATEGORIES, type Mark, type Tokenized, phraseOf } from "@dt/daily";
import { Button, Card, TextField, cx } from "@dt/ui";
import { Layers, Search } from "lucide-react";
import { useState } from "react";
import { CATEGORY_LABEL, t } from "../strings.js";
import { CATEGORY_STYLE } from "../ui/categories.js";
import type { Range } from "./ReaderText.js";

export function Vocab({
  doc,
  marks,
  suggestions = [],
  onOpen,
  onSaveAll,
}: {
  doc: Tokenized;
  marks: readonly Mark[];
  /** Words worth marking in a text without highlights (its glossary nouns). */
  suggestions?: readonly Range[];
  onOpen: (range: Range) => void;
  onSaveAll: () => void;
}) {
  const [query, setQuery] = useState("");
  const [missing, setMissing] = useState(false);
  const find = () => {
    const q = query.trim().toLowerCase();
    if (!q) return;
    const tok =
      doc.tokens.find((x) => x.text.toLowerCase() === q) ?? doc.tokens.find((x) => x.text.toLowerCase().startsWith(q));
    setMissing(!tok);
    if (tok) onOpen({ from: tok.i, to: tok.i });
  };

  return (
    <Card as="section" aria-labelledby="lesen-vocab" className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h2 id="lesen-vocab" className="type-heading">
          {t.vocab}
        </h2>
        <p className="text-ink-2 text-sm">{marks.length > 0 ? t.vocabLead : t.vocabEmpty}</p>
      </div>
      {MARK_CATEGORIES.map((c) => {
        const group = marks.filter((m) => m.category === c);
        if (group.length === 0) return null;
        return (
          <section key={c} aria-label={`${CATEGORY_LABEL[c]}: ${group.length}`} className="flex flex-col gap-2">
            <h3 className="flex items-center gap-2 type-label">
              <span aria-hidden="true" className={cx("size-3 rounded-full", CATEGORY_STYLE[c].dot)} />
              {CATEGORY_LABEL[c]}
              <span className="type-meta text-ink-2 tabular-nums">{group.length}</span>
            </h3>
            <ul className="flex flex-wrap gap-1.5">
              {group.map((m) => (
                <li key={`${m.from}-${m.to}`}>
                  <button
                    type="button"
                    lang="de"
                    onClick={() => onOpen({ from: m.from, to: m.to })}
                    className={cx(
                      "min-h-touch rounded-full px-3 text-left font-serif transition-transform duration-fast active:scale-[0.97]",
                      "focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-2",
                      CATEGORY_STYLE[c].soft,
                    )}
                  >
                    {phraseOf(doc, m.from, m.to)}
                  </button>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
      {suggestions.length > 0 && (
        <section aria-labelledby="lesen-suggest" className="flex flex-col gap-2">
          <h3 id="lesen-suggest" className="type-label">
            {t.suggestions}
          </h3>
          <ul className="flex flex-wrap gap-1.5">
            {suggestions.map((r) => (
              <li key={r.from}>
                <button
                  type="button"
                  lang="de"
                  onClick={() => onOpen(r)}
                  className="min-h-touch rounded-full bg-surface-2 px-3 font-serif transition-transform duration-fast focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-2 active:scale-[0.97]"
                >
                  {phraseOf(doc, r.from, r.to)}
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
      {marks.length > 0 && (
        <Button variant="secondary" className="self-start" onPress={onSaveAll}>
          <Layers aria-hidden="true" />
          {t.vocabSaveAll}
        </Button>
      )}
      <form
        className="flex items-end gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          find();
        }}
      >
        <TextField
          label={t.findWord}
          value={query}
          onChange={(v) => {
            setQuery(v);
            setMissing(false);
          }}
          className="min-w-0 flex-1"
          {...(missing ? { errorMessage: t.findWordNone, isInvalid: true } : {})}
        />
        <Button type="submit" variant="secondary" aria-label={t.findWordOpen}>
          <Search aria-hidden="true" />
        </Button>
      </form>
    </Card>
  );
}
