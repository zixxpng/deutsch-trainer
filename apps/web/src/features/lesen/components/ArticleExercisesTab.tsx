import type { Article } from "@dt/core";
import { Button, LevelBadge, showToast } from "@dt/ui";
import { Bookmark, CheckCircle2, FileQuestion, Sparkles, XCircle } from "lucide-react";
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
    <div className="space-y-8 max-w-prose mx-auto">
      {/* Glossary Section */}
      <section className="space-y-4 rounded-2xl border border-line bg-surface p-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Bookmark className="size-4 text-brand" />
            <h3 className="font-bold text-ink text-base">Wichtiger Wortschatz zum Artikel</h3>
          </div>
          <span className="text-xs text-ink-3">{article.glossary.length} Wörter</span>
        </div>

        <div className="divide-y divide-line">
          {article.glossary.map((vocab) => {
            const isSaved = savedVocab.has(vocab.lemma);
            return (
              <div key={vocab.lemma} className="flex items-center justify-between py-3 first:pt-1 last:pb-1">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2 font-medium text-ink text-sm">
                    {vocab.article && (
                      <span className="rounded-md bg-surface-2 px-1.5 py-0.5 text-xs font-semibold text-ink-2">
                        {vocab.article}
                      </span>
                    )}
                    <span>{vocab.lemma}</span>
                  </div>
                  <p className="text-xs text-ink-3">{vocab.definition}</p>
                </div>

                <Button
                  variant="ghost"
                  onPress={() => handleSaveToFlashcards(vocab.lemma)}
                  className="text-xs shrink-0"
                >
                  {isSaved ? "✓ Gespeichert" : "+ Karteikarte"}
                </Button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Exercises Section */}
      <section className="space-y-6">
        <div className="flex items-center gap-2">
          <FileQuestion className="size-5 text-brand" />
          <h3 className="font-bold text-ink text-lg">Verständnis- und Grammatikübungen</h3>
        </div>

        <div className="space-y-4">
          {article.exercises.map((ex, idx) => {
            const isDone = Boolean(submitted[ex.id]);

            if (ex.kind === "choice") {
              const currentChoice = selectedAnswers[ex.id];
              const isCorrect = currentChoice === ex.answer;

              return (
                <div key={ex.id} className="rounded-xl border border-line bg-surface p-5 space-y-3">
                  <div className="flex items-center justify-between text-xs text-ink-3">
                    <span>
                      Übung {idx + 1} von {article.exercises.length}
                    </span>
                    <LevelBadge level={ex.level} />
                  </div>

                  <p className="font-medium text-ink text-sm">{ex.prompt}</p>

                  <div className="grid grid-cols-3 gap-2 pt-1">
                    {ex.options.map((opt) => {
                      const selected = currentChoice === opt;
                      let btnStyle = "border-line bg-surface text-ink hover:bg-surface-2";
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
                          className={`rounded-lg border px-3 py-2 text-sm font-medium transition-colors cursor-pointer ${btnStyle}`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>

                  {isDone && (
                    <div className="flex items-center gap-2 pt-2 text-xs">
                      {isCorrect ? (
                        <span className="flex items-center gap-1.5 text-ok font-medium">
                          <CheckCircle2 className="size-4" />
                          Richtig!
                        </span>
                      ) : (
                        <span className="flex items-center gap-1.5 text-bad font-medium">
                          <XCircle className="size-4" />
                          Nicht ganz. {ex.explanation}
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
                <div key={ex.id} className="rounded-xl border border-line bg-surface p-5 space-y-3">
                  <div className="flex items-center justify-between text-xs text-ink-3">
                    <span>
                      Übung {idx + 1} von {article.exercises.length}
                    </span>
                    <LevelBadge level={ex.level} />
                  </div>

                  <p className="font-medium text-ink text-sm">{ex.prompt}</p>

                  <div className="rounded-lg bg-surface-2 p-3 font-serif text-ink text-base">{ex.sentence}</div>

                  <div className="flex items-center gap-2 pt-1">
                    <input
                      type="text"
                      value={input}
                      onChange={(e) => setGapInputs((prev) => ({ ...prev, [ex.id]: e.target.value }))}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && input.trim()) handleCheckGap(ex.id);
                      }}
                      placeholder="Wort eingeben..."
                      disabled={isDone}
                      className="flex-1 rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink outline-none focus:border-brand"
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
                    <div className="flex items-center gap-2 pt-1 text-xs">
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
                <div key={ex.id} className="rounded-xl border border-line bg-surface p-5 space-y-3">
                  <div className="flex items-center justify-between text-xs text-ink-3">
                    <span>
                      Übung {idx + 1} von {article.exercises.length}
                    </span>
                    <LevelBadge level={ex.level} />
                  </div>

                  <p className="font-medium text-ink text-sm">{ex.prompt}</p>

                  <div className="flex flex-wrap gap-2 py-2">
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
                        className="rounded-lg border border-line bg-surface-2 px-3 py-1.5 font-serif text-sm font-medium text-ink transition-colors hover:border-brand cursor-pointer"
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
                    <div className="flex items-center gap-2 pt-1 text-xs">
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
        <section className="rounded-2xl border border-line bg-surface p-6 space-y-3">
          <div className="flex items-center gap-2">
            <Sparkles className="size-4 text-brand" />
            <h3 className="font-bold text-ink text-base">Schreibimpuls zum Artikel</h3>
          </div>

          <p className="text-sm text-ink-2 leading-relaxed">{article.writingPrompt}</p>

          <textarea
            rows={4}
            placeholder="Deine Gedanken hier auf Deutsch aufschreiben..."
            className="w-full rounded-xl border border-line bg-surface-2 p-3 text-sm text-ink outline-none focus:border-brand focus:bg-surface transition-colors"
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
