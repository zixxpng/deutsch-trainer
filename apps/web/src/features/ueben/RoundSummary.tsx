// Round summary (legacy `renderRoundSummary`): score ring, heading and message, the topic's mastery with its change,
// what comes back, and "Regel noch einmal lesen" below 70 %.

import { ROUND_MESSAGE_TEXT, type RoundSummary, solutionSegments } from "@dt/engine/light";
import { Button, Link, ProgressBar, ProgressRing } from "@dt/ui";
import type { Practice } from "./data/practice.js";
import { AutoFocus, Segments, SessionFooter } from "./player/common.js";
import { t } from "./strings.js";

export function RoundSummaryView({
  summary: s,
  practice,
  onFinish,
  onNext,
}: {
  summary: RoundSummary;
  practice: Practice;
  onFinish: () => void;
  onNext: () => void;
}) {
  const topic = s.topicId ? practice.topic(s.topicId) : undefined;
  const after = s.masteryAfter === null ? null : Math.round(100 * s.masteryAfter);
  const delta = s.masteryDelta;

  return (
    <>
      <section aria-labelledby="round-summary" className="flex flex-col gap-5 rounded-lg bg-surface p-4 md:p-6">
        <p className="text-ink-2 text-sm">{t.roundDone}</p>
        <div className="flex items-center gap-4">
          <ProgressRing aria-label={t.roundScore(s.correct, s.answered)} value={s.percent} size="lg">
            <span className="font-bold">
              {s.correct}/{s.answered}
            </span>
          </ProgressRing>
          <div className="flex min-w-0 flex-col gap-1">
            <h2 id="round-summary" className="type-heading">
              {s.heading}
            </h2>
            <p className="text-ink-2">{ROUND_MESSAGE_TEXT[s.message]}</p>
          </div>
        </div>
        {topic && after !== null && (
          <ProgressBar
            label={t.masteryOf(topic.title)}
            value={after}
            valueLabel={`${after} %${delta ? ` (${delta > 0 ? "+" : ""}${delta})` : ""}`}
            aria-valuetext={`${after} %${delta ? `, ${delta > 0 ? t.deltaUp(delta) : t.deltaDown(-delta)}` : ""}`}
          />
        )}
        {s.missed.length > 0 && (
          <div className="flex flex-col gap-2">
            <h3 className="type-subheading">{t.comesBackTitle}</h3>
            <ul className="flex flex-col gap-2">
              {s.missed.map((ex) => (
                <li key={ex.key} className="rounded-md bg-surface-2 px-3 py-2 font-serif">
                  <Segments parts={solutionSegments(ex)} />
                </li>
              ))}
            </ul>
          </div>
        )}
        {s.suggestRule && topic?.refId && (
          <p>
            <Link href={`/grammatik/${topic.refId}`}>{t.readRule}</Link>
          </p>
        )}
      </section>
      <SessionFooter>
        <Button size="lg" variant="secondary" onPress={onFinish}>
          {t.finish}
        </Button>
        <AutoFocus>
          <Button className="flex-1" size="lg" onPress={onNext}>
            {t.nextRound}
          </Button>
        </AutoFocus>
      </SessionFooter>
    </>
  );
}
