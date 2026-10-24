// The reader (WS-05): the text in Literata with the learner's highlighter (five colours, tap or select words), the
// word sheet (notes, glossary, sentence, flashcard), read aloud, text settings and reading progress; then "Fertig
// gelesen" with the next steps (Selbsttest from the highlights, the exercises, telc Teil 1), the learner's notes for
// own texts and a writing prompt. Daily texts name their source and licence under the text.

import type { Article } from "@dt/core";
import { type Mark, canTelc, clearMarks, deutschLesen, extend, markAt, selfTest, setMark, tokenize } from "@dt/daily";
import {
  Button,
  Card,
  Dialog,
  DialogTrigger,
  LevelBadge,
  Link,
  PageHeader,
  ReaderLayout,
  SkeletonText,
  TextArea,
  cx,
  showToast,
} from "@dt/ui";
import { useNavigate, useParams } from "@tanstack/react-router";
import { ArrowRight, BookOpenCheck, Trash2 } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Link as AriaLink } from "react-aria-components";
import { z } from "zod";
import { useSetting } from "../../platform/index.js";
import { noteIdFor, saveWord } from "./data/actions.js";
import { findText, markRead, removeUserText, useLibrary } from "./data/library.js";
import { useMarks, useRecent, withProgress } from "./data/marks.js";
import type { OwnText } from "./data/own.js";
import { lesenStore } from "./data/store.js";
import { NotesView } from "./reader/NotesView.js";
import { type Range, ReaderText } from "./reader/ReaderText.js";
import { type Pen, type Spacing, type TextSize, Toolbar } from "./reader/Toolbar.js";
import { Vocab } from "./reader/Vocab.js";
import { WordSheet, vocabFor, wordInfo } from "./reader/WordSheet.js";
import { useSpeech } from "./reader/speech.js";
import { t } from "./strings.js";
import { LesenEmoji, type LesenEmojiName } from "./ui/emoji.js";
import { sourceEmoji, topicEmoji } from "./ui/topics.js";

const PREFS_KEY = "lesen.reader";
const PrefsSchema = z.object({ size: z.enum(["s", "m", "l"]), spacing: z.enum(["normal", "wide"]) });
const DEFAULT_PREFS = { size: "m", spacing: "normal" } as const;

const SIZE_CLASS: Record<TextSize, string> = { s: "text-base", m: "", l: "text-xl" };
const SPACING_CLASS: Record<Spacing, string> = { normal: "", wide: "leading-loose" };

const LICENSE_URL: Record<string, string> = {
  "CC-BY-SA": "https://creativecommons.org/licenses/by-sa/4.0/deed.de",
  "CC-BY": "https://creativecommons.org/licenses/by/4.0/deed.de",
  "CC-BY-NC": "https://creativecommons.org/licenses/by-nc/4.0/deed.de",
};
const LICENSE_NAME: Record<string, string> = {
  "CC-BY-SA": "CC BY-SA 4.0",
  "CC-BY": "CC BY 4.0",
  "CC-BY-NC": "CC BY-NC 4.0",
  PD: "gemeinfrei",
};

