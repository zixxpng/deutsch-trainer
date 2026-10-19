import type { BuildTarget, NativeBridge } from "@dt/core";

/**
 * What `NativeBridge.fetch` needs for streaming AI replies and rate limits, beyond contract v1 (requested in CCR-007):
 * an abort signal, the response headers (retry-after) and the body as a stream. The bridges in this package
 * implement it; AI adapters treat the extra fields as optional, so a plain v1 bridge still works (without
 * incremental streaming).
 */
export interface BridgeFetchInit {
  method?: string | undefined;
  headers?: Record<string, string> | undefined;
  body?: string | undefined;
  timeoutMs?: number | undefined;
  signal?: AbortSignal | undefined;
}

export interface BridgeResponse {
  status: number;
  headers: { get(name: string): string | null };
  /** null when the platform can't stream (then use text()). */
  body: ReadableStream<Uint8Array> | null;
  text(): Promise<string>;
  json<T>(): Promise<T>;
}

export interface WebNativeBridge extends NativeBridge {
  fetch(url: string, init?: BridgeFetchInit): Promise<BridgeResponse>;
}

export interface WebNativeBridgeOptions {
  /** Persistent secure store (the web platform passes IndexedDB); defaults to memory only. */
  secureStore?: NativeBridge["secureStore"] | undefined;
  /** For tests; defaults to the global fetch. */
  fetchImpl?: typeof fetch | undefined;
}

/** Aborts when `outer` aborts, or after `timeoutMs` if the response headers haven't arrived by then. */
function linkedSignal(outer: AbortSignal | undefined, timeoutMs: number | undefined) {
  if (!outer && !timeoutMs) return { signal: undefined, settle() {} };
  const controller = new AbortController();
  const abort = () => controller.abort(outer?.reason);
  if (outer?.aborted) abort();
  else outer?.addEventListener("abort", abort, { once: true });
  const timer = timeoutMs
    ? setTimeout(() => controller.abort(new DOMException("Timeout", "TimeoutError")), timeoutMs)
    : undefined;
  return {
    signal: controller.signal,
    settle() {
      if (timer) clearTimeout(timer);
    },
  };
}

function memorySecureStore(): NativeBridge["secureStore"] {
  const memory = new Map<string, string>();
  return {
    async get(key: string) {
      return memory.get(key) ?? null;
    },
    async set(key: string, value: string) {
      memory.set(key, value);
    },
    async remove(key: string) {
      memory.delete(key);
    },
  };
}

export function createWebNativeBridge(target: BuildTarget = "web", opts: WebNativeBridgeOptions = {}): WebNativeBridge {
  const doFetch = opts.fetchImpl ?? ((...args: Parameters<typeof fetch>) => fetch(...args));

  return {
    target,
    async fetch(url, init) {
      const link = linkedSignal(init?.signal, init?.timeoutMs);
      try {
        const fetchInit: RequestInit = { method: init?.method ?? "GET" };
        if (init?.headers) fetchInit.headers = init.headers;
        if (init?.body !== undefined) fetchInit.body = init.body;
        if (link.signal) fetchInit.signal = link.signal;

        const res = await doFetch(url, fetchInit);
        return {
          status: res.status,
          headers: res.headers,
          body: res.body,
          text: () => res.text(),
          json: <T>() => res.json() as Promise<T>,
        };
      } finally {
        link.settle();
      }
    },
    canFetchCrossOrigin(_url: string) {
      return false; // Plain web build cannot bypass CORS without proxy/backend
    },
    async openExternal(url: string) {
      if (typeof window !== "undefined") {
        window.open(url, "_blank", "noopener,noreferrer");
      }
    },
    async pickFile(accept: string[]) {
      if (typeof document === "undefined") return null;
      return new Promise<File | null>((resolve) => {
        const input = document.createElement("input");
        input.type = "file";
        input.accept = accept.join(",");
        input.onchange = () => {
          const file = input.files?.[0] ?? null;
          resolve(file);
        };
        input.oncancel = () => resolve(null);
        input.click();
      });
    },
    async saveFile(name: string, data: Blob) {
      if (typeof document === "undefined" || typeof URL === "undefined") return false;
      const url = URL.createObjectURL(data);
      const a = document.createElement("a");
      a.href = url;
      a.download = name;
      a.style.display = "none";
      document.body.appendChild(a);
      a.click();
      setTimeout(() => {
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      }, 100);
      return true;
    },
    secureStore: opts.secureStore ?? memorySecureStore(),
  };
}

export interface StubNativeBridge extends NativeBridge {
  savedFiles: Map<string, Blob>;
  secureStoreData: Map<string, string>;
  openedUrls: string[];
}

export function createStubNativeBridge(target: BuildTarget = "web"): StubNativeBridge {
  const secureStoreData = new Map<string, string>();
  const savedFiles = new Map<string, Blob>();
  const openedUrls: string[] = [];

  return {
    target,
    savedFiles,
    secureStoreData,
    openedUrls,
    async fetch(_url, _init) {
      return {
        status: 200,
        async text() {
          return "";
        },
        async json<T>() {
          return {} as T;
        },
      };
    },
    canFetchCrossOrigin(_url: string) {
      return false;
    },
    async openExternal(url: string) {
      openedUrls.push(url);
    },
    async pickFile(_accept: string[]) {
      return null;
    },
    async saveFile(name: string, data: Blob) {
      savedFiles.set(name, data);
      return true;
    },
    secureStore: {
      async get(key: string) {
        return secureStoreData.get(key) ?? null;
      },
      async set(key: string, value: string) {
        secureStoreData.set(key, value);
      },
      async remove(key: string) {
        secureStoreData.delete(key);
      },
    },
  };
}
