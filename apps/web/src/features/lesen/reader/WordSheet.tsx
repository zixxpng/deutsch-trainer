// The word sheet: the tapped word or phrase with what the learner's notes (or the glossary) say about it, the
// sentence it stands in, the five highlighter colours, one word more or less for a phrase, a dictionary link and
// "Als Karteikarte speichern". A bottom sheet on phones, a side panel from 768 px.

import type { Article, VocabEntry } from "@dt/core";
import {
  MARK_CATEGORIES,
  type Mark,
  type MarkCategory,
  type NoteEntry,
  type Tokenized,
  entryArticle,
  findEntry,
  markAt,
  phraseOf,
  sentenceAround,
} from "@dt/daily";
import { ArticleTag, Button, Chip, ChipGroup, IconButton, Link, Sheet, cx } from "@dt/ui";
import { Check, ChevronLeft, ChevronRight, Eraser, Plus } from "lucide-react";
import { Group } from "react-aria-components";
import { CATEGORY_LABEL, t } from "../strings.js";
import { CATEGORY_STYLE } from "../ui/categories.js";
import type { Range } from "./ReaderText.js";

const KIND: Record<MarkCategory, VocabEntry["kind"]> = {
  nomen: "N",
  verb: "V",
  adjektiv: "Adj",
  wendung: "A",
  wichtig: "A",
};

export interface WordInfo {
  phrase: string;
  sentence: string;
  entry?: NoteEntry | undefined;
  glossary?: VocabEntry | undefined;
  mark?: Mark | undefined;
}

/** What Lesen knows about tokens `from`–`to`: the learner's note, the glossary entry, the highlight on them. */
export function wordInfo(
  doc: Tokenized,
  range: Range,
  marks: readonly Mark[],
  article: Article,
  entries: readonly NoteEntry[],
): WordInfo {
  const phrase = phraseOf(doc, range.from, range.to);
  const lower = phrase.toLowerCase();
  return {
    phrase,
    sentence: sentenceAround(doc, range.from)?.text ?? "",
    entry: findEntry(entries, phrase),
    glossary: article.glossary.find((g) => g.lemma.toLowerCase() === lower),
    mark: markAt(marks, range.from),
  };
}

/** The flashcard entry for a word: the note's base form and meaning when there is one, else the words as written. */
export function vocabFor(info: WordInfo, category: MarkCategory | undefined, level: Article["level"]): VocabEntry {
  const article = info.entry ? entryArticle(info.entry) : info.glossary?.article;
  const lemma =
    info.entry?.term.replace(/^(der|die|das)\s+/i, "").replace(/,.*$/, "") ?? info.glossary?.lemma ?? info.phrase;
  return {
    lemma,
    kind: category ? KIND[category] : (info.glossary?.kind ?? "A"),
    ...(article ? { article } : {}),
    definition: info.entry?.meaning ?? info.glossary?.definition ?? "",
    ...(info.sentence ? { example: info.sentence } : {}),
    level,
  };
}

