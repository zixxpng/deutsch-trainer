// The goals of a role-play with their state: a check in the Sprechen tint when reached, an open circle otherwise (and
// the state in words for screen readers, so colour is never the only signal). Reaching a goal is progress, not a right
// answer, so it takes the section hue rather than green.

import type { Scenario } from "@dt/core";
import { cx } from "@dt/ui";
import { Check, Circle } from "lucide-react";
import { t } from "../strings.js";

export function GoalList({ scenario, goalsDone }: { scenario: Scenario; goalsDone: readonly string[] }) {
  return (
    <ul className="flex flex-col gap-1">
      {scenario.goals.map((g) => {
        const isDone = goalsDone.includes(g.id);
        return (
          <li key={g.id} className="flex items-start gap-3 rounded-md px-1 py-1.5">
            {isDone ? (
              <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-sprechen-soft text-sprechen">
                <Check aria-hidden="true" className="size-3.5" strokeWidth={3} />
              </span>
            ) : (
              <Circle aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-ink-3" />
            )}
            <span className={cx(isDone ? "text-ink" : "text-ink-2")}>
              {g.text}
              <span className="sr-only">, {isDone ? t.reportGoalDone : t.reportGoalOpen}</span>
            </span>
          </li>
        );
      })}
    </ul>
  );
}
