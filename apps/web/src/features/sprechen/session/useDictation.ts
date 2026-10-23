// Speaking instead of typing, with the browser's on-device speech recognition only. Recognition that sends audio to a
// server is never used (data stays on the device): without on-device German the mic button is not shown and the
// learner types as before. Where the German language pack can be installed, the first press installs it (a download
// of the browser's model; no learner audio leaves the device).

import { useCallback, useEffect, useRef, useState } from "react";

const LANG = "de-DE";

interface RecognitionResultList {
  length: number;
  [index: number]: { isFinal: boolean; 0: { transcript: string } };
}

interface Recognition {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  processLocally?: boolean;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((e: { results: RecognitionResultList }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
}

type Availability = "available" | "downloadable" | "downloading" | "unavailable";

interface RecognitionCtor {
  new (): Recognition;
  available?: (opts: { langs: string[]; processLocally: boolean }) => Promise<Availability>;
  install?: (opts: { langs: string[]; processLocally: boolean }) => Promise<boolean>;
}

function recognitionCtor(): RecognitionCtor | undefined {
  if (typeof window === "undefined") return undefined;
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
}

/** Joins the text before dictation and the recognised words with one space. */
export function joinDictation(before: string, spoken: string): string {
  const words = spoken.trim();
  if (!words) return before;
  if (!before.trim()) return words.charAt(0).toUpperCase() + words.slice(1);
  return `${before.replace(/\s+$/, "")} ${words}`;
}

export type DictationState = "unsupported" | "idle" | "installing" | "listening";

export interface Dictation {
  state: DictationState;
  start: (before: string) => void;
  stop: () => void;
}

/**
 * On-device dictation into a text field. `onText` gets the field's whole new value while the learner speaks;
 * `onError` is called once when recognition fails.
 */
export function useDictation(onText: (value: string) => void, onError: () => void): Dictation {
  const [state, setState] = useState<DictationState>("unsupported");
  const needsInstall = useRef(false);
  const rec = useRef<Recognition | null>(null);
  const callbacks = useRef({ onText, onError });
  callbacks.current = { onText, onError };

  useEffect(() => {
    const Ctor = recognitionCtor();
    if (!Ctor?.available) return;
    let live = true;
    Ctor.available({ langs: [LANG], processLocally: true })
      .then((a) => {
        if (!live) return;
        if (a === "available") setState("idle");
        else if ((a === "downloadable" || a === "downloading") && Ctor.install) {
          needsInstall.current = true;
          setState("idle");
        }
      })
      .catch(() => undefined);
    return () => {
      live = false;
      rec.current?.abort();
    };
  }, []);

  const listen = useCallback((Ctor: RecognitionCtor, before: string) => {
    const r = new Ctor();
    r.lang = LANG;
    r.interimResults = true;
    r.continuous = false;
    r.processLocally = true;
    r.onresult = (e) => {
      let spoken = "";
      for (let i = 0; i < e.results.length; i++) spoken += e.results[i]?.[0].transcript ?? "";
      callbacks.current.onText(joinDictation(before, spoken));
    };
    r.onerror = (e) => {
      if (e.error !== "aborted" && e.error !== "no-speech") callbacks.current.onError();
    };
    r.onend = () => {
      rec.current = null;
      setState("idle");
    };
    rec.current = r;
    setState("listening");
    r.start();
  }, []);

  const start = useCallback(
    (before: string) => {
      const Ctor = recognitionCtor();
      if (!Ctor || rec.current) return;
      if (!needsInstall.current) {
        listen(Ctor, before);
        return;
      }
      setState("installing");
      (Ctor.install?.({ langs: [LANG], processLocally: true }) ?? Promise.resolve(false))
        .then((ok) => {
          if (!ok) throw new Error("install failed");
          needsInstall.current = false;
          listen(Ctor, before);
        })
        .catch(() => {
          setState("idle");
          callbacks.current.onError();
        });
    },
    [listen],
  );

  const stop = useCallback(() => rec.current?.stop(), []);

  return { state, start, stop };
}
