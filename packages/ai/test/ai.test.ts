import type { ChatMessage } from "@dt/core";
import { describe, expect, it } from "vitest";
import { describeAIClientContract } from "../src/contract/index.js";
import { MockAIClient, NoAIClient, isAIError } from "../src/index.js";

describeAIClientContract(
  "MockAIClient",
  (script) => new MockAIClient({ streamResponses: [script.text], jsonResponses: script.json }),
);

describe("AIClient implementations and stubs", () => {
  it("NoAIClient reports unconfigured and errors on calls", async () => {
    const client = new NoAIClient();
    expect(client.configured()).toBe(false);
    expect(client.provider()).toBeNull();

    const messages: ChatMessage[] = [{ role: "user", content: "Hallo" }];
    const events = [];
    for await (const ev of client.stream(messages)) {
      events.push(ev);
    }
    expect(events.length).toBe(1);
    expect(events[0]?.type).toBe("error");

    expect(events[0]).toMatchObject({ code: "not_configured" });
    await expect(client.json(messages, {})).rejects.toSatisfy((e: unknown) => isAIError(e, "not_configured"));
    await expect(client.translate("Haus", "en")).rejects.toSatisfy((e: unknown) => isAIError(e, "not_configured"));
  });

  it("MockAIClient streams fixture text with deltas and done", async () => {
    const client = new MockAIClient({
      streamResponses: ["Guten Tag wie geht es"],
    });
    expect(client.configured()).toBe(true);
    expect(client.provider()?.id).toBe("mock");

    const messages: ChatMessage[] = [{ role: "user", content: "Hallo" }];
    const deltas: string[] = [];
    let hasDone = false;

    for await (const ev of client.stream(messages)) {
      if (ev.type === "delta") {
        deltas.push(ev.text);
      } else if (ev.type === "done") {
        hasDone = true;
      }
    }

    expect(deltas.join("")).toBe("Guten Tag wie geht es");
    expect(hasDone).toBe(true);
    expect(client.recordedStreamCalls.length).toBe(1);
  });

  it("MockAIClient returns queued JSON objects", async () => {
    const client = new MockAIClient({
      jsonResponses: [{ answer: "korrekt", score: 1 }],
    });
    const result = await client.json<{ answer: string; score: number }>([{ role: "user", content: "Check" }], {});
    expect(result.answer).toBe("korrekt");
    expect(result.score).toBe(1);
  });

  it("MockAIClient translates or prefixes fallback", async () => {
    const client = new MockAIClient({
      translations: { "en:Haus": "house" },
    });
    expect(await client.translate("Haus", "en")).toBe("house");
    expect(await client.translate("Baum", "en")).toBe("[en] Baum");
  });
});
