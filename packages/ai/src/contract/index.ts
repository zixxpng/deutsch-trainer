// Contract test suite for AIClient implementations. Import from "@dt/ai/contract" in tests only:
// this module imports vitest and must never reach an app bundle.

import { type AIClient, type CoachResult, CoachResultSchema, type StreamEvent } from "@dt/core";
import { describe, expect, it } from "vitest";
import { isAIError } from "../errors.js";

/** What the client under test must answer, in provider-neutral form. */
export interface AIScript {
  /** Text the next stream() call produces. */
  text: string;
  /** Raw model outputs for successive json() attempts (the first answer, then the retry). */
  json: unknown[];
}

const coach: CoachResult = {
  corrections: [],
  naturalAlternative: "Könnten Sie das bitte wiederholen?",
  goalsDone: ["g1"],
  hints: ["Frag nach dem Preis.", "Sag, wann du Zeit hast.", "Bedank dich."],
};
const invalid = { corrections: "keine", hints: 3 };

/**
 * Behaviour every configured AIClient must have. `create` gets a script and returns a client that answers with it:
 * MockAIClient takes the script directly; real providers (WS-09) replay recorded HTTP responses built from it.
 */
export function describeAIClientContract(
  name: string,
  create: (script: AIScript) => AIClient | Promise<AIClient>,
): void {
  describe(`AIClient contract: ${name}`, () => {
    it("is configured and names its provider", async () => {
      const client = await create({ text: "", json: [] });
      expect(client.configured()).toBe(true);
      expect(client.provider()?.roles.length).toBeGreaterThan(0);
    });

    it("streams deltas that add up to the reply, then exactly one final done event", async () => {
      const client = await create({ text: "Guten Tag, was kann ich für Sie tun?", json: [] });
      const events: StreamEvent[] = [];
      for await (const e of client.stream([{ role: "user", content: "Hallo" }])) events.push(e);
      const text = events.map((e) => (e.type === "delta" ? e.text : "")).join("");
      expect(text).toBe("Guten Tag, was kann ich für Sie tun?");
      expect(events.filter((e) => e.type !== "delta")).toEqual([expect.objectContaining({ type: "done" })]);
      expect(events.at(-1)?.type).toBe("done");
    });

    it("json returns the schema's parsed data", async () => {
      const client = await create({ text: "", json: [{ ...coach, extra: "wird entfernt" }] });
      expect(await client.json([{ role: "user", content: "Coach" }], CoachResultSchema)).toEqual(coach);
    });

    it("json retries once after invalid output", async () => {
      const client = await create({ text: "", json: [invalid, coach] });
      expect(await client.json([{ role: "user", content: "Coach" }], CoachResultSchema)).toEqual(coach);
    });

    it("json fails with bad_output when the retry is invalid too", async () => {
      const client = await create({ text: "", json: [invalid, invalid] });
      const call = client.json([{ role: "user", content: "Coach" }], CoachResultSchema);
      await expect(call).rejects.toSatisfy((e: unknown) => isAIError(e, "bad_output"));
    });
  });
}
