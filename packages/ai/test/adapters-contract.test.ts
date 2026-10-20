import { describeAIClientContract } from "../src/contract/index.js";
import { type PresetId, configFromPreset } from "../src/presets.js";
import { createAIClient } from "../src/settings.js";
import { TEST_KEY } from "./fake-http.js";
import { geminiScripted, ollamaScripted, openAIScripted } from "./scripted.js";

/**
 * Every chat adapter, created through the settings factory as the app will, passes the AIClient contract against
 * documentation-based wire responses (see fixtures/README.md).
 */
const bridge = {
  fetch: () => Promise.reject(new Error("tests pass http directly")),
  secureStore: { get: async () => TEST_KEY, set: async () => {}, remove: async () => {} },
};

describeAIClientContract("GeminiClient (documentation-based)", (script) =>
  createAIClient(configFromPreset("gemini"), { bridge, http: geminiScripted(script).http }),
);

const openAIPresets: [PresetId, { model?: string; baseUrl?: string }][] = [
  ["openrouter", {}],
  ["groq", {}],
  ["cerebras", {}],
  ["mistral", {}],
  ["lmstudio", { model: "qwen3-14b" }],
  ["custom", { model: "my-model", baseUrl: "https://llm.example.org/v1" }],
];
for (const [preset, over] of openAIPresets) {
  describeAIClientContract(`OpenAICompatibleClient: ${preset} (documentation-based)`, (script) =>
    createAIClient(configFromPreset(preset, over), { bridge, http: openAIScripted(script).http }),
  );
}

describeAIClientContract("OllamaClient (documentation-based)", (script) =>
  createAIClient(configFromPreset("ollama", { model: "gemma3:12b" }), { bridge, http: ollamaScripted(script).http }),
);
