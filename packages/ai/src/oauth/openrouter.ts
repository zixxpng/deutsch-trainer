import { z } from "zod";
import { AIError } from "../errors.js";
import type { AIHttp } from "../http.js";
import { AI_MESSAGES } from "../messages.js";
import { keyRefFor } from "../presets.js";

/**
 * "Mit OpenRouter verbinden": OAuth PKCE as documented by OpenRouter
 * (https://openrouter.ai/docs/guides/overview/auth/oauth). The learner signs in on openrouter.ai and comes back with
 * `?code=…`; the app exchanges it, with the verifier only this browser tab knows, for a key that belongs to the
 * learner. No server and no client secret are involved.
 */
export const OPENROUTER_AUTH_URL = "https://openrouter.ai/auth";
export const OPENROUTER_KEYS_URL = "https://openrouter.ai/api/v1/auth/keys";
/** Session storage entry with the pending verifier (one tab, gone when the tab closes). */
export const PKCE_STORAGE_KEY = "dt.openrouter.pkce";
/** A connect attempt older than this is discarded. */
export const PKCE_MAX_AGE_MS = 15 * 60_000;

export interface SessionStorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface CryptoLike {
  getRandomValues<T extends ArrayBufferView | null>(array: T): T;
  subtle: { digest(algorithm: "SHA-256", data: BufferSource): Promise<ArrayBuffer> };
}

const defaultCrypto = (): CryptoLike => globalThis.crypto as CryptoLike;

export function base64Url(bytes: Uint8Array): string {
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/** 32 random bytes as base64url: a 43-character verifier (RFC 7636 allows 43–128). */
export function createCodeVerifier(crypto: CryptoLike = defaultCrypto()): string {
  return base64Url(crypto.getRandomValues(new Uint8Array(32)));
}

/** S256 challenge: base64url(SHA-256(verifier)). */
export async function codeChallengeS256(verifier: string, crypto: CryptoLike = defaultCrypto()): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier));
  return base64Url(new Uint8Array(digest));
}

const PendingSchema = z.object({ verifier: z.string().min(43), callbackUrl: z.string(), createdAt: z.number() });

/**
 * Starts the connect flow: stores the verifier in session storage and returns the URL to open
 * (same tab, so the redirect comes back to this app).
 */
export async function beginOpenRouterConnect(opts: {
  callbackUrl: string;
  storage: SessionStorageLike;
  crypto?: CryptoLike;
  now?: () => number;
}): Promise<string> {
  const crypto = opts.crypto ?? defaultCrypto();
  const verifier = createCodeVerifier(crypto);
  const pending = { verifier, callbackUrl: opts.callbackUrl, createdAt: (opts.now ?? Date.now)() };
  opts.storage.setItem(PKCE_STORAGE_KEY, JSON.stringify(pending));
  const url = new URL(OPENROUTER_AUTH_URL);
  url.searchParams.set("callback_url", opts.callbackUrl);
  url.searchParams.set("code_challenge", await codeChallengeS256(verifier, crypto));
  url.searchParams.set("code_challenge_method", "S256");
  return url.toString();
}

/** The `code` OpenRouter appended to the callback URL (also inside a hash route like "#/profil?code=…"). */
export function readAuthCode(href: string): string | null {
  let url: URL;
  try {
    url = new URL(href);
  } catch {
    return null;
  }
  const direct = url.searchParams.get("code");
  if (direct) return direct;
  const q = url.hash.indexOf("?");
  return q === -1 ? null : new URLSearchParams(url.hash.slice(q + 1)).get("code");
}

/** The callback URL without the one-time code, for history.replaceState after the exchange. */
export function stripAuthCode(href: string): string {
  const url = new URL(href);
  url.searchParams.delete("code");
  const q = url.hash.indexOf("?");
  if (q !== -1) {
    const params = new URLSearchParams(url.hash.slice(q + 1));
    params.delete("code");
    const rest = params.toString();
    url.hash = url.hash.slice(0, q) + (rest ? `?${rest}` : "");
  }
  return url.toString();
}

const KeyResponseSchema = z.object({ key: z.string().min(1) }).passthrough();

export const CONNECT_EXPIRED_MESSAGE =
  "Die Verbindung mit OpenRouter ist abgelaufen. Tippe noch einmal auf „Mit OpenRouter verbinden“.";
export const CONNECT_REFUSED_MESSAGE =
  "OpenRouter hat die Verbindung nicht bestätigt. Melde dich dort an und versuch es noch einmal.";

export type ConnectResult = { status: "no_code" } | { status: "connected"; keyRef: string };

/**
 * Finishes the flow on return: exchanges code + verifier for the learner's key and hands it to the secure store.
 * The verifier is removed in every case (it is single-use). "no_code" means this page load is not a callback.
 */
export async function completeOpenRouterConnect(opts: {
  href: string;
  storage: SessionStorageLike;
  http: AIHttp;
  saveKey: (keyRef: string, key: string) => Promise<void>;
  keyRef?: string;
  now?: () => number;
}): Promise<ConnectResult> {
  const code = readAuthCode(opts.href);
  if (!code) return { status: "no_code" };
  const raw = opts.storage.getItem(PKCE_STORAGE_KEY);
  opts.storage.removeItem(PKCE_STORAGE_KEY);
  let pending: z.infer<typeof PendingSchema> | null = null;
  try {
    const parsed = PendingSchema.safeParse(JSON.parse(raw ?? "null"));
    if (parsed.success) pending = parsed.data;
  } catch {
    pending = null;
  }
  const now = (opts.now ?? Date.now)();
  if (!pending || now - pending.createdAt > PKCE_MAX_AGE_MS) throw new AIError("auth", CONNECT_EXPIRED_MESSAGE);

  let res: Awaited<ReturnType<AIHttp>>;
  try {
    res = await opts.http(OPENROUTER_KEYS_URL, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ code, code_verifier: pending.verifier, code_challenge_method: "S256" }),
      timeoutMs: 30_000,
    });
  } catch {
    throw new AIError("network", AI_MESSAGES.network);
  }
  if (res.status === 400 || res.status === 403)
    throw new AIError("auth", CONNECT_REFUSED_MESSAGE, { status: res.status });
  if (res.status === 429) throw new AIError("rate_limited", AI_MESSAGES.rate_limited, { status: 429 });
  if (res.status < 200 || res.status >= 300)
    throw new AIError("unavailable", AI_MESSAGES.unavailable, { status: res.status });

  const parsed = KeyResponseSchema.safeParse(await res.json<unknown>().catch(() => null));
  if (!parsed.success) throw new AIError("bad_output", CONNECT_REFUSED_MESSAGE);
  const keyRef = opts.keyRef ?? keyRefFor("openrouter");
  await opts.saveKey(keyRef, parsed.data.key);
  return { status: "connected", keyRef };
}
