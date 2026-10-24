// /dev/ui: every @dt/ui component in its states, light and dark (WS-01, task 1.2). Development only: not linked,
// noindex. The comfort settings at the top are the real ones (task 1.6): they persist on this device.

import { COLOR_TOKENS } from "@dt/ui";
import { useEffect, useState } from "react";
import { ComfortSettings } from "../app/ComfortSettings.js";
import { ActionsDemo } from "./demos/Actions.js";
import { DataDemo } from "./demos/Data.js";
import { InputsDemo } from "./demos/Inputs.js";
import { LayoutDemo } from "./demos/Layout.js";
import { LearningDemo } from "./demos/Learning.js";
import { TemplatesDemo } from "./demos/Templates.js";
import { DemoGroup } from "./demos/parts.js";

function useNoIndex() {
  useEffect(() => {
    const meta = document.createElement("meta");
    meta.name = "robots";
    meta.content = "noindex";
    document.head.append(meta);
    const title = document.title;
    document.title = "Komponenten – Deutsch-Trainer";
    return () => {
      meta.remove();
      document.title = title;
    };
  }, []);
}

/** Current values of the colour tokens, re-read when the system scheme or <html data-theme> changes. */
function useTokenValues(): Record<string, string> {
  const [values, setValues] = useState<Record<string, string>>({});
  useEffect(() => {
    const read = () => {
      const style = getComputedStyle(document.documentElement);
      setValues(Object.fromEntries(COLOR_TOKENS.map((t) => [t, style.getPropertyValue(`--color-${t}`).trim()])));
    };
    read();
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    media.addEventListener("change", read);
    const observer = new MutationObserver(read);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme", "data-contrast"],
    });
    return () => {
      media.removeEventListener("change", read);
      observer.disconnect();
    };
  }, []);
  return values;
}

function Swatches() {
  const values = useTokenValues();
  return (
    <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
      {COLOR_TOKENS.map((token) => (
        <li key={token} className="flex flex-col gap-1.5 rounded-md bg-surface p-2">
          <span
            aria-hidden="true"
            className="block h-10 rounded-sm shadow-xs"
            style={{ background: `var(--color-${token})` }}
          />
          <span className="font-semibold text-sm">{token}</span>
          <span className="text-ink-2 text-xs">{values[token] ?? ""}</span>
        </li>
      ))}
    </ul>
  );
}

// Class names are written out so Tailwind generates every text style.
const TEXT_SAMPLES = [
  { cls: "type-display", label: "type-display", sample: "12 Tage" },
  { cls: "type-title", label: "type-title", sample: "Kapitel 3: Arbeitswelt" },
  { cls: "type-heading", label: "type-heading", sample: "Wortschatz" },
  { cls: "type-subheading", label: "type-subheading", sample: "Modul 2 · Bewerbung" },
  { cls: "type-body", label: "type-body", sample: "Heute wiederholst du 14 Karten und liest einen kurzen Text." },
  { cls: "type-small", label: "type-small", sample: "Zuletzt geübt vor 2 Tagen" },
  { cls: "type-label", label: "type-label", sample: "Deine Antwort" },
  { cls: "type-sentence", label: "type-sentence", sample: "Wenn ich mehr Zeit hätte, würde ich öfter lesen." },
  {
    cls: "type-reading",
    label: "type-reading",
    sample:
      "Am Samstag öffnet die Stadtbibliothek länger. Wer möchte, kann dort bis 20 Uhr lernen oder Zeitungen lesen.",
  },
];

export function GalleryPage() {
  useNoIndex();

  return (
    <div className="mx-auto flex max-w-wide flex-col gap-10 px-gutter py-6 md:py-10">
      <header className="flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <h1 className="type-title">Komponenten</h1>
          <p className="max-w-reader text-ink-2">
            Alle Bausteine aus @dt/ui mit ihren Zuständen. Nur für die Entwicklung; diese Seite ist nicht verlinkt.
          </p>
        </div>
        <ComfortSettings className="rounded-lg bg-surface shadow-card p-4 md:p-5" />
      </header>

      <DemoGroup title="Farben" description="Die Tokens im aktuellen Farbschema.">
        <Swatches />
      </DemoGroup>

      <DemoGroup
        title="Schrift"
        description="Atkinson Hyperlegible Next für die Oberfläche, Literata für deutsche Texte."
      >
        <ul className="flex flex-col gap-4 rounded-lg bg-surface shadow-card p-4 md:p-5">
          {TEXT_SAMPLES.map((t) => (
            <li key={t.cls} className="flex flex-col gap-1">
              <span className="text-ink-2 text-xs">{t.label}</span>
              <span className={t.cls}>{t.sample}</span>
            </li>
          ))}
        </ul>
      </DemoGroup>

      <ActionsDemo />
      <LayoutDemo />
      <DataDemo />
      <InputsDemo />
      <LearningDemo />
      <TemplatesDemo />
    </div>
  );
}
