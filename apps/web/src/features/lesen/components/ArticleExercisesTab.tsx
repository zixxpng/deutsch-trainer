import type { Article } from "@dt/core";
import { Button, cx, showToast } from "@dt/ui";
import { Bookmark, Check, CheckCircle2, Sparkles, XCircle } from "lucide-react";
import { useState } from "react";

export interface ArticleExercisesTabProps {
  article: Article;
}

export function ArticleExercisesTab({ article }: ArticleExercisesTabProps) {
  // Answers state for exercises
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, string>>({});
  const [gapInputs, setGapInputs] = useState<Record<string, string>>({});
  const [tileState, setTileState] = useState<Record<string, string[]>>({});
  const [submitted, setSubmitted] = useState<Record<string, boolean>>({});
  const [savedVocab, setSavedVocab] = useState<Set<string>>(new Set());

  // Handle choice submission
  const handleSelectChoice = (exerciseId: string, option: string) => {
    setSelectedAnswers((prev) => ({ ...prev, [exerciseId]: option }));
    setSubmitted((prev) => ({ ...prev, [exerciseId]: true }));
  };

  // Handle gap submission
  const handleCheckGap = (exerciseId: string) => {
    setSubmitted((prev) => ({ ...prev, [exerciseId]: true }));
  };

  // Save to flashcards
  const handleSaveToFlashcards = (lemma: string) => {
    setSavedVocab((prev) => new Set([...prev, lemma]));
    showToast({
      title: `„${lemma}“ als Karteikarte vorgemerkt`,
      tone: "ok",
    });
  };

  return (
    <div className="space-y-12">
      {/* Glossary Section */}
      <section className="space-y-4">
        <div className="border-b border-line pb-3 flex items-baseline justify-between">
          <div className="space-y-0.5">
            <h3 className="font-serif text-2xl font-normal text-ink">Glossar zum Text</h3>
            <p className="font-serif text-xs sm:text-sm text-ink-2">
              Schlüsselwörter mit grammatischem Geschlecht und Kontextbedeutung.
            </p>
          </div>
          <span className="text-xs font-mono text-ink-3">{article.glossary.length} Einträge</span>
        </div>

        <div className="divide-y divide-line/50">
          {article.glossary.map((vocab) => {
            const isSaved = savedVocab.has(vocab.lemma);

            let articleColor = "bg-surface-2 text-ink-2";
            if (vocab.article === "der") articleColor = "bg-der text-der-ink";
            else if (vocab.article === "die") articleColor = "bg-die text-die-ink";
            else if (vocab.article === "das") articleColor = "bg-das text-das-ink";

            return (
              <div
                key={vocab.lemma}
                className="flex flex-col sm:flex-row sm:items-center justify-between py-3.5 gap-2 group"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    {vocab.article && (
                      <span className={cx("rounded px-2 py-0.5 text-xs font-semibold tracking-wide", articleColor)}>
                        {vocab.article}
                      </span>
                    )}
                    <span className="font-serif text-base font-medium text-ink">{vocab.lemma}</span>
                  </div>
                  <p className="font-serif text-xs sm:text-sm text-ink-2 leading-relaxed">{vocab.definition}</p>
                </div>

                <button
                  type="button"
                  onClick={() => handleSaveToFlashcards(vocab.lemma)}
                  className={cx(
                    "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-colors cursor-pointer self-start sm:self-auto shrink-0 border",
                    isSaved
                      ? "border-ok/30 bg-ok-soft text-ok font-semibold"
                      : "border-line bg-surface text-ink-2 hover:border-line-strong hover:text-ink",
                  )}
                >
                  {isSaved ? <Check className="size-3" /> : <Bookmark className="size-3" />}
                  <span>{isSaved ? "Gemerkt" : "+ Karteikarte"}</span>
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Exercises Section */}
      <section className="space-y-6">
        <div className="border-b border-line pb-3">
          <h3 className="font-serif text-2xl font-normal text-ink">Verständnis- &amp; Grammatikübungen</h3>
          <p className="font-serif text-xs sm:text-sm text-ink-2">
            Wende das Gelernte direkt im Satzkontext des Artikels an.
          </p>
        </div>

        <div className="space-y-8">
          {article.exercises.map((ex, idx) => {
            const isDone = Boolean(submitted[ex.id]);

            if (ex.kind === "choice") {
              const currentChoice = selectedAnswers[ex.id];
              const isCorrect = currentChoice === ex.answer;

              return (
                <div key={ex.id} className="rounded-xl border border-line/70 bg-surface p-6 space-y-4 shadow-xs">
                  <div className="flex items-center justify-between text-xs text-ink-3">
                    <span className="font-mono uppercase tracking-wider text-[11px]">
                      Übung {idx + 1} von {article.exercises.length}
                    </span>
                    <span className="font-semibold text-brand">Stufe {ex.level}</span>
                  </div>

                  <p className="font-serif text-base sm:text-lg text-ink leading-snug">{ex.prompt}</p>

                  <div className="grid grid-cols-3 gap-2.5 pt-1">
                    {ex.options.map((opt) => {
                      const selected = currentChoice === opt;
                      let btnStyle = "border-line bg-surface-2 text-ink hover:bg-surface-3";
                      if (isDone && opt === ex.answer) {
                        btnStyle = "border-ok bg-ok-soft text-ok font-semibold";
                      } else if (isDone && selected && !isCorrect) {
                        btnStyle = "border-bad bg-bad-soft text-bad";
                      } else if (selected) {
                        btnStyle = "border-brand bg-brand-soft text-brand font-semibold";
                      }

                      return (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => handleSelectChoice(ex.id, opt)}
                          disabled={isDone}
                          className={`rounded-lg border px-4 py-2.5 font-serif text-base font-medium transition-colors cursor-pointer ${btnStyle}`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>

                  {isDone && (
                    <div className="flex items-center gap-2 pt-2 text-xs font-serif">
                      {isCorrect ? (
                        <span className="flex items-center gap-1.5 text-ok font-medium">
                          <CheckCircle2 className="size-4" />
                          Richtig! {ex.explanation}
                        </span>
                      ) : (
                        <span className="flex items-center gap-1.5 text-bad font-medium">
                          <XCircle className="size-4" />
                          {ex.explanation}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              );
            }

            if (ex.kind === "gap") {
              const input = gapInputs[ex.id] || "";
              const correctAnswers = ex.answers[0] || [];
              const isCorrect = correctAnswers.some((a) => a.toLowerCase() === input.trim().toLowerCase());

              return (
                <div key={ex.id} className="rounded-xl border border-line/70 bg-surface p-6 space-y-4 shadow-xs">
                  <div className="flex items-center justify-between text-xs text-ink-3">
                    <span className="font-mono uppercase tracking-wider text-[11px]">
                      Übung {idx + 1} von {article.exercises.length}
                    </span>
                    <span className="font-semibold text-brand">Stufe {ex.level}</span>
                  </div>

                  <p className="font-serif text-base sm:text-lg text-ink leading-snug">{ex.prompt}</p>

                  <div className="rounded-lg bg-surface-2 p-4 font-serif text-ink text-base sm:text-lg leading-relaxed">
                    {ex.sentence}
                  </div>

                  <div className="flex items-center gap-2 pt-1">
                    <input
                      type="text"
                      value={input}
                      onChange={(e) => setGapInputs((prev) => ({ ...prev, [ex.id]: e.target.value }))}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && input.trim()) handleCheckGap(ex.id);
                      }}
                      placeholder="Passendes Wort eingeben..."
                      disabled={isDone}
                      className="flex-1 rounded-lg border border-line bg-surface px-3.5 py-2.5 font-serif text-base text-ink outline-none focus:border-brand"
                    />
                    <Button
                      variant="primary"
                      onPress={() => handleCheckGap(ex.id)}
                      isDisabled={!input.trim() || isDone}
                    >
                      Prüfen
                    </Button>
                  </div>

                  {isDone && (
                    <div className="flex items-center gap-2 pt-1 text-xs font-serif">
                      {isCorrect ? (
                        <span className="flex items-center gap-1.5 text-ok font-medium">
                          <CheckCircle2 className="size-4" />
                          Ausgezeichnet gelöst!
                        </span>
                      ) : (
                        <span className="flex items-center gap-1.5 text-bad font-medium">
                          <XCircle className="size-4" />
                          {ex.explanation}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              );
            }

            if (ex.kind === "tiles") {
              const currentTokens = tileState[ex.id] || [...ex.tiles].sort(() => 0.5 - Math.random());
              const expectedSentence = ex.tiles.join(" ");
              const currentSentence = currentTokens.join(" ");
              const isCorrect = currentSentence === expectedSentence;

              const handleSwap = (fromIdx: number, toIdx: number) => {
                if (isDone) return;
                const next = [...currentTokens];
                const temp = next[fromIdx];
                const target = next[toIdx];
                if (temp !== undefined && target !== undefined) {
                  next[fromIdx] = target;
                  next[toIdx] = temp;
                  setTileState((prev) => ({ ...prev, [ex.id]: next }));
                }
              };

              return (
                <div key={ex.id} className="rounded-xl border border-line/70 bg-surface p-6 space-y-4 shadow-xs">
                  <div className="flex items-center justify-between text-xs text-ink-3">
                    <span className="font-mono uppercase tracking-wider text-[11px]">
                      Übung {idx + 1} von {article.exercises.length}
                    </span>
                    <span className="font-semibold text-brand">Stufe {ex.level}</span>
                  </div>

                  <p className="font-serif text-base sm:text-lg text-ink leading-snug">{ex.prompt}</p>

                  <div className="flex flex-wrap gap-2.5 py-2">
                    {currentTokens.map((tile, tIdx) => (
                      <button
                        // biome-ignore lint/suspicious/noArrayIndexKey: tile position in rearranged sequence is its identity
                        key={`${tile}-${tIdx}`}
                        type="button"
                        onClick={() => {
                          if (tIdx < currentTokens.length - 1) handleSwap(tIdx, tIdx + 1);
                          else if (tIdx > 0) handleSwap(tIdx, tIdx - 1);
                        }}
                        disabled={isDone}
                        className="rounded-lg border border-line bg-surface-2 px-3.5 py-2 font-serif text-base font-normal text-ink transition-colors hover:border-brand cursor-pointer"
                        title="Klicken zum Verschieben"
                      >
                        {tile}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center justify-end pt-1">
                    <Button
                      variant="primary"
                      onPress={() => setSubmitted((prev) => ({ ...prev, [ex.id]: true }))}
                      isDisabled={isDone}
                    >
                      Reihenfolge prüfen
                    </Button>
                  </div>

                  {isDone && (
                    <div className="flex items-center gap-2 pt-1 text-xs font-serif">
                      {isCorrect ? (
                        <span className="flex items-center gap-1.5 text-ok font-medium">
                          <CheckCircle2 className="size-4" />
                          Perfekt zusammengesetzt!
                        </span>
                      ) : (
                        <span className="flex items-center gap-1.5 text-bad font-medium">
                          <XCircle className="size-4" />
                          {ex.explanation}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              );
            }

            return null;
          })}
        </div>
      </section>

      {/* Writing Prompt / Reflection */}
      {article.writingPrompt && (
        <section className="rounded-xl border border-line/70 bg-surface p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Sparkles className="size-4 text-brand" />
            <h3 className="font-serif text-xl font-normal text-ink">Schreibimpuls zum Text</h3>
          </div>

          <p className="font-serif text-sm text-ink-2 leading-relaxed">{article.writingPrompt}</p>

          <textarea
            rows={4}
            placeholder="Deine Gedanken hier auf Deutsch aufschreiben..."
            className="w-full rounded-xl border border-line bg-surface-2 p-3.5 font-serif text-base text-ink outline-none focus:border-brand focus:bg-surface transition-colors"
          />

          <div className="flex justify-end">
            <Button
              variant="secondary"
              onPress={() => {
                showToast({ title: "Notiz gespeichert", tone: "ok" });
              }}
            >
              Speichern
            </Button>
          </div>
        </section>
      )}
    </div>
  );
}