function Sentence({ sentence, phrase }: { sentence: string; phrase: string }) {
  const i = sentence.indexOf(phrase);
  if (i < 0) return <>{sentence}</>;
  return (
    <>
      {sentence.slice(0, i)}
      <strong className="rounded-sm bg-hl-soft px-0.5 font-semibold">{phrase}</strong>
      {sentence.slice(i + phrase.length)}
    </>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="type-meta text-ink-2">{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

export function WordSheet({
  info,
  range,
  isOpen,
  onOpenChange,
  onRange,
  canGrow,
  onMark,
  onUnmark,
  onSave,
  isSaved,
}: {
  info: WordInfo | null;
  range: Range | null;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  onRange: (side: "start" | "end", by: 1 | -1) => void;
  canGrow: { start: boolean; end: boolean };
  onMark: (category: MarkCategory) => void;
  onUnmark: () => void;
  onSave: () => void;
  isSaved: boolean;
}) {
  if (!info || !range) return null;
  const { entry, glossary, mark } = info;
  const article = entry ? entryArticle(entry) : glossary?.article;
  const multi = range.to > range.from;
  const lookup = info.phrase.split(/\s+/).length === 1 ? info.phrase : (entry?.term ?? info.phrase);
  return (
    <Sheet isOpen={isOpen} onOpenChange={onOpenChange} title={<span lang="de">{info.phrase}</span>}>
      <div className="flex flex-col gap-5">
        <Group className="flex flex-wrap items-center gap-2" aria-label={t.phrase}>
          <IconButton
            label={t.growStart}
            icon={<ChevronLeft />}
            isDisabled={!canGrow.start}
            onPress={() => onRange("start", 1)}
          />
          {multi && (
            <Button variant="ghost" onPress={() => onRange("start", -1)}>
              {t.shrinkStart}
            </Button>
          )}
          {multi && (
            <Button variant="ghost" onPress={() => onRange("end", -1)}>
              {t.shrinkEnd}
            </Button>
          )}
          <IconButton
            label={t.growEnd}
            icon={<ChevronRight />}
            isDisabled={!canGrow.end}
            onPress={() => onRange("end", 1)}
          />
        </Group>

        <section aria-labelledby="lesen-mark-as" className="flex flex-col gap-2">
          <h3 id="lesen-mark-as" className="type-label">
            {t.markAs}
          </h3>
          <ChipGroup
            aria-labelledby="lesen-mark-as"
            selectionMode="single"
            selectedKeys={mark ? [mark.category] : []}
            onSelectionChange={(keys) => {
              const k = [...keys][0] as MarkCategory | undefined;
              if (k) onMark(k);
              else onUnmark();
            }}
          >
            {MARK_CATEGORIES.map((c) => (
              <Chip key={c} id={c}>
                <span aria-hidden="true" className={cx("size-3 rounded-full", CATEGORY_STYLE[c].dot)} />
                {CATEGORY_LABEL[c]}
              </Chip>
            ))}
          </ChipGroup>
          {mark && (
            <Button variant="ghost" className="self-start" onPress={onUnmark}>
              <Eraser aria-hidden="true" />
              {t.unmark}
            </Button>
          )}
        </section>

        <dl className="flex flex-col gap-3 rounded-lg bg-surface-2 p-4">
          {(entry || glossary) && (
            <div className="flex flex-wrap items-center gap-2">
              {article && <ArticleTag article={article} />}
              <span lang="de" className="font-semibold">
                {entry?.term ?? glossary?.lemma}
              </span>
              {entry && <span className="type-meta text-ink-2">{t.fromNotes}</span>}
            </div>
          )}
          {entry?.forms && <Field label={t.forms}>{entry.forms}</Field>}
          {(entry?.meaning ?? glossary?.definition) && (
            <Field label={t.meaning}>{entry?.meaning ?? glossary?.definition}</Field>
          )}
          {info.sentence && (
            <Field label={t.inSentence}>
              <span lang="de" className="font-serif">
                <Sentence sentence={info.sentence} phrase={info.phrase} />
              </span>
            </Field>
          )}
          {entry?.example && (
            <Field label={t.example}>
              <span lang="de" className="font-serif">
                {entry.example}
              </span>
            </Field>
          )}
        </dl>

        <div className="flex flex-col gap-2">
          {!entry && !glossary?.definition && <p className="text-ink-2 text-sm">{t.noInfo}</p>}
          <div className="flex flex-wrap gap-x-4 gap-y-1">
            <Link isExternal href={`https://www.dwds.de/wb/${encodeURIComponent(lookup)}`}>
              {t.dwds}
            </Link>
            <Link isExternal href={`https://de.wiktionary.org/wiki/${encodeURIComponent(lookup)}`}>
              {t.wiktionary}
            </Link>
          </div>
        </div>

        <Button
          variant={isSaved ? "secondary" : "primary"}
          isDisabled={isSaved}
          onPress={onSave}
          className="data-disabled:opacity-100"
        >
          {isSaved ? <Check aria-hidden="true" /> : <Plus aria-hidden="true" />}
          {isSaved ? t.cardSaved(vocabFor(info, mark?.category, "B2").lemma) : t.saveCard}
        </Button>
      </div>
    </Sheet>
  );
}
