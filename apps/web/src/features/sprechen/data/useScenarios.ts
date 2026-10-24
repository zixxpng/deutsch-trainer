import type { Level, Scenario, SearchHit } from "@dt/core";
import { useCallback, useEffect, useMemo, useState } from "react";
import { contentSource } from "../../ueben/data/content.js";
import { FREE_PREFIX, dailyQuestionFor, freeTalkScenario } from "./extras.js";

export interface ScenarioGroupMeta {
  id: string;
  title: string;
  description: string;
}

export interface DailyQuestionMeta {
  id: string;
  question: string;
  level: Level;
  grammarHint?: string | undefined;
}

export interface ScenariosData {
  scenarios: Scenario[];
  scenarioMap: Map<string, Scenario>;
  groups: ScenarioGroupMeta[];
  dailyQuestions: DailyQuestionMeta[];
}

export type ScenariosStatus =
  | { status: "loading" }
  | { status: "error"; retry: () => void }
  | { status: "ready"; data: ScenariosData };

const LEVELS: readonly Level[] = ["A1", "A2", "B1", "B2", "C1"];

let cachedData: ScenariosData | null = null;

export async function loadAllScenarios(): Promise<Scenario[]> {
  if (cachedData) return cachedData.scenarios;
  const source = contentSource();
  const chunks = await Promise.all(LEVELS.map((lvl) => source.load(`scenarios/${lvl}`).catch(() => null)));
  const scenarios: Scenario[] = [];
  for (const chunk of chunks) {
    if (
      chunk &&
      typeof chunk === "object" &&
      "scenarios" in chunk &&
      Array.isArray((chunk as { scenarios: unknown[] }).scenarios)
    ) {
      scenarios.push(...(chunk as { scenarios: Scenario[] }).scenarios);
    }
  }
  return scenarios;
}

export async function searchScenarios(query: string, limit = 8): Promise<SearchHit[]> {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const scenarios = await loadAllScenarios();
  const hits = scenarios.filter(
    (s) =>
      s.title.toLowerCase().includes(q) ||
      s.situation.toLowerCase().includes(q) ||
      s.persona?.name?.toLowerCase().includes(q) ||
      s.persona?.role?.toLowerCase().includes(q),
  );
  return hits.slice(0, limit).map((s) => ({
    title: s.title,
    subtitle: `${s.level} · ${s.persona?.name ? `${s.persona.name} (${s.persona.role})` : s.group}`,
    href: `/sprechen/${s.id}`,
    kind: "scenario",
  }));
}

export function useScenarios(): ScenariosStatus {
  const [state, setState] = useState<ScenariosStatus>(
    cachedData ? { status: "ready", data: cachedData } : { status: "loading" },
  );
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (attempt < 0) return;
    if (cachedData) {
      setState({ status: "ready", data: cachedData });
      return;
    }

    let live = true;
    const source = contentSource();

    Promise.all([
      source.load("scenarios/meta").catch(() => null),
      ...LEVELS.map((lvl) => source.load(`scenarios/${lvl}`).catch(() => null)),
    ])
      .then(([metaChunk, ...levelChunks]) => {
        if (!live) return;

        const allScenarios: Scenario[] = [];
        for (const chunk of levelChunks) {
          if (
            chunk &&
            typeof chunk === "object" &&
            "scenarios" in chunk &&
            Array.isArray((chunk as { scenarios: unknown[] }).scenarios)
          ) {
            allScenarios.push(...(chunk as { scenarios: Scenario[] }).scenarios);
          }
        }

        const groups: ScenarioGroupMeta[] =
          metaChunk &&
          typeof metaChunk === "object" &&
          "groups" in metaChunk &&
          Array.isArray((metaChunk as { groups: unknown[] }).groups)
            ? (metaChunk as { groups: ScenarioGroupMeta[] }).groups
            : [];

        const dailyQuestions: DailyQuestionMeta[] =
          metaChunk &&
          typeof metaChunk === "object" &&
          "dailyQuestions" in metaChunk &&
          Array.isArray((metaChunk as { dailyQuestions: unknown[] }).dailyQuestions)
            ? (
                metaChunk as { dailyQuestions: Array<{ level: Level; question: string; grammarHint?: string }> }
              ).dailyQuestions.map((q, idx) => ({
                id: `dq-${idx}`,
                question: q.question,
                level: q.level,
                grammarHint: q.grammarHint,
              }))
            : [];

        const scenarioMap = new Map<string, Scenario>(allScenarios.map((s) => [s.id, s]));

        const readyData: ScenariosData = {
          scenarios: allScenarios,
          scenarioMap,
          groups,
          dailyQuestions,
        };

        cachedData = readyData;
        setState({ status: "ready", data: readyData });
      })
      .catch(() => {
        if (live) setState({ status: "error", retry: () => setAttempt((n) => n + 1) });
      });

    return () => {
      live = false;
    };
  }, [attempt]);

  const retry = useCallback(() => {
    setState({ status: "loading" });
    setAttempt((n) => n + 1);
  }, []);

  return state.status === "error" ? { status: "error", retry } : state;
}

/** One scenario by id; "frei-…" ids are free conversations built on the device at `level`. */
export function useScenario(
  scenarioId: string,
  level: Level = "B1",
): {
  status: "loading" | "error" | "ready";
  scenario?: Scenario | undefined;
  retry?: (() => void) | undefined;
} {
  const all = useScenarios();
  const data = all.status === "ready" ? all.data : null;
  const scenario = useMemo(() => {
    if (!data) return undefined;
    if (scenarioId.startsWith(FREE_PREFIX)) {
      return freeTalkScenario(scenarioId.slice(FREE_PREFIX.length), level, dailyQuestionFor(data.dailyQuestions));
    }
    return data.scenarioMap.get(scenarioId);
  }, [data, scenarioId, level]);
  if (all.status === "loading") return { status: "loading" };
  if (all.status === "error") return { status: "error", retry: all.retry };
  return { status: "ready", ...(scenario ? { scenario } : {}) };
}
