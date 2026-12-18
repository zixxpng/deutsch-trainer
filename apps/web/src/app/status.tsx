import { ROUND_SIZE, todayWork } from "@dt/engine/light";
// Reuse the practice event log so the navigation and Heute count the same answers.
import { DailyStatus } from "@dt/ui";
import { streakDays } from "../features/heute/activity.js";
import { usePractice } from "../features/ueben/data/usePractice.js";
import { useToday } from "./useToday.js";

function useDailyStatus() {
  const runtime = usePractice();
  const clock = useToday();
  if (runtime.status !== "ready") return null;
  const events = runtime.practice.events();
  return {
    goal: { done: todayWork(events, clock).answers, target: ROUND_SIZE },
    streakDays: streakDays(events, clock),
  };
}

export default function ActivityStatus(props: { variant?: "row"; className?: string }) {
  const status = useDailyStatus();
  return status ? <DailyStatus {...status} {...props} /> : null;
}
