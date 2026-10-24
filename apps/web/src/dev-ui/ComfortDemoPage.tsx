// /dev/comfort: the comfort settings (task 1.6) above a sample of actions and learning components, so every option
// can be tried and checked (e2e: axe and 360 px per option) without loading the whole gallery.

import { PageHeader } from "@dt/ui";
import { useEffect } from "react";
import { ComfortSettings } from "../app/ComfortSettings.js";
import { ActionsDemo } from "./demos/Actions.js";
import { LearningDemo } from "./demos/Learning.js";

export function ComfortDemoPage() {
  useEffect(() => {
    const meta = document.createElement("meta");
    meta.name = "robots";
    meta.content = "noindex";
    document.head.append(meta);
    return () => meta.remove();
  }, []);
  return (
    <div className="mx-auto flex max-w-page flex-col gap-10 px-gutter py-6 md:py-10">
      <PageHeader title="Darstellung ausprobieren" lead="Jede Änderung gilt sofort für die ganze App." />
      <ComfortSettings className="rounded-lg bg-surface shadow-card p-4 md:p-5" />
      <ActionsDemo />
      <LearningDemo />
    </div>
  );
}
