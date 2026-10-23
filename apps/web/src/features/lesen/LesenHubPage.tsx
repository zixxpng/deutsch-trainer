import type { Level } from "@dt/core";
import { cx } from "@dt/ui";
import { BookOpen, Check } from "lucide-react";
import { ArticleCard } from "./components/ArticleCard.js";
import { ArticleHero } from "./components/ArticleHero.js";
import { useArticles } from "./data/useArticles.js";

const CEFR_LEVELS: (Level | "ALL")[] = ["ALL", "A1", "A2", "B1", "B2", "C1"];

export function LesenHubPage() {
  const { articles, readIds, loading, filterLevel, setFilterLevel } = useArticles();

  const heroArticle = articles[0];
  const remainingArticles = articles.slice(1);
  const mainFeed = remainingArticles.slice(0, 3);
  const sideFeed = remainingArticles.slice(3);

  return (
    <div className="space-y-10 pb-20 max-w-5xl">
      {/* Editorial Header */}
      <header className="border-b border-line pb-6 space-y-2">
        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
          <h1 className="font-serif text-3xl sm:text-5xl font-normal text-ink tracking-tight">Lesen</h1>
          <div className="flex items-center gap-2 text-xs text-ink-3">
            <Check className="size-3.5 text-ok" />
            <span>
              {readIds.size} von {articles.length} Texten gelesen
            </span>
          </div>
        </div>
        <p className="font-serif text-base text-ink-2 max-w-xl">
          Originaltexte von A1 bis C1 mit sprachlicher Einstufung, interaktivem Glossar und Verständnisübungen.
        </p>

        {/* Minimalist Level Filter Switcher */}
        <nav aria-label="Stufenfilter" className="flex items-center gap-6 pt-4 overflow-x-auto text-sm">
          {CEFR_LEVELS.map((lvl) => {
            const active = filterLevel === lvl;
            return (
              <button
                key={lvl}
                type="button"
                onClick={() => setFilterLevel(lvl)}
                className={cx(
                  "relative pb-2 font-medium transition-colors cursor-pointer whitespace-nowrap",
                  active
                    ? "text-ink font-semibold border-b-2 border-brand"
                    : "text-ink-3 hover:text-ink border-b-2 border-transparent",
                )}
              >
                {lvl === "ALL" ? "Alle Stufen" : `Stufe ${lvl}`}
              </button>
            );
          })}
        </nav>
      </header>

      {/* Loading Skeleton */}
      {loading ? (
        <div className="space-y-8 animate-pulse">
          <div className="h-64 rounded-sm bg-surface-2" />
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-7 space-y-6">
              <div className="h-40 bg-surface-2 rounded-sm" />
              <div className="h-40 bg-surface-2 rounded-sm" />
            </div>
            <div className="lg:col-span-5 space-y-4">
              <div className="h-20 bg-surface-2 rounded-sm" />
              <div className="h-20 bg-surface-2 rounded-sm" />
              <div className="h-20 bg-surface-2 rounded-sm" />
            </div>
          </div>
        </div>
      ) : articles.length === 0 ? (
        <div className="py-16 text-center text-ink-3 space-y-2">
          <BookOpen className="size-8 mx-auto text-ink-3/60 stroke-1" />
          <p className="font-serif text-base text-ink-2">Keine Artikel gefunden.</p>
        </div>
      ) : filterLevel === "ALL" ? (
        /* Asymmetric Magazine Composition for "ALL" */
        <div className="space-y-12">
          {/* Featured Lead Story */}
          {heroArticle && <ArticleHero article={heroArticle} isRead={readIds.has(heroArticle.id)} />}

          {/* Dual-Column Split */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 pt-2">
            {/* Main Column: Major Articles */}
            <section className="lg:col-span-7 space-y-8">
              <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-ink-3 border-b border-line pb-2">
                Ausgewählte Lektüre
              </h3>
              <div className="space-y-6">
                {mainFeed.map((art) => (
                  <ArticleCard key={art.id} article={art} isRead={readIds.has(art.id)} />
                ))}
              </div>
            </section>

            {/* Side Column: Quick Reads & Topics */}
            <aside className="lg:col-span-5 space-y-6 lg:border-l lg:border-line/60 lg:pl-10">
              <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-ink-3 border-b border-line pb-2">
                Weitere Texte
              </h3>
              <div className="divide-y divide-line/40">
                {sideFeed.map((art) => (
                  <ArticleCard key={art.id} article={art} isRead={readIds.has(art.id)} variant="compact" />
                ))}
              </div>
            </aside>
          </div>
        </div>
      ) : (
        /* Filtered Level View: Focused Literary List */
        <section className="space-y-6 max-w-3xl">
          <div className="border-b border-line pb-2">
            <span className="font-mono text-xs font-semibold uppercase tracking-wider text-ink-3">
              {articles.length} {articles.length === 1 ? "Text" : "Texte"} für Stufe {filterLevel}
            </span>
          </div>

          <div className="space-y-8">
            {articles.map((art) => (
              <ArticleCard key={art.id} article={art} isRead={readIds.has(art.id)} />
            ))}
          </div>
        </section>
      )}

      {/* Quiet Publication Footnote */}
      <footer className="pt-12 border-t border-line/60 flex flex-wrap items-center justify-between gap-4 text-xs text-ink-3">
        <span>Alle Texte offline verfügbar auf diesem Gerät.</span>
        <span>Quellen lizenziert unter CC-BY-SA und CC-BY.</span>
      </footer>
    </div>
  );
}
