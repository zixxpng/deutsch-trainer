import type { BuildTarget, NativeBridge } from "@dt/core";

export function createWebNativeBridge(target: BuildTarget = "web"): NativeBridge {
  const store = new Map<string, string>();

  return {
    target,
    async fetch(url, init) {
      let signal: AbortSignal | undefined;
      let timeoutId: ReturnType<typeof setTimeout> | undefined;

      if (init?.timeoutMs) {
        const controller = new AbortController();
        signal = controller.signal;
        timeoutId = setTimeout(() => controller.abort(), init.timeoutMs);
      }

      try {
        const fetchInit: RequestInit = {
          method: init?.method ?? "GET",
        };
        if (init?.headers) fetchInit.headers = init.headers;
        if (init?.body) fetchInit.body = init.body;
        if (signal) fetchInit.signal = signal;

        const res = await fetch(url, fetchInit);

        return {
          status: res.status,
          async text() {
            return res.text();
          },
          async json<T>() {
            return res.json() as Promise<T>;
          },
        };
      } finally {
        if (timeoutId) clearTimeout(timeoutId);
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
    secureStore: {
      async get(key: string) {
        return store.get(key) ?? null;
      },
      async set(key: string, value: string) {
        store.set(key, value);
      },
      async remove(key: string) {
        store.delete(key);
      },
    },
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
