// Read aloud with the device's own German voice (Web Speech API), one sentence at a time so the reader can tint the
// sentence being read and pausing works everywhere. Only voices that run on the device are used: a network voice
// would send the text to the browser's vendor (CLAUDE.md §2), so without a local German voice the button says so.

import { type Tokenized, splitSentences } from "@dt/daily";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

export type SpeechState = "idle" | "playing" | "paused";

export interface Speech {
  supported: boolean;
  /** A local German voice exists (known once the voices have loaded). */
  hasVoice: boolean;
  state: SpeechState;
  current: { start: number; end: number } | null;
  rate: number;
  setRate(rate: number): void;
  play(): void;
  pause(): void;
  stop(): void;
}

/** Character ranges of the sentences of every block (headings are read as their own sentence). */
export function sentenceRanges(doc: Tokenized): { start: number; end: number; text: string }[] {
  const out: { start: number; end: number; text: string }[] = [];
  for (const b of doc.blocks) {
    const text = doc.text.slice(b.start, b.end);
    let at = 0;
    for (const s of splitSentences(text)) {
      const i = text.indexOf(s, at);
      if (i < 0) continue;
      out.push({ start: b.start + i, end: b.start + i + s.length, text: s });
      at = i + s.length;
    }
  }
  return out;
}

function germanVoice(): SpeechSynthesisVoice | undefined {
  const voices = window.speechSynthesis.getVoices().filter((v) => v.localService && /^de\b/i.test(v.lang));
  return (
    voices.find((v) => /^de-DE$/i.test(v.lang) && v.default) ?? voices.find((v) => /^de-DE$/i.test(v.lang)) ?? voices[0]
  );
}

export function useSpeech(doc: Tokenized): Speech {
  const supported = typeof window !== "undefined" && "speechSynthesis" in window;
  const sentences = useMemo(() => sentenceRanges(doc), [doc]);
  const [state, setState] = useState<SpeechState>("idle");
  const [index, setIndex] = useState(-1);
  const [rate, setRate] = useState(1);
  const [hasVoice, setHasVoice] = useState(false);
  const playing = useRef(false);
  const rateRef = useRef(rate);
  rateRef.current = rate;

  useEffect(() => {
    if (!supported) return;
    const check = () => setHasVoice(!!germanVoice());
    check();
    window.speechSynthesis.addEventListener("voiceschanged", check);
    return () => {
      window.speechSynthesis.removeEventListener("voiceschanged", check);
      playing.current = false;
      window.speechSynthesis.cancel();
    };
  }, [supported]);

  const speakFrom = useCallback(
    (i: number) => {
      const s = sentences[i];
      const voice = germanVoice();
      if (!s || !voice || !playing.current) {
        playing.current = false;
        setState("idle");
        setIndex(-1);
        return;
      }
      setIndex(i);
      const u = new SpeechSynthesisUtterance(s.text);
      u.voice = voice;
      u.lang = voice.lang;
      u.rate = rateRef.current;
      u.onend = () => {
        if (playing.current) speakFrom(i + 1);
      };
      u.onerror = () => {
        playing.current = false;
        setState("idle");
        setIndex(-1);
      };
      window.speechSynthesis.speak(u);
    },
    [sentences],
  );

  const play = useCallback(() => {
    if (!supported) return;
    if (state === "paused") {
      window.speechSynthesis.resume();
      setState("playing");
      return;
    }
    window.speechSynthesis.cancel();
    playing.current = true;
    setState("playing");
    speakFrom(Math.max(0, index));
  }, [supported, state, index, speakFrom]);

  const pause = useCallback(() => {
    if (!supported || state !== "playing") return;
    window.speechSynthesis.pause();
    setState("paused");
  }, [supported, state]);

  const stop = useCallback(() => {
    if (!supported) return;
    playing.current = false;
    window.speechSynthesis.cancel();
    setState("idle");
    setIndex(-1);
  }, [supported]);

  const current = index >= 0 ? (sentences[index] ?? null) : null;
  return { supported, hasVoice, state, current, rate, setRate, play, pause, stop };
}
