import type { ReactNode } from "react";
import { cx } from "../lib/cx.js";
import { uiStrings } from "../strings.js";

/** The conversation of a role-play: a log region, so screen readers read new messages as they arrive. */
export function ChatLog({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <div role="log" aria-label={label} className={className}>
      <ol className="flex flex-col gap-3">{children}</ol>
    </div>
  );
}

export interface ChatBubbleProps {
  /** `partner` on the left, `learner` on the right in the highlighter tint, `coach` as a centred note. */
  from: "partner" | "learner" | "coach";
  /** Speaker name; shown for the partner, read to screen readers for everyone. */
  name?: string;
  /** Shows a typing indicator instead of the text. */
  isTyping?: boolean;
  typingLabel?: string;
  children?: ReactNode;
  className?: string;
}

const STYLE = {
  partner: "self-start max-w-[86%] rounded-xl rounded-bl-xs bg-surface-2 px-4 py-2.5 font-serif text-lg",
  learner: "self-end max-w-[86%] rounded-xl rounded-br-xs bg-hl-soft px-4 py-2.5 font-serif text-lg",
  coach: "self-center max-w-full px-2 py-0.5 text-center font-semibold text-ink-2 text-sm",
};

/** One message in a ChatLog. */
export function ChatBubble({
  from,
  name,
  isTyping,
  typingLabel = uiStrings.typing,
  children,
  className,
}: ChatBubbleProps) {
  const speaker = name ?? (from === "learner" ? uiStrings.you : from === "coach" ? uiStrings.coach : undefined);
  return (
    <li className={cx("flex flex-col gap-1", STYLE[from], className)}>
      {speaker && (
        <span className={from === "partner" ? "font-bold font-sans text-ink-2 text-xs" : "sr-only"}>
          {speaker}
          <span className="sr-only">:</span>
        </span>
      )}
      {isTyping ? (
        <span className="flex items-center gap-1 py-2">
          <span className="sr-only">{typingLabel}</span>
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              aria-hidden="true"
              className="size-1.5 animate-pulse rounded-full bg-ink-3"
              style={{ animationDelay: `${i * 160}ms` }}
            />
          ))}
        </span>
      ) : (
        <span>{children}</span>
      )}
    </li>
  );
}