/** The first word of each glossary noun in the text: suggestions to mark in a text without highlights. */
function suggestions(article: Article, doc: ReturnType<typeof tokenize>): Range[] {
  const out: Range[] = [];
  for (const g of article.glossary) {
    const tok = doc.tokens.find((x) => x.text === g.lemma);
    if (tok) out.push({ from: tok.i, to: tok.i });
  }
  return out.slice(0, 8);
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
    <Card as="section" aria-labelledby="lesen-write" className="flex flex-col gap-3">
      <h2 id="lesen-write" className="type-heading flex items-center gap-3">
        <LesenEmoji name="pencil" />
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

/** A next step after reading: a white card with its picture, what it is, and the round arrow. */
function NextCard({ href, emoji, title, lead }: { href?: string; emoji: LesenEmojiName; title: string; lead: string }) {
  const body = (
    <>
      <LesenEmoji name={emoji} />
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <strong className="type-subheading">{title}</strong>
        <span className="text-ink-2 text-sm">{lead}</span>
      </span>
      {href && (
        <span
          aria-hidden="true"
          className="grid size-11 shrink-0 place-items-center rounded-full bg-brand text-on-brand"
        >
          <ArrowRight className="size-5" />
        </span>
      )}
    </>
  );
  const box = "flex items-center gap-3 rounded-lg bg-surface p-4 shadow-card";
  return (
    <li className="min-w-0">
      {href ? (
        <AriaLink
          href={href}
          className={cx(
            box,
            "transition-[background-color,transform] duration-fast data-hovered:bg-surface-2 data-pressed:scale-[0.99]",
            "data-focus-visible:outline-2 data-focus-visible:outline-focus data-focus-visible:outline-offset-2",
          )}
        >
          {body}
        </AriaLink>
      ) : (
        <div className={cx(box, "opacity-80")}>{body}</div>
      )}
    </li>
  );
}

function Finish({
  article,
  marks,
  isRead,
  onFinish,
  selfTestCount,
}: {
  article: Article;
  marks: readonly Mark[];
  isRead: boolean;
  onFinish: () => void;
  selfTestCount: number;
}) {
  const telc = canTelc(article.text ?? "");
  const n = article.exercises.length;
  return (
    <Card as="section" tone="feature" aria-labelledby="lesen-finish" className="relative gap-5 overflow-hidden">
      {isRead ? (
        <div className="flex items-center gap-4">
          <LesenEmoji name="party" size="lg" surface className="motion-safe:animate-scale-in" />
          <div className="flex min-w-0 flex-col gap-1">
            <h2 id="lesen-finish" className="type-title">
              {t.finished}
            </h2>
            <p className="text-ink-2">{t.finishedLead(article.wordCount, marks.length)}</p>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="lesen-finish" className="type-heading flex items-center gap-3">
            <LesenEmoji name="openbook" surface />
            {t.next}
          </h2>
          <Button onPress={onFinish}>
            <BookOpenCheck aria-hidden="true" />
            {t.finish}
          </Button>
        </div>
      )}
      <ul className="grid gap-3 md:grid-cols-2">
        <NextCard
          {...(selfTestCount > 0 ? { href: `/lesen/${article.id}/selbsttest` } : {})}
          emoji="target"
          title={t.selfTest}
          lead={t.selfTestLead(selfTestCount)}
        />
        <NextCard
          {...(n > 0 ? { href: `/lesen/${article.id}/ueben` } : {})}
          emoji="puzzle"
          title={t.practice}
          lead={t.practiceLead(n)}
        />
        {telc && <NextCard href={`/lesen/${article.id}/telc`} emoji="trophy" title={t.telc} lead={t.telcLead} />}
      </ul>
    </Card>
  );
}

function RemoveText({ article }: { article: Article }) {
  const navigate = useNavigate();
  return (
    <DialogTrigger>
      <Button variant="ghost" className="self-start">
        <Trash2 aria-hidden="true" />
        {t.removeText}
      </Button>
      <Dialog
        title={t.removeText}
        description={t.removeConfirm(article.title)}
        actions={({ close }) => (
          <>
            <Button variant="ghost" onPress={close}>
              {t.cancel}
            </Button>
            <Button
              variant="danger"
              onPress={() => {
                close();
                void removeUserText(article.id).then(() => {
                  showToast({ title: t.removed(article.title) });
                  void navigate({ to: "/lesen" });
                });
              }}
            >
              {t.removeText}
            </Button>
          </>
        )}
      />
    </DialogTrigger>
  );
}

function SourceLine({ article, own }: { article: Article; own?: OwnText | undefined }) {
  if (own) {
    return (
      <div className="flex flex-col gap-2">
        <p>
          {article.attribution}. {t.ownLicense}
        </p>
        {own.kind !== "bundled" && <RemoveText article={article} />}
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-2">
      <p>
        {t.source}: {article.attribution}. {t.license}:{" "}
        {LICENSE_URL[article.license] ? (
          <Link href={LICENSE_URL[article.license] as string}>{LICENSE_NAME[article.license]}</Link>
        ) : (
          LICENSE_NAME[article.license]
        )}
      </p>
      {article.source.url && (
        <Link href={article.source.url} isExternal className="self-start">
          {/* Deutsch-Lesen.com texts are shown whole; the page there adds the quiz and the other levels. */}
          {article.source.name === deutschLesen.name
            ? t.quizOriginal(article.source.name)
            : t.readOriginal(article.source.name)}
        </Link>
      )}
    </div>
  );
}

function useScrollProgress(ref: React.RefObject<HTMLElement | null>): number {
  const [p, setP] = useState(0);
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const el = ref.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const seen = window.innerHeight - r.top;
      setP(Math.min(1, Math.max(0, r.height > 0 ? seen / r.height : 0)));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [ref]);
  return p;
}

function Reader({ article, own, isRead }: { article: Article; own?: OwnText | undefined; isRead: boolean }) {
  const doc = useMemo(() => tokenize(article.text ?? ""), [article.text]);
  const { marks, set: setMarks } = useMarks(article.id, own?.fileMarks);
  const prefs = useSetting(PREFS_KEY, PrefsSchema, DEFAULT_PREFS);
  const recent = useRecent();
  const speech = useSpeech(doc);
  const [pen, setPen] = useState<Pen>("off");
  const [range, setRange] = useState<Range | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [saved, setSaved] = useState<ReadonlySet<string>>(new Set());
  const openedAt = useRef(Date.now());
  const textRef = useRef<HTMLDivElement>(null);
  const progress = useScrollProgress(textRef);
  const entries = own?.entries ?? [];

  useEffect(() => {
    let alive = true;
    void lesenStore()
      .then((s) => s.savedCards())
      .then((ids) => alive && setSaved(ids));
    return () => {
      alive = false;
    };
  }, []);

  // Reading progress for "Weiterlesen", written when it grows by a tenth and when the reader closes.
  const lastSaved = useRef(0);
  const recentRef = useRef(recent);
  recentRef.current = recent;
  const progressRef = useRef(progress);
  progressRef.current = progress;
  useEffect(() => {
    if (!recent.loaded || progress < lastSaved.current + 0.1) return;
    lastSaved.current = progress;
    void recent.set(withProgress(recent.value, article.id, progress));
  }, [progress, recent, article.id]);
  useEffect(
    () => () => {
      const r = recentRef.current;
      if (r.loaded) void r.set(withProgress(r.value, article.id, progressRef.current));
    },
    [article.id],
  );

  const block = (i: number) => doc.blocks[doc.tokens[i]?.block ?? -1];
  const clamp = (r: Range): Range => {
    const b = block(r.from);
    return b ? { from: r.from, to: Math.min(r.to, b.to - 1) } : r;
  };
  const openSheet = (r: Range) => {
    setRange(clamp(r));
    setSheetOpen(true);
  };

  const onWord = (i: number) => {
    const m = markAt(marks, i);
    if (pen === "off") return openSheet(m ? { from: m.from, to: m.to } : { from: i, to: i });
    if (m && m.category === pen) setMarks(clearMarks(marks, m.from, m.to));
    else setMarks(setMark(marks, { from: m?.from ?? i, to: m?.to ?? i, category: pen }));
  };
  const onRange = (r: Range) => {
    const c = clamp(r);
    if (pen === "off") openSheet(c);
    else setMarks(setMark(marks, { ...c, category: pen }));
  };

  const info = range ? wordInfo(doc, range, marks, article, entries) : null;
  const mark = info?.mark;
  const vocab = info ? vocabFor(info, mark?.category, article.level) : null;
  const save = () => {
    if (!vocab) return;
    void saveWord(vocab, article).then(() => {
      setSaved((s) => new Set([...s, noteIdFor(vocab.lemma)]));
      showToast({ title: t.cardSaved(vocab.lemma), tone: "ok" });
    });
  };
  const saveAll = async () => {
    const list = marks.map((m) => {
      const i = wordInfo(doc, m, marks, article, entries);
      return vocabFor(i, m.category, article.level);
    });
    for (const v of list) await saveWord(v, article);
    setSaved((s) => new Set([...s, ...list.map((v) => noteIdFor(v.lemma))]));
    showToast({ title: t.vocabSavedAll(list.length), tone: "ok" });
  };
  const finish = () => void markRead(article, Date.now() - openedAt.current, marks.length);

  const selfTestCount = useMemo(
    () =>
      selfTest({
        articleId: article.id,
        doc,
        marks,
        level: article.level,
        entries,
        source: { kind: "user", license: "user-owned" },
      }).length,
    [article.id, article.level, doc, marks, entries],
  );

  const source = own ? "Meine Texte" : article.source.name;
  const sizeClass = SIZE_CLASS[prefs.value.size];
  const spacingClass = SPACING_CLASS[prefs.value.spacing];

  return (
    <article className="mx-auto grid w-full max-w-wide items-start gap-6 px-gutter py-6 md:py-10 xl:max-w-6xl xl:grid-cols-[minmax(0,1fr)_20rem] xl:gap-x-10">
      <PageHeader
        className="xl:col-start-1"
        back={{ href: "/lesen", label: t.back }}
        title={article.title}
        meta={
          <>
            <LesenEmoji name={topicEmoji(article, own)} size="sm" />
            <span className="inline-flex items-center gap-1.5">
              <LesenEmoji name={sourceEmoji(source)} size="sm" surface className="size-6 [&_svg]:size-3.5" />
              {source}
            </span>
            <LevelBadge level={article.level} />
            <span>
              {t.words(article.wordCount)} · {t.minutes(article.readingMinutes)}
            </span>
          </>
        }
      />
      <div className="flex min-w-0 flex-col gap-6 xl:col-start-1">
        <Toolbar
          pen={pen}
          onPen={setPen}
          speech={speech}
          size={prefs.value.size}
          onSize={(size) => void prefs.set({ ...prefs.value, size })}
          spacing={prefs.value.spacing}
          onSpacing={(spacing) => void prefs.set({ ...prefs.value, spacing })}
          progress={progress}
        />
        <div ref={textRef}>
          <ReaderText
            doc={doc}
            marks={marks}
            speaking={speech.current}
            selected={sheetOpen ? range : null}
            onWord={onWord}
            onRange={onRange}
            penOn={pen !== "off"}
            className={cx(sizeClass, spacingClass)}
          />
        </div>
        <footer className="max-w-reader text-ink-2 text-sm">
          <SourceLine article={article} own={own} />
        </footer>
      </div>
      <div className="flex min-w-0 flex-col gap-6 xl:col-start-1">
        <Finish article={article} marks={marks} isRead={isRead} onFinish={finish} selfTestCount={selfTestCount} />
      </div>
      <aside
        aria-label={t.vocab}
        className="flex min-w-0 flex-col gap-4 xl:sticky xl:top-[calc(var(--app-top-inset,0px)+1.5rem)] xl:col-start-2 xl:row-span-4 xl:row-start-1 xl:max-h-[calc(100dvh-var(--app-top-inset,0px)-var(--app-bottom-inset,0px)-3rem)] xl:overflow-y-auto"
      >
        <Vocab
          doc={doc}
          marks={marks}
          suggestions={marks.length === 0 ? suggestions(article, doc) : []}
          onOpen={openSheet}
          onSaveAll={() => void saveAll()}
        />
      </aside>
      <div className="flex min-w-0 flex-col gap-6 xl:col-start-1">
        {own?.notes && <NotesView markdown={own.notes} />}
        <WritingPrompt article={article} />
      </div>
      <WordSheet
        info={info}
        range={range}
        isOpen={sheetOpen}
        onOpenChange={setSheetOpen}
        onRange={(side, by) => range && setRange(extend(doc, range, side, by))}
        canGrow={{
          start: !!range && range.from > (block(range.from)?.from ?? 0),
          end: !!range && range.to < (block(range.from)?.to ?? 0) - 1,
        }}
        onMark={(category) => range && setMarks(setMark(marks, { ...range, category }))}
        onUnmark={() => range && setMarks(clearMarks(marks, range.from, range.to))}
        onSave={save}
        isSaved={!!vocab && saved.has(noteIdFor(vocab.lemma))}
      />
    </article>
  );
}

export function ArticlePage() {
  const { articleId = "" } = useParams({ strict: false }) as { articleId?: string };
  const library = useLibrary();
  const found = useMemo(() => findText(library, articleId), [library, articleId]);

  // The same ReaderLayout while loading and when the text is missing, so the h1 the shell focused stays in place.
  if (library.status === "loading" || (!found && library.fetching)) {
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
  if (!found) {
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
  return (
    <div className="flex flex-col pb-10">
      <Reader
        key={found.article.id}
        article={found.article}
        own={found.own}
        isRead={library.readIds.has(found.article.id)}
      />
    </div>
  );
}
