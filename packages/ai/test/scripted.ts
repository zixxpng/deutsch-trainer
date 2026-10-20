import type { AIScript } from "../src/contract/index.js";
import { type FakeReply, fakeHttp } from "./fake-http.js";

/**
 * Turns a provider-neutral contract script into provider wire responses, in the formats of the
 * documentation-based fixtures: streamed text in several chunks, then JSON answers in order.
 */

/** "Guten Tag, was" → ["Guten ", "Tag, ", "was"] */
export const pieces = (text: string) => text.match(/\S+\s*/g) ?? [];

const sse = (events: unknown[]) => `${events.map((e) => `data: ${JSON.stringify(e)}\n\n`).join("")}`;

function nextJson(script: AIScript): string {
  if (script.json.length === 0) throw new Error("scripted: no JSON answer left");
  return JSON.stringify(script.json.shift());
}

export function geminiScripted(script: AIScript) {
  const model = "gemini-3.8-flash";
  const candidate = (text: string, finishReason?: string) => ({
    content: { parts: [{ text }], role: "model" },
    index: 0,
    ...(finishReason ? { finishReason } : {}),
  });
  return fakeHttp((req): FakeReply => {
    if (req.url.includes(":streamGenerateContent")) {
      const events: unknown[] = pieces(script.text).map((p) => ({ candidates: [candidate(p)], modelVersion: model }));
      events.push({
        candidates: [candidate("", "STOP")],
        usageMetadata: { promptTokenCount: 5, candidatesTokenCount: 7, totalTokenCount: 12 },
        modelVersion: model,
      });
      return { body: sse(events) };
    }
    return { body: JSON.stringify({ candidates: [candidate(nextJson(script), "STOP")], modelVersion: model }) };
  });
}

export function openAIScripted(script: AIScript) {
  const model = "fixture-model";
  return fakeHttp((req): FakeReply => {
    if (req.body?.stream === true) {
      const events: unknown[] = pieces(script.text).map((p) => ({
        object: "chat.completion.chunk",
        model,
        choices: [{ index: 0, delta: { content: p }, finish_reason: null }],
      }));
      events.push({
        object: "chat.completion.chunk",
        model,
        choices: [{ index: 0, delta: {}, finish_reason: "stop" }],
        usage: { prompt_tokens: 5, completion_tokens: 7 },
      });
      return { body: `${sse(events)}data: [DONE]\n\n` };
    }
    const content = nextJson(script);
    return {
      body: JSON.stringify({
        object: "chat.completion",
        model,
        choices: [{ index: 0, message: { role: "assistant", content }, finish_reason: "stop" }],
      }),
    };
  });
}

export function ollamaScripted(script: AIScript) {
  const model = "gemma3:12b";
  return fakeHttp((req): FakeReply => {
    if (req.body?.stream === true) {
      const lines = pieces(script.text).map((p) =>
        JSON.stringify({ model, message: { role: "assistant", content: p }, done: false }),
      );
      lines.push(
        JSON.stringify({
          model,
          message: { role: "assistant", content: "" },
          done: true,
          prompt_eval_count: 5,
          eval_count: 7,
        }),
      );
      return { body: `${lines.join("\n")}\n` };
    }
    return {
      body: JSON.stringify({ model, message: { role: "assistant", content: nextJson(script) }, done: true }),
    };
  });
}
