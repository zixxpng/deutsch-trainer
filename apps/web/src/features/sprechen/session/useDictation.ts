// Speaking instead of typing, with the browser's on-device speech recognition only. Recognition that sends audio to a
// server is never used (data stays on the device). The button shows where the browser offers on-device recognition;
// the first press asks whether German is there (asking early, on mount, crashes some headless Chromium builds), installs
// the language pack where it can (a download of the browser's model; no learner audio leaves the device), and hides
// the button for good when German cannot run on the device.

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

export type DictationState = "unsupported" | "idle" | "checking" | "installing" | "listening";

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
  const checked = useRef(false);
  const rec = useRef<Recognition | null>(null);
  const callbacks = useRef({ onText, onError });
  callbacks.current = { onText, onError };

  useEffect(() => {
    if (recognitionCtor()?.available) setState("idle");
    return () => rec.current?.abort();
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
      if (!Ctor?.available || rec.current) return;
      if (checked.current) {
        listen(Ctor, before);
        return;
      }
      const opts = { langs: [LANG], processLocally: true };
      setState("checking");
      Ctor.available(opts)
        .then(async (a) => {
          if (a === "unavailable" || ((a === "downloadable" || a === "downloading") && !Ctor.install)) {
            setState("unsupported");
            callbacks.current.onError();
            return;
          }
          if (a !== "available") {
            setState("installing");
            if (!(await Ctor.install?.(opts))) throw new Error("install failed");
          }
          checked.current = true;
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
