// The reading text with the learner's highlights: every word is a token (tap it), every highlight a button (Tab to
// it, Enter opens it) with its word class spoken after the words, the sentence being read aloud tinted. Selecting
// several words with the finger or the mouse gives a phrase. Blocks re-render only when their own marks change.

import { type Mark, type Segment, type Tokenized, blockSegments } from "@dt/daily";
import { cx } from "@dt/ui";
import { memo, useEffect, useRef } from "react";
import { CATEGORY_LABEL } from "../strings.js";
import { CATEGORY_STYLE } from "../ui/categories.js";

export interface Range {
  from: number;
  to: number;
}

interface Props {
  doc: Tokenized;
  marks: readonly Mark[];
  /** Characters of the sentence being read aloud. */
  speaking?: { start: number; end: number } | null;
  /** The words the word sheet is open for. */
  selected?: Range | null;
  /** A tap on a word (or Enter on a highlight: its first word). */
  onWord: (i: number) => void;
  /** Several words selected at once. */
  onRange: (range: Range) => void;
  /** With a pen on, selections become highlights right away (also on touch, after the handles settle). */
  penOn: boolean;
  className?: string;
}

const inRange = (i: number, r: Range | null | undefined) => !!r && r.from <= i && i <= r.to;

function words(seg: Segment[], marksStart: number, props: BlockProps) {
  return seg.map((s, k) => {
    if (s.kind === "gap") return s.text;
    if (s.kind === "word") {
      const t = s.token;
      const speaking = props.speaking && t.start >= props.speaking.start && t.end <= props.speaking.end;
      return (
        <span
          key={t.i}
          data-ti={t.i}
          className={cx(
            "cursor-pointer rounded-[0.2em] transition-colors duration-fast",
            speaking && "bg-hl-soft",
            inRange(t.i, props.selected) && "outline-2 outline-brand outline-offset-1",
          )}
        >
          {t.text}
        </span>
      );
    }
    const style = CATEGORY_STYLE[s.mark.category];
    return (
      // A <button> is laid out as an inline block, so a highlight of several words could not wrap with the line: an
      // inline span with the button role instead (Enter and Space are handled on the text, see ReaderText).
      <span
        // biome-ignore lint/suspicious/noArrayIndexKey: segments of a fixed block, rebuilt with the marks
        key={`m${marksStart}-${k}`}
        // biome-ignore lint/a11y/useSemanticElements: see above
        role="button"
        tabIndex={0}
        data-mark-from={s.mark.from}
        className={cx(
          "cursor-pointer rounded-[0.25em] px-[0.08em] [box-decoration-break:clone] [-webkit-box-decoration-break:clone]",
          "focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-2",
          style.mark,
        )}
      >
        {words(s.pieces, marksStart, props)}
        <span className="sr-only">{` (${CATEGORY_LABEL[s.mark.category]})`}</span>
      </span>
    );
  });
}

interface BlockProps {
  doc: Tokenized;
  index: number;
  marks: readonly Mark[];
  speaking?: { start: number; end: number } | null | undefined;
  selected?: Range | null | undefined;
}

const sig = (marks: readonly Mark[]) => marks.map((m) => `${m.from}-${m.to}-${m.category}`).join();
const same = (a: BlockProps, b: BlockProps) =>
  a.doc === b.doc &&
  a.index === b.index &&
  a.speaking === b.speaking &&
  a.selected === b.selected &&
  sig(a.marks) === sig(b.marks);

const Block = memo(function Block(props: BlockProps) {
  const block = props.doc.blocks[props.index];
  if (!block) return null;
  const segs = blockSegments(props.doc, props.index, props.marks);
  if (block.heading) return <h2 className="pt-2 font-sans type-heading">{words(segs, block.from, props)}</h2>;
  return <p>{words(segs, block.from, props)}</p>;
}, same);

function tokensIn(container: HTMLElement, sel: Selection): Range | null {
  if (sel.isCollapsed || sel.rangeCount === 0) return null;
  const range = sel.getRangeAt(0);
  if (!container.contains(range.commonAncestorContainer)) return null;
  let from = -1;
  let to = -1;
  for (const el of container.querySelectorAll<HTMLElement>("[data-ti]")) {
    if (!range.intersectsNode(el)) continue;
    const i = Number(el.dataset.ti);
    if (from < 0) from = i;
    to = i;
  }
  return from < 0 ? null : { from, to };
}

export function ReaderText({ doc, marks, speaking, selected, onWord, onRange, penOn, className }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const tookSelection = useRef(false);

  const takeSelection = () => {
    const sel = window.getSelection();
    const el = ref.current;
    if (!sel || !el) return false;
    const range = tokensIn(el, sel);
    if (!range || range.from === range.to) return false;
    sel.removeAllRanges();
    onRange(range);
    return true;
  };

  const latestTake = useRef(takeSelection);
  latestTake.current = takeSelection;

  // Touch selections end with the system handles, not with a pointer event: with a pen on, take them once they settle.
  useEffect(() => {
    if (!penOn) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const onChange = () => {
      clearTimeout(timer);
      timer = setTimeout(() => void latestTake.current(), 700);
    };
    document.addEventListener("selectionchange", onChange);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("selectionchange", onChange);
    };
  }, [penOn]);

  return (
    // The pointer path (tap a word, select words) has keyboard equivalents: Tab to a highlight and press Enter, or
    // "Wort suchen und markieren" for any word.
    <div
      ref={ref}
      lang="de"
      data-reader-text=""
      onPointerUp={() => {
        tookSelection.current = takeSelection();
      }}
      onClick={(e) => {
        if (tookSelection.current) {
          tookSelection.current = false;
          return;
        }
        const target = e.target as HTMLElement;
        const word = target.closest<HTMLElement>("[data-ti]");
        if (word) return onWord(Number(word.dataset.ti));
        const mark = target.closest<HTMLElement>("[data-mark-from]");
        if (mark) onWord(Number(mark.dataset.markFrom));
      }}
      onKeyDown={(e) => {
        const mark = (e.target as HTMLElement).closest<HTMLElement>("[data-mark-from]");
        if (!mark || (e.key !== "Enter" && e.key !== " ")) return;
        e.preventDefault();
        onWord(Number(mark.dataset.markFrom));
      }}
      className={cx("type-reading max-w-reader [overflow-wrap:break-word] [&>*+*]:mt-[1em]", className)}
    >
      {doc.blocks.map((b) => {
        const blockMarks = marks.filter((m) => m.from >= b.from && m.from < b.to);
        const sp = speaking && speaking.start < b.end && speaking.end > b.start ? speaking : null;
        const sel = selected && selected.from < b.to && selected.to >= b.from ? selected : null;
        return <Block key={b.index} doc={doc} index={b.index} marks={blockMarks} speaking={sp} selected={sel} />;
      })}
    </div>
  );
}
