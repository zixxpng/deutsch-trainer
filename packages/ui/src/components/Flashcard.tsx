import { RefreshCw } from "lucide-react";
import { type ReactNode, useState } from "react";
import { Button } from "react-aria-components";
import { cx } from "../lib/cx.js";
import { uiStrings } from "../strings.js";

export interface FlashcardProps {
  front: ReactNode;
  back: ReactNode;
  isFlipped?: boolean;
  defaultFlipped?: boolean;
  onFlipChange?: (isFlipped: boolean) => void;
  flipToBackLabel?: string;
  flipToFrontLabel?: string;
  className?: string;
}

const face =
  "flex min-h-48 flex-col items-center justify-center gap-2 rounded-xl p-6 text-center [backface-visibility:hidden] [grid-area:1/1]";

/**
 * A card that flips between question and answer. The button below flips it, and its hit area covers the whole
 * card for touch. The back appears inside a polite live region, so screen readers hear the answer the first time
 * it is shown. With reduced motion the flip is instant.
 */
export function Flashcard({
  front,
  back,
  isFlipped,
  defaultFlipped = false,
  onFlipChange,
  flipToBackLabel = uiStrings.flipToBack,
  flipToFrontLabel = uiStrings.flipToFront,
  className,
}: FlashcardProps) {
  const [inner, setInner] = useState(defaultFlipped);
  const flipped = isFlipped ?? inner;
  // The back mounts on the first flip (that insertion is what screen readers announce) and then stays, hidden
  // while the front shows, so it does not go blank while turning away. Key the card by its id to reset it.
  const [revealed, setRevealed] = useState(flipped);
  if (flipped && !revealed) setRevealed(true);
  const flip = () => {
    setInner(!flipped);
    onFlipChange?.(!flipped);
  };
  return (
    <div className={cx("relative flex flex-col gap-3 [perspective:1200px]", className)}>
      <div
        className={cx(
          "grid transition-transform duration-slow ease-in-out [transform-style:preserve-3d]",
          flipped && "[transform:rotateY(180deg)]",
        )}
      >
        <div className={cx(face, "bg-surface")} aria-hidden={flipped} inert={flipped}>
          {front}
        </div>
        <div
          className={cx(face, "bg-hl-soft [transform:rotateY(180deg)]")}
          aria-live="polite"
          aria-hidden={!flipped}
          inert={!flipped}
        >
          {revealed ? back : null}
        </div>
      </div>
      <Button
        onPress={flip}
        className={cx(
          "inline-flex min-h-touch items-center justify-center gap-2 self-center rounded-full px-5 font-semibold text-ink",
          "transition-colors duration-fast data-hovered:bg-surface-2",
          // Stretch the hit area over the card; the outline still draws around the button itself.
          "after:absolute after:inset-0 after:content-['']",
        )}
      >
        <RefreshCw aria-hidden="true" className="size-5" />
        {flipped ? flipToFrontLabel : flipToBackLabel}
      </Button>
    </div>
  );
}
