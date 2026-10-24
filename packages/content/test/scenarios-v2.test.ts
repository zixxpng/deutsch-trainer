import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ScenarioSchema } from "@dt/core";
import { describe, expect, it } from "vitest";
import { ScenarioFileSchema } from "../src/schemas.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "../../..");
const SCENARIOS_DIR = path.join(ROOT, "content/scenarios");

describe("Scenario v2 validation & coverage (WS-04)", () => {
  const scenarioFiles: string[] = [];

  function scan(dir: string) {
    for (const f of fs.readdirSync(dir)) {
      const p = path.join(dir, f);
      if (fs.statSync(p).isDirectory()) {
        scan(p);
      } else if (f.endsWith(".json") && f !== "groups.json" && f !== "daily-questions.json") {
        scenarioFiles.push(p);
      }
    }
  }

  scan(SCENARIOS_DIR);

  it("finds all scenario files including beginner and chapter sets", () => {
    expect(scenarioFiles.length).toBeGreaterThanOrEqual(22);
  });

  it("validates every scenario against ScenarioSchema v2", () => {
    let totalCount = 0;
    const levelCounts: Record<string, number> = { A1: 0, A2: 0, B1: 0, B2: 0, C1: 0 };
    const dialogCount: { total: number; validStages: number; validPersona: number } = {
      total: 0,
      validStages: 0,
      validPersona: 0,
    };

    for (const file of scenarioFiles) {
      const rel = path.relative(ROOT, file);
      const content = JSON.parse(fs.readFileSync(file, "utf8"));
      const parsedFile = ScenarioFileSchema.safeParse(content);
      expect(
        parsedFile.success,
        `ScenarioFileSchema failed for ${rel}: ${JSON.stringify(parsedFile.error?.issues)}`,
      ).toBe(true);

      if (!parsedFile.success) continue;

      for (const s of parsedFile.data.scenarios) {
        totalCount++;
        levelCounts[s.level] = (levelCounts[s.level] || 0) + 1;

        // Core schema check
        const coreParsed = ScenarioSchema.safeParse(s);
        expect(coreParsed.success, `ScenarioSchema check failed for ${s.id} in ${rel}`).toBe(true);

        // Acceptance criteria from WS-04:
        expect(s.learnerRole, `Missing learnerRole in ${s.id}`).toBeTypeOf("string");
        expect(s.learnerRole.length).toBeGreaterThan(0);
        expect(s.goals.length, `Expected >= 3 goals in ${s.id}`).toBeGreaterThanOrEqual(3);

        if (s.type === "dialog") {
          dialogCount.total++;

          // Persona check
          expect(s.persona, `Dialog scenario ${s.id} must have a persona`).toBeDefined();
          if (s.persona) {
            expect(s.persona.name.length).toBeGreaterThan(0);
            expect(s.persona.role.length).toBeGreaterThan(0);
            expect(["du", "Sie"]).toContain(s.persona.register);
            expect(s.persona.traits.length).toBeGreaterThanOrEqual(1);
            expect(s.persona.speakingStyle.length).toBeGreaterThan(0);
            expect(s.persona.opening.length).toBeGreaterThan(0);
            dialogCount.validPersona++;
          }

          // Stages check: Acceptance criteria: each dialog has >= 2 stages
          expect(s.stages, `Dialog scenario ${s.id} must have stages`).toBeDefined();
          if (s.stages) {
            expect(s.stages.length, `Dialog scenario ${s.id} must have >= 2 stages`).toBeGreaterThanOrEqual(2);
            for (const stage of s.stages) {
              expect(stage.goalIds.length).toBeGreaterThanOrEqual(1);
              // Ensure stage goalIds refer to actual goals
              for (const gid of stage.goalIds) {
                expect(
                  s.goals.some((g) => g.id === gid),
                  `Goal id ${gid} in stage not found in ${s.id}`,
                ).toBe(true);
              }
            }
            dialogCount.validStages++;
          }
        }
      }
    }

    expect(totalCount).toBeGreaterThanOrEqual(150);
    expect(levelCounts.A1).toBeGreaterThanOrEqual(10);
    expect(levelCounts.A2).toBeGreaterThanOrEqual(10);
    expect(levelCounts.B1).toBeGreaterThanOrEqual(10);
    expect(levelCounts.B2).toBeGreaterThanOrEqual(40);
    expect(levelCounts.C1).toBeGreaterThanOrEqual(40);
    expect(dialogCount.validPersona).toBe(dialogCount.total);
    expect(dialogCount.validStages).toBe(dialogCount.total);
  });
});
