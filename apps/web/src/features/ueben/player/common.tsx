// Building blocks shared by the exercise renderers: highlighted text, the sentence with its gaps, the footer slot of
// the session screen, keyboard shortcuts and the mapping of a grade onto the FeedbackPanel shell of @dt/ui.

import type { GradeError } from "@dt/core";
import type { Segment } from "@dt/engine/light";
import { FeedbackPanel, Gap, type Verdict } from "@dt/ui";
import { type ReactNode, createContext, useContext, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { t } from "../strings.js";

/** Text with the highlighter on what matters (the answer, an ending). */
export function Segments({ parts }: { parts: readonly Segment[] }) {
  return (
    <>
      {parts.map((s, i) =>
        s.hl ? (
          // biome-ignore lint/suspicious/noArrayIndexKey: segments are static per render
          <mark key={i} className="rounded-xs bg-hl px-0.5 text-hl-ink">
            {s.text}
          </mark>
        ) : (
          // biome-ignore lint/suspicious/noArrayIndexKey: segments are static per render
          <span key={i}>{s.text}</span>
        ),
      )}
    </>
  );
}

/** A sentence split at its gaps (`null` = gap); `fill` replaces the gaps once known. */
export function GapSentence({ parts, fill }: { parts: readonly (string | null)[]; fill?: ReactNode }) {
  return (
    <>
      {parts.map((p, i) =>
        p === null ? (
          // biome-ignore lint/suspicious/noArrayIndexKey: parts are static per item
          <Gap key={i}>{fill}</Gap>
        ) : (
          // biome-ignore lint/suspicious/noArrayIndexKey: parts are static per item
          <span key={i}>{p}</span>
        ),
      )}
    </>
  );
}

/** Small hint tags under a sentence (base form, "Plural", the noun with its article). */
export function Hints({ items }: { items: readonly { text: string; soft?: boolean }[] }) {
  if (!items.length) return null;
  return (
    <ul className="flex flex-wrap gap-2" aria-label="Hinweise zur Aufgabe">
      {items.map((h) => (
        <li
          key={h.text}
          className={
            h.soft
              ? "rounded-sm bg-surface-2 px-2.5 py-1 text-ink-2 text-sm"
              : "rounded-sm bg-surface-2 px-2.5 py-1 font-serif text-base"
          }
        >
          {h.text}
        </li>
      ))}
    </ul>
  );
}

// ---------- footer slot ----------

export const FooterSlotContext = createContext<HTMLElement | null>(null);

/** Renders the item's actions into the sticky footer of the SessionLayout. */
export function SessionFooter({ children }: { children: ReactNode }) {
  const slot = useContext(FooterSlotContext);
  return slot ? createPortal(children, slot) : <div className="flex gap-2 *:flex-1">{children}</div>;
}

// ---------- keyboard ----------

function isTyping(el: EventTarget | null): boolean {
  if (!(el instanceof HTMLElement)) return false;
  if (el.isContentEditable) return true;
  if (el instanceof HTMLInputElement) return el.type !== "radio";
  return el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement;
}

/**
 * Legacy shortcuts: 1–4 pick an option, Enter checks or continues. Ignored while typing (the field handles Enter),
 * with modifier keys and while a dialog is open; Enter is left to buttons and links, which act on it themselves.
 */
export function useShortcuts(handlers: { onEnter?: () => void; onNumber?: (index: number) => void }): void {
  const ref = useRef(handlers);
  ref.current = handlers;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (isTyping(e.target)) return;
      if (document.querySelector("[role=dialog]")) return;
      const target = e.target instanceof HTMLElement ? e.target : null;
      const onControl = !!target?.closest("button, a, summary, [role=button], [role=link]");
      if (e.key === "Enter" && ref.current.onEnter && !onControl) {
        e.preventDefault();
        ref.current.onEnter();
        return;
      }
      const n = ["1", "2", "3", "4"].indexOf(e.key);
      if (n >= 0 && ref.current.onNumber) {
        e.preventDefault();
        ref.current.onNumber(n);
      }
    };
    // capture: React Aria handles Enter on a focused radio itself (and marks it handled) before it bubbles here
    document.addEventListener("keydown", onKey, true);
    return () => document.removeEventListener("keydown", onKey, true);
  }, []);
}

/** After a number key: focus the picked option, so Enter checks and arrow keys go on from there. */
export function focusOption(value: string): void {
  requestAnimationFrame(() =>
    document.querySelector<HTMLInputElement>(`input[type=radio][value="${CSS.escape(value)}"]`)?.focus(),
  );
}

/**
 * Focuses the first button inside once mounted: the next action after a check ("Weiter"), as legacy did, so Enter
 * goes on. Buttons inside need `className="flex-1"` (the wrapper has no box of its own).
 */
export function AutoFocus({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const id = requestAnimationFrame(() => ref.current?.querySelector("button")?.focus({ preventScroll: true }));
    return () => cancelAnimationFrame(id);
  }, []);
  return (
    <span ref={ref} className="contents">
      {children}
    </span>
  );
}

// ---------- feedback ----------

export interface FeedbackProps {
  verdict: Verdict;
  title?: ReactNode;
  yourAnswer?: ReactNode;
  solution?: readonly Segment[];
  /** Why the answer is what it is (the exercise explanation). */
  explanation?: ReactNode;
  /** The grader's messages; shown when the answer was not right. */
  errors?: readonly GradeError[];
  children?: ReactNode;
}

/**
 * The result of a check in the FeedbackPanel shell of @dt/ui. WS-03 builds the full feedback UI (error spans,
 * "Meine Antwort stimmt auch" with AI) in features/feedback; it can replace this mapping with the same props.
 */
export function Feedback({ verdict, title, yourAnswer, solution, explanation, errors, children }: FeedbackProps) {
  const messages =
    verdict === "correct" || verdict === "acceptable" ? [] : [...new Set((errors ?? []).map((e) => e.message))];
  return (
    <FeedbackPanel
      verdict={verdict}
      {...(title !== undefined ? { title } : {})}
      {...(yourAnswer !== undefined ? { yourAnswer } : {})}
      {...(solution?.length ? { solution: <Segments parts={solution} /> } : {})}
      {...(explanation
        ? {
            explanation:
              typeof explanation === "string" ? <p className="whitespace-pre-line">{explanation}</p> : explanation,
          }
        : {})}
    >
      {messages.length > 0 && (
        <ul aria-label={t.errorsLabel} className="flex flex-col gap-1 text-sm">
          {messages.map((m) => (
            <li key={m}>{m}</li>
          ))}
        </ul>
      )}
      {children}
    </FeedbackPanel>
  );
}

/** A neutral panel (Laut-Modus, "Vergleiche mit der Musterlösung"): no verdict yet, the learner decides. */
export function NeutralPanel({ title, children }: { title?: ReactNode; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2.5 rounded-md bg-surface-2 p-4 motion-safe:animate-rise-in">
      {title && <p className="font-bold">{title}</p>}
      {children}
    </div>
  );
}
