// The reader (WS-05 task 5.8): the text in the ReaderLayout with its glossary words marked (tap for the word, save it
// as a flashcard), source and licence under it, then the exercises and a writing prompt.

import type { Article, VocabEntry } from "@dt/core";
import {
  ArticleTag,
  Button,
  ButtonLink,
  Card,
  IconButton,
  LevelBadge,
  Link,
  ReaderLayout,
  SegmentedControl,
  SkeletonText,
  TextArea,
  WordPopover,
  showToast,
} from "@dt/ui";
import { useParams } from "@tanstack/react-router";
import { BookOpenCheck, Check, ExternalLink, Plus } from "lucide-react";
import { type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { z } from "zod";
import { SectionIcon } from "../../app/SectionIcon.js";
import { useSetting } from "../../platform/index.js";
import { noteIdFor, saveWord } from "./data/actions.js";
import { markRead, useLibrary } from "./data/library.js";
import { lesenStore } from "./data/store.js";
import { t } from "./strings.js";

const SIZE_KEY = "lesen.textSize";
const SizeSchema = z.enum(["normal", "large"]);
type Size = z.infer<typeof SizeSchema>;
const SIZES: readonly { id: Size; label: string; "aria-label": string }[] = [
  { id: "normal", label: "A", "aria-label": t.sizeNormal },
  { id: "large", label: "A+", "aria-label": t.sizeLarge },
];

const LICENSE_URL: Record<string, string> = {
  "CC-BY-SA": "https://creativecommons.org/licenses/by-sa/4.0/deed.de",
  "CC-BY": "https://creativecommons.org/licenses/by/4.0/deed.de",
};
const LICENSE_NAME: Record<string, string> = { "CC-BY-SA": "CC BY-SA 4.0", "CC-BY": "CC BY 4.0", PD: "gemeinfrei" };

function escapeRe(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * The paragraphs with the first occurrence of each glossary word turned into a WordPopover. Other words stay plain
 * text until the lexicon (WS-12) can look up any word.
 */
function MarkedText({
  article,
  saved,
  onSave,
}: {
  article: Article;
  saved: ReadonlySet<string>;
  onSave: (entry: VocabEntry) => void;
}) {
  const paragraphs = (article.text ?? "").split(/\n\s*\n/).filter(Boolean);
  const byLemma = new Map(article.glossary.map((g) => [g.lemma, g]));
  const pattern =
    byLemma.size > 0
      ? new RegExp(`(?<![\\p{L}-])(${[...byLemma.keys()].map(escapeRe).join("|")})(?![\\p{L}-])`, "u")
      : null;
  const marked = new Set<string>();

  return paragraphs.map((para, pi) => {
    const parts: ReactNode[] = [];
    let rest = para;
    while (pattern) {
      const m = pattern.exec(rest);
      if (!m || m.index === undefined) break;
      const word = m[1] ?? "";
      const entry = byLemma.get(word);
      parts.push(rest.slice(0, m.index));
      if (entry && !marked.has(word)) {
        marked.add(word);
        parts.push(
          <WordPopover
            key={`${pi}-${m.index}-${word}`}
            word={word}
            entry={{
              lemma: entry.lemma,
              grammar: "Nomen",
              ...(entry.article ? { article: entry.article } : {}),
              ...(entry.plural !== undefined ? { plural: entry.plural } : {}),
              ...(entry.definition ? { meaning: entry.definition } : {}),
              ...(entry.example ? { example: entry.example } : {}),
            }}
            onSave={() => onSave(entry)}
            isSaved={saved.has(noteIdFor(entry.lemma))}
          />,
        );
      } else {
        parts.push(word);
      }
      rest = rest.slice(m.index + word.length);
    }
    parts.push(rest);
    // biome-ignore lint/suspicious/noArrayIndexKey: paragraphs of a fixed text, never reordered
    return <p key={pi}>{parts}</p>;
  });
}

function Glossary({
  article,
  saved,
  onSave,
}: {
  article: Article;
  saved: ReadonlySet<string>;
  onSave: (entry: VocabEntry) => void;
}) {
  return (
    <Card className="flex flex-col gap-3">
      <div className="flex flex-col gap-1">
        <h2 id="lesen-glossary" className="type-subheading">
          {t.glossary}
        </h2>
        <p className="text-ink-2 text-sm">{article.glossary.length > 0 ? t.glossaryLead : t.noGlossary}</p>
      </div>
      {article.glossary.length > 0 && (
        <ul className="flex flex-col">
          {article.glossary.map((g) => {
            const isSaved = saved.has(noteIdFor(g.lemma));
            return (
              <li key={g.lemma} className="flex min-h-touch items-center gap-2">
                {g.article && <ArticleTag article={g.article} />}
                <span lang="de" className="min-w-0 flex-1 font-semibold">
                  {g.lemma}
                </span>
                <IconButton
                  label={isSaved ? t.cardSaved(g.lemma) : `${g.lemma}: ${t.saveCard}`}
                  icon={isSaved ? <Check /> : <Plus />}
                  isDisabled={isSaved}
                  onPress={() => onSave(g)}
                  className="data-disabled:opacity-100"
                />
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}

function WritingPrompt({ article }: { article: Article }) {
  const [text, setText] = useState("");
  const [savedText, setSavedText] = useState("");
  useEffect(() => {
    let alive = true;
    void lesenStore()
      .then((s) => s.notes())
      .then((notes) => {
        if (!alive) return;
        setText(notes[article.id] ?? "");
        setSavedText(notes[article.id] ?? "");
      });
    return () => {
      alive = false;
    };
  }, [article.id]);
  const save = async () => {
    await (await lesenStore()).setNote(article.id, text);
    setSavedText(text);
  };
  if (!article.writingPrompt) return null;
  return (
    <Card as="section" aria-labelledby="lesen-write" className="flex max-w-reader flex-col gap-3">
      <h2 id="lesen-write" className="type-heading">
        {t.writeTitle}
      </h2>
      <p>{article.writingPrompt}</p>
      <TextArea label={t.writeLabel} value={text} onChange={setText} rows={4} lang="de" />
      <div className="flex items-center gap-3">
        <Button variant="secondary" onPress={() => void save()} isDisabled={text === savedText}>
          {t.writeSave}
        </Button>
        {text === savedText && savedText && <output className="text-ink-2 text-sm">{t.writeSaved}</output>}
      </div>
    </Card>
  );
}

export function ArticlePage() {
  const { articleId = "" } = useParams({ strict: false }) as { articleId?: string };
  const library = useLibrary();
  const size = useSetting(SIZE_KEY, SizeSchema, "normal");
  const [saved, setSaved] = useState<ReadonlySet<string>>(new Set());
  const openedAt = useRef(Date.now());

  useEffect(() => {
    let alive = true;
    void lesenStore()
      .then((s) => s.savedCards())
      .then((ids) => alive && setSaved(ids));
    return () => {
      alive = false;
    };
  }, []);

  const article = useMemo(
    () => (library.status === "ready" ? library.articles.find((a) => a.id === articleId) : undefined),
    [library, articleId],
  );

  // The same ReaderLayout while loading and when the text is missing, so the h1 the shell focused stays in place.
  if (library.status === "loading" || (!article && library.fetching)) {
    return (
      <div className="flex flex-col pb-10">
        <ReaderLayout title={t.title} back={{ href: "/lesen", label: t.back }}>
          <div aria-busy="true">
            <output className="sr-only">{t.loading}</output>
            <SkeletonText lines={8} />
          </div>
        </ReaderLayout>
      </div>
    );
  }
  if (!article) {
    return (
      <div className="flex flex-col pb-10">
        <ReaderLayout title={t.notFound} back={{ href: "/lesen", label: t.back }}>
          <p>
            <Link href="/lesen">{t.back}</Link>
          </p>
        </ReaderLayout>
      </div>
    );
  }

  const isRead = library.readIds.has(article.id);
  const onSave = (entry: VocabEntry) => {
    void saveWord(entry, article).then(() => {
      setSaved((s) => new Set([...s, noteIdFor(entry.lemma)]));
      showToast({ title: t.cardSaved(entry.lemma), tone: "ok" });
    });
  };
  const n = article.exercises.length;

  return (
    <div className="flex flex-col pb-10">
      <ReaderLayout
        title={article.title}
        back={{ href: "/lesen", label: t.back }}
        meta={
          <>
            <LevelBadge level={article.level} />
            <span>
              {article.source.name} · {t.words(article.wordCount)} · {t.minutes(article.readingMinutes)}
            </span>
          </>
        }
        actions={
          <SegmentedControl
            aria-label={t.textSize}
            options={SIZES}
            value={size.value}
            onChange={(v) => void size.set(v)}
          />
        }
        asideLabel={t.glossary}
        aside={<Glossary article={article} saved={saved} onSave={onSave} />}
        footer={
          <div className="flex flex-col gap-2">
            <p>
              {t.source}: {article.attribution}. {t.license}:{" "}
              {LICENSE_URL[article.license] ? (
                <Link href={LICENSE_URL[article.license] as string}>{LICENSE_NAME[article.license]}</Link>
              ) : (
                LICENSE_NAME[article.license]
              )}
            </p>
            <Link href={article.source.url} className="inline-flex items-center gap-1 self-start">
              {t.readOriginal(article.source.name)}
              <ExternalLink aria-hidden="true" className="size-4" />
            </Link>
          </div>
        }
      >
        <div className={size.value === "large" ? "text-xl leading-relaxed [&>*+*]:mt-[1em]" : "[&>*+*]:mt-[1em]"}>
          <MarkedText article={article} saved={saved} onSave={onSave} />
        </div>
      </ReaderLayout>

      <div className="mx-auto flex w-full max-w-wide flex-col gap-4 px-gutter xl:max-w-6xl">
        {/* The screen's one feature panel: the next step after reading. */}
        <Card as="section" tone="feature" aria-labelledby="lesen-after" className="max-w-reader gap-4">
          <h2 id="lesen-after" className="type-heading flex items-center gap-3">
            <SectionIcon section="medien" well="surface" />
            {t.afterReading}
          </h2>
          <p className="text-ink-2">{n > 0 ? t.practice(n) : t.noPractice}</p>
          <div className="flex flex-wrap gap-2">
            {n > 0 && (
              <ButtonLink
                href={`/lesen/${article.id}/ueben`}
                onPress={() => void markRead(article, Date.now() - openedAt.current)}
              >
                {t.practiceStart}
              </ButtonLink>
            )}
            <Button
              variant="raised"
              isDisabled={isRead}
              onPress={() => void markRead(article, Date.now() - openedAt.current)}
              className="data-disabled:opacity-100"
            >
              {isRead ? <Check aria-hidden="true" /> : <BookOpenCheck aria-hidden="true" />}
              {isRead ? t.isRead : t.markRead}
            </Button>
          </div>
        </Card>
        <WritingPrompt article={article} />
      </div>
    </div>
  );
}
