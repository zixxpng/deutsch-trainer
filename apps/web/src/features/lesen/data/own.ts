// Meine Texte: the bundled study texts and the texts the learner imports (.md) or pastes, read with the study-note
// parser and built into Articles like the daily texts, with their notes, word entries and the file's highlights.
// Built on the device each time Lesen opens (fast, and nothing derived needs storing). The learner's texts are kept
// as Markdown in their settings: on this device and in their backups, never sent anywhere.

import { type Article, LevelSchema } from "@dt/core";
import {
  type Mark,
  type NoteEntry,
  buildOwnArticle,
  fromCharMarks,
  ownTextId,
  parseStudyNote,
  tokenize,
} from "@dt/daily";
import { z } from "zod";
import type { LesenEmojiName } from "../ui/emoji.js";

export type OwnKind = "bundled" | "imported" | "pasted";

export interface OwnText {
  article: Article;
  /** The notes under the text (Markdown), "" when there are none. */
  notes: string;
  entries: NoteEntry[];
  /** The file's highlights, shown until the learner changes them. */
  fileMarks: Mark[];
  emoji: LesenEmojiName;
  kind: OwnKind;
  /** Where a bundled text comes from when it is not the learner's own writing. */
  origin?: string;
}

export const MY_TEXTS_KEY = "lesen.mytexts";
/** A text longer than this is not a reading text (a whole book, a wrong file). */
export const MAX_MARKDOWN = 200_000;

export const UserTextSchema = z.object({
  id: z.string(),
  title: z.string().min(1),
  markdown: z.string().max(MAX_MARKDOWN),
  kind: z.enum(["imported", "pasted"]),
  addedAt: z.number(),
  level: LevelSchema.optional(),
});
export type UserText = z.infer<typeof UserTextSchema>;
export const UserTextsSchema = z.array(UserTextSchema);

const BUNDLED_DATE = "2026-10-24";
export const OWN_SOURCE = "Meine Texte";

const dateOf = (ms: number) => new Date(ms).toISOString().slice(0, 10);

async function build(input: {
  id: string;
  title: string;
  markdown: string;
  date: string;
  kind: OwnKind;
  emoji: LesenEmojiName;
  attribution: string;
  level?: Article["level"] | undefined;
  topic?: string | undefined;
  origin?: string | undefined;
}): Promise<OwnText | null> {
  const note = parseStudyNote(input.markdown, input.title);
  if (!note.text.trim()) return null;
  const article = await buildOwnArticle({
    id: input.id,
    title: input.title,
    text: note.text,
    date: input.date,
    sourceName: OWN_SOURCE,
    attribution: input.attribution,
    level: input.level,
    topics: input.topic ? [input.topic] : [],
  });
  return {
    article,
    notes: note.notes,
    entries: note.entries,
    fileMarks: fromCharMarks(tokenize(note.text), note.marks),
    emoji: input.emoji,
    kind: input.kind,
    ...(input.origin ? { origin: input.origin } : {}),
  };
}

/** The study texts shipped with the app (see meine-texte/README.md). */
export async function bundledTexts(): Promise<OwnText[]> {
  const { bundledMarkdown } = await import("../meine-texte/load.js");
  const out = await Promise.all(
    bundledMarkdown().map(({ meta, markdown }) =>
      build({
        id: ownTextId(meta.title, "mein"),
        title: meta.title,
        markdown,
        date: BUNDLED_DATE,
        kind: "bundled",
        emoji: meta.emoji,
        attribution: meta.origin ? `Aus deiner Sammlung (${meta.origin})` : "Aus deiner Sammlung",
        level: meta.level,
        topic: meta.topic,
        origin: meta.origin,
      }),
    ),
  );
  return out.filter((t): t is OwnText => t !== null);
}

/** The learner's imported and pasted texts; a text that no longer parses is left out, not lost. */
export async function userTexts(list: readonly UserText[]): Promise<OwnText[]> {
  const out = await Promise.all(
    list.map((u) =>
      build({
        id: u.id,
        title: u.title,
        markdown: u.markdown,
        date: dateOf(u.addedAt),
        kind: u.kind,
        emoji: u.kind === "pasted" ? "clipboard" : "memo",
        attribution: u.kind === "pasted" ? "Von dir eingefügt" : "Von dir importiert",
        level: u.level,
      }).catch(() => null),
    ),
  );
  return out.filter((t): t is OwnText => t !== null);
}

/** A title for a pasted text without one: its first heading, else its first words. */
export function titleFor(markdown: string): string {
  const heading = /^#{1,6}\s+(.+)$/m.exec(markdown)?.[1];
  const words = (heading ?? markdown.replace(/<[^>]+>|[*_#>`[\]]/g, " ")).trim().split(/\s+/).filter(Boolean);
  const title = words.slice(0, 8).join(" ");
  return title ? (words.length > 8 && !heading ? `${title} …` : title) : "Mein Text";
}

/** A new user text with an id that no other text has. */
export function newUserText(
  input: { title: string; markdown: string; kind: UserText["kind"] },
  taken: ReadonlySet<string>,
  now = Date.now(),
): UserText {
  const base = ownTextId(input.title, "text");
  let id = base;
  for (let i = 2; taken.has(id); i++) id = `${base}-${i}`;
  return { id, title: input.title.trim(), markdown: input.markdown, kind: input.kind, addedAt: now };
}
