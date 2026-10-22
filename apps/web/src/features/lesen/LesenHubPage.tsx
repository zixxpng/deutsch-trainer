import type { Level } from "@dt/core";
import { cx } from "@dt/ui";
import { BookOpen, CheckCircle, WifiOff } from "lucide-react";
import { ArticleCard } from "./components/ArticleCard.js";
import { ArticleHero } from "./components/ArticleHero.js";
import { useArticles } from "./data/useArticles.js";

const CEFR_LEVELS: (Level | "ALL")[] = ["ALL", "A1", "A2", "B1", "B2", "C1"];

export function LesenHubPage() {
  const { articles, readIds, loading, filterLevel, setFilterLevel } = useArticles();

  const heroArticle = articles[0];
  const listArticles = articles.slice(1);

  return (
    <div className="space-y-8 pb-16">
      {/* Page Header */}
      <div className="flex flex-col gap-2">
        <h1 className="font-bold text-ink text-2xl sm:text-3xl">Lesen</h1>
        <p className="text-ink-2 text-sm sm:text-base max-w-2xl">
          Tägliche Artikel mit automatischer Einstufung, Wortschatz-Glossar und interaktiven Übungen.
        </p>
      </div>

      {/* Level Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line pb-4">
        <div className="flex items-center gap-1.5 overflow-x-auto py-1">
          {CEFR_LEVELS.map((lvl) => {
            const active = filterLevel === lvl;
            return (
              <button
                key={lvl}
                type="button"
                onClick={() => setFilterLevel(lvl)}
                className={cx(
                  "rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer",
                  active ? "bg-brand text-surface" : "bg-surface-2 text-ink-2 hover:bg-surface-3 hover:text-ink",
                )}
              >
                {lvl === "ALL" ? "Alle Stufen" : lvl}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 text-xs text-ink-3">
          <CheckCircle className="size-3.5 text-ok" />
          <span>{readIds.size} gelesen</span>
        </div>
      </div>

      {/* Hero Featured Article (when viewing all or matching level) */}
      {heroArticle && <ArticleHero article={heroArticle} isRead={readIds.has(heroArticle.id)} />}

      {/* Article Grid */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-bold text-ink text-lg">
            {filterLevel === "ALL" ? "Weitere Artikel" : `Artikel für Stufe ${filterLevel}`}
          </h2>
          <span className="text-xs text-ink-3">
            {listArticles.length} {listArticles.length === 1 ? "Text" : "Texte"}
          </span>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-48 rounded-xl border border-line bg-surface-2 animate-pulse" />
            ))}
          </div>
        ) : listArticles.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {listArticles.map((art) => (
              <ArticleCard key={art.id} article={art} isRead={readIds.has(art.id)} />
            ))}
          </div>
        ) : (
          <div className="rounded-xl border border-line bg-surface p-8 text-center text-ink-2">
            <BookOpen className="size-8 mx-auto text-ink-3 mb-2" />
            <p className="text-sm">Keine weiteren Artikel für diese Filterauswahl gefunden.</p>
          </div>
        )}
      </section>

      {/* Offline Guarantee Info */}
      <div className="flex items-center justify-center gap-2 rounded-xl border border-line bg-surface-2 p-3 text-xs text-ink-3">
        <WifiOff className="size-4" />
        <span>100% offline verfügbar · Alle Texte und Übungen sind auf deinem Gerät gespeichert.</span>
      </div>
    </div>
  );
}
