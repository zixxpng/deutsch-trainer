import type { FeatureManifest } from "@dt/core";
import type React from "react";

export function FeedbackPage() {
  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      <header>
        <h1 className="text-3xl font-bold tracking-tight text-zinc-100">Feedback</h1>
        <p className="text-zinc-400 mt-1">Fehler melden, Verbesserungsvorschläge einreichen.</p>
      </header>
      <div className="p-6 rounded-2xl bg-zinc-900 border border-zinc-800">
        <p className="text-zinc-300">Dein Feedback hilft uns, den Deutsch-Trainer zu verbessern.</p>
      </div>
    </div>
  );
}

export const feedbackFeature: FeatureManifest & {
  component: React.ComponentType;
} = {
  id: "feedback",
  nav: {
    label: "Feedback",
    icon: "MessageSquare",
    order: 11,
    placement: "menu",
  },
  routes: [],
  component: FeedbackPage,
};
