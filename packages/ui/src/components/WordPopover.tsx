import type { Level } from "@dt/core";
import { Bookmark, BookmarkCheck } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "react-aria-components";
import { uiStrings } from "../strings.js";
import { type Article, ArticleTag, LevelBadge } from "./Badges.js";
import { Button as UiButton } from "./Button.js";
import { DialogTrigger } from "./Dialog.js";
import { Popover } from "./Popover.js";
import { SkeletonText } from "./Skeleton.js";

/** What the popover shows; WS-12 maps lexicon entries to this. */
export interface WordEntryView {
  lemma: string;
  article?: Article;
  /** `null`: no plural. */
  plural?: string | null;
  /** Word class or grammar note, e.g. "Nomen" or "trennbar: an|rufen". */
  grammar?: string;
  /** Meaning: a simple German definition or a helper-language gloss. */
  meaning?: ReactNode;
  example?: ReactNode;
  level?: Level;
}

export interface WordPopoverProps {
  /** The word as it appears in the text; it becomes the trigger. */
  word: string;
  /** `undefined` while loading, `null` when the dictionary has no entry. */
  entry: WordEntryView | null | undefined;
  /** Look the word up when the popover opens. */
  onOpenChange?: (isOpen: boolean) => void;
  onSave?: () => void;
  isSaved?: boolean;
}

/**
 * Tap any German word to see its entry. A shell: content comes from the lexicon (WS-12). The trigger keeps the
 * surrounding text style and is marked by a dotted underline.
 */
export function WordPopover({ word, entry, onOpenChange, onSave, isSaved }: WordPopoverProps) {
  return (
    <DialogTrigger {...(onOpenChange ? { onOpenChange } : {})}>
      <Button className="inline cursor-pointer rounded-xs underline decoration-ink-3 decoration-dotted underline-offset-4 transition-colors duration-fast data-hovered:bg-hl-soft data-pressed:bg-hl-soft">
        {word}
      </Button>
      <Popover aria-label={word} placement="bottom start">
        {entry === undefined ? (
          <>
            <output className="sr-only">{uiStrings.loading}</output>
            <SkeletonText lines={3} className="w-56" />
          </>
        ) : entry === null ? (
          <p className="text-ink-2 text-sm">{uiStrings.wordNotFound}</p>
        ) : (
          <div className="flex flex-col gap-2">
            <p className="flex flex-wrap items-center gap-2">
              {entry.article && <ArticleTag article={entry.article} />}
              <span className="font-semibold font-serif text-xl">{entry.lemma}</span>
              {entry.level && <LevelBadge level={entry.level} />}
            </p>
            {(entry.grammar || entry.plural !== undefined) && (
              <p className="text-ink-2 text-sm">
                {[entry.grammar, entry.plural === undefined ? null : `${uiStrings.plural}: ${entry.plural ?? "–"}`]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            )}
            {entry.meaning && <p>{entry.meaning}</p>}
            {entry.example && <p className="font-serif text-ink-2 italic">{entry.example}</p>}
            {onSave && (
              <UiButton
                variant="secondary"
                onPress={onSave}
                isDisabled={isSaved ?? false}
                className="mt-1 self-start data-disabled:opacity-100"
              >
                {isSaved ? <BookmarkCheck aria-hidden="true" /> : <Bookmark aria-hidden="true" />}
                {isSaved ? uiStrings.savedWord : uiStrings.saveWord}
              </UiButton>
            )}
          </div>
        )}
      </Popover>
    </DialogTrigger>
  );
}
