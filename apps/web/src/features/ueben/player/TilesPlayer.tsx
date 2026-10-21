// Tiles presentation (legacy `renderItem` with t:"tl"): build the sentence from word tiles, decoys included.

import type { GradeResult } from "@dt/core";
import { finalVerdict, gradeTaskFor, solutionSegments } from "@dt/engine/light";
import { Button, ExerciseFrame, Tile, TileGroup } from "@dt/ui";
import { useMemo, useRef, useState } from "react";
import { t } from "../strings.js";
import { AutoFocus, Feedback, SessionFooter, useShortcuts } from "./common.js";
import type { PlayerProps } from "./types.js";

export function TilesPlayer({ exercise: ex, meta, rng, grade, onDone }: PlayerProps) {
  const pool = useMemo(
    () =>
      ex.kind === "tiles" ? rng.shuffle([...ex.tiles, ...(ex.decoys ?? [])].map((text, id) => ({ id, text }))) : [],
    [ex, rng],
  );
  const [chosen, setChosen] = useState<number[]>([]);
  const [result, setResult] = useState<GradeResult | null>(null);
  const [busy, setBusy] = useState(false);
  const startedAt = useRef(Date.now()).current;
  const poolRef = useRef<HTMLDivElement>(null);

  const mine = chosen.map((i) => pool[i]?.text ?? "").join(" ");
  const place = (i: number) => {
    if (result) return;
    setChosen((c) => [...c, i]);
    // the placed tile becomes inactive; keep keyboard focus in the pool
    requestAnimationFrame(() => poolRef.current?.querySelector<HTMLElement>("button:not([disabled])")?.focus());
  };
  const remove = (k: number) => !result && setChosen((c) => c.filter((_, j) => j !== k));
  const check = async () => {
    if (result || busy || !chosen.length) return;
    const task = gradeTaskFor(ex, "tiles");
    if (!task) return;
    setBusy(true);
    setResult(finalVerdict("tiles", await grade(task, mine, { mode: "tiles", startedAt })));
    setBusy(false);
  };
  const next = () =>
    result &&
    onDone({
      verdict: result.verdict,
      score: result.score,
      errors: result.errors.map((e) => e.tag),
      durationMs: Date.now() - startedAt,
    });
  useShortcuts({ onEnter: () => (result ? next() : void check()) });
  if (ex.kind !== "tiles") return null;
  const right = result?.verdict === "correct" || result?.verdict === "acceptable";

  return (
    <>
      <ExerciseFrame
        meta={meta}
        prompt={ex.prompt}
        feedback={
          result && (
            <Feedback
              verdict={result.verdict}
              {...(right ? {} : { yourAnswer: mine })}
              solution={solutionSegments(ex)}
              explanation={ex.explanation}
              errors={result.errors}
            />
          )
        }
      >
        <div className="flex flex-wrap items-center gap-x-2 gap-y-2 type-sentence">
          {ex.pre && <span>{ex.pre}</span>}
          <TileGroup label={t.tilesAnswer} tone="answer" className="min-w-[min(100%,12rem)] flex-1">
            {chosen.length === 0 && <span className="text-ink-3 text-sm font-sans">{t.tilesEmpty}</span>}
            {chosen.map((i, k) => (
              <Tile
                // biome-ignore lint/suspicious/noArrayIndexKey: a tile may be placed once; position is its identity
                key={`${i}-${k}`}
                state={result ? (right ? "correct" : "wrong") : "placed"}
                isDisabled={!!result}
                onPress={() => remove(k)}
              >
                {pool[i]?.text}
              </Tile>
            ))}
          </TileGroup>
          {ex.post && <span>{ex.post}</span>}
        </div>
        <div ref={poolRef}>
          <TileGroup label={t.tilesPool}>
            {pool.map((p, i) => (
              <Tile
                key={p.id}
                state={chosen.includes(i) ? "used" : "idle"}
                isDisabled={!!result}
                onPress={() => place(i)}
              >
                {p.text}
              </Tile>
            ))}
          </TileGroup>
        </div>
        {(ex.decoys?.length ?? 0) > 0 && <p className="text-ink-2 text-sm">{t.tilesDecoys}</p>}
      </ExerciseFrame>
      <SessionFooter>
        {result ? (
          <AutoFocus>
            <Button className="flex-1" size="lg" onPress={next}>
              {t.next}
            </Button>
          </AutoFocus>
        ) : (
          <>
            <Button
              size="lg"
              variant="secondary"
              isDisabled={!chosen.length}
              onPress={() => setChosen((c) => c.slice(0, -1))}
            >
              {t.undo}
            </Button>
            <Button size="lg" isDisabled={!chosen.length} onPress={() => void check()}>
              {t.check}
            </Button>
          </>
        )}
      </SessionFooter>
    </>
  );
}
