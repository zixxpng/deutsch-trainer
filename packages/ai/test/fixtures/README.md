# Provider response fixtures (documentation-based)

**These fixtures were written by hand from the providers' official API documentation, not recorded from live
APIs.** The container they were written in can't reach the provider APIs. Field names and shapes follow the
documentation as of October 2026; ids, timestamps and token counts are invented. No fixture contains a real key.

Live verification against one local and one free cloud provider is still pending (Gate 1). When it happens,
replace a file with the recorded response (keys and personal data removed) and note "recorded <date>" below.

| Folder | API | Source documentation | Status |
| --- | --- | --- | --- |
| `gemini/` | Gemini API v1beta `generateContent`, `streamGenerateContent?alt=sse`, `models.list`, error format (`google.rpc.Status` with `ErrorInfo`, `QuotaFailure`, `RetryInfo`) | ai.google.dev/api/generate-content, ai.google.dev/gemini-api/docs/structured-output, ai.google.dev/gemini-api/docs/troubleshooting | documentation-based |
| `openai/` | OpenAI-style chat completions (OpenRouter, Groq, Cerebras, Mistral, LM Studio): completion, SSE chunks with `[DONE]`, errors, `GET /models`; OpenRouter's SSE comments, errors inside 200 answers and mid-stream, and `error.metadata.headers` on 429; Groq's `x_groq.usage`; Mistral's `{ "message": … }` error body | openrouter.ai/docs (API reference, errors, streaming), console.groq.com/docs, docs.mistral.ai/api, lmstudio.ai/docs/app/api | documentation-based |
| `ollama/` | Ollama `POST /api/chat` (single JSON and NDJSON stream), `GET /api/tags`, error body `{ "error": … }` | docs.ollama.com/api | documentation-based |
| `openrouter/` | OAuth PKCE key exchange `POST /api/v1/auth/keys` | openrouter.ai/docs/guides/overview/auth/oauth | documentation-based |

Uncertain details to check in the live run:

- Gemini: that REST accepts `generationConfig.responseJsonSchema` (the docs show it in the SDKs; older REST examples
  use `responseSchema`), and which `quotaId` the free tier reports for daily caps.
- OpenRouter: the `X-RateLimit-Reset` value in `error.metadata.headers` (assumed: ms epoch).
- Cerebras: whether browsers may call it (assumed no, so the preset is not web-compatible).
