import { Button, cx } from "@dt/ui";
import { Link, useParams } from "@tanstack/react-router";
import { ArrowLeft, BookOpen, Check, ExternalLink, FileQuestion } from "lucide-react";
import { useEffect, useState } from "react";
import { ArticleExercisesTab } from "./components/ArticleExercisesTab.js";
import { useArticle } from "./data/useArticles.js";

export function ArticleReaderPage() {
  const { articleId } = useParams({ from: "/lesen/$articleId" });
  const { article, isRead, markAsRead } = useArticle(articleId);

  const [activeTab, setActiveTab] = useState<"reader" | "exercises">("reader");
  const [fontSizeClass, setFontSizeClass] = useState<"text-lg" | "text-xl">("text-lg");
  const [scrollProgress, setScrollProgress] = useState(0);

  // Track scroll progress for reading progress bar
  useEffect(() => {
    const handleScroll = () => {
      const totalHeight = document.documentElement.scrollHeight - window.innerHeight;
      if (totalHeight > 0) {
        const progress = Math.min(100, Math.max(0, (window.scrollY / totalHeight) * 100));
        setScrollProgress(progress);
        if (progress > 85 && !isRead && article) {
          markAsRead();
        }
      }
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [isRead, article, markAsRead]);

  if (!article) {
    return (
      <div className="flex flex-col items-center justify-center p-16 space-y-4">
        <p className="font-serif text-ink-2 text-base">Artikel wird geladen...</p>
        <Link to="/lesen" className="text-brand text-sm hover:underline">
          ← Zurück zur Übersicht
        </Link>
      </div>
    );
  }

  const paragraphs = article.text ? article.text.split("\n\n").filter(Boolean) : [];

  return (
    <div className="pb-24">
      {/* Top Hairline Reading Progress */}
      <div
        className="fixed top-0 left-0 h-[2.5px] bg-brand z-50 transition-all duration-150"
        style={{ width: `${scrollProgress}%` }}
      />

      {/* Sticky Reader Navigation Bar */}
      <div className="sticky top-0 z-30 -mx-4 -mt-4 border-b border-line/60 bg-surface/95 px-4 py-3 backdrop-blur-md sm:-mx-6 sm:px-6">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-4">
          {/* Back link */}
          <Link
            to="/lesen"
            className="flex items-center gap-1.5 text-xs font-medium text-ink-2 hover:text-ink transition-colors cursor-pointer"
          >
            <ArrowLeft className="size-4" />
            <span className="hidden sm:inline">Zurück</span>
          </Link>

          {/* Centered Segmented Tab Control */}
          <div className="flex items-center rounded-full bg-surface-2 p-1 text-xs">
            <button
              type="button"
              onClick={() => setActiveTab("reader")}
              className={cx(
                "flex items-center gap-1.5 rounded-full px-3.5 py-1 font-medium transition-all cursor-pointer",
                activeTab === "reader" ? "bg-surface text-ink shadow-xs font-semibold" : "text-ink-3 hover:text-ink",
              )}
            >
              <BookOpen className="size-3.5" />
              <span>Artikel</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("exercises")}
              className={cx(
                "flex items-center gap-1.5 rounded-full px-3.5 py-1 font-medium transition-all cursor-pointer",
                activeTab === "exercises" ? "bg-surface text-ink shadow-xs font-semibold" : "text-ink-3 hover:text-ink",
              )}
            >
              <FileQuestion className="size-3.5" />
              <span>Übungen ({article.exercises.length})</span>
            </button>
          </div>

          {/* Right Controls: Font Size & Read Status */}
          <div className="flex items-center gap-2">
            {/* Font size switcher */}
            <div className="hidden sm:flex items-center rounded-md border border-line bg-surface p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setFontSizeClass("text-lg")}
                className={cx(
                  "rounded px-2 py-0.5 font-medium transition-colors cursor-pointer",
                  fontSizeClass === "text-lg" ? "bg-surface-2 text-ink font-semibold" : "text-ink-3 hover:text-ink",
                )}
                title="Normale Schrift"
              >
                A
              </button>
              <button
                type="button"
                onClick={() => setFontSizeClass("text-xl")}
                className={cx(
                  "rounded px-2 py-0.5 font-medium transition-colors cursor-pointer",
                  fontSizeClass === "text-xl" ? "bg-surface-2 text-ink font-semibold" : "text-ink-3 hover:text-ink",
                )}
                title="Größere Schrift"
              >
                A+
              </button>
            </div>

            {/* Read status button */}
            <button
              type="button"
              onClick={markAsRead}
              className={cx(
                "flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-colors cursor-pointer border",
                isRead
                  ? "border-ok/40 bg-ok-soft text-ok font-semibold"
                  : "border-line bg-surface text-ink-2 hover:border-line-strong hover:text-ink",
              )}
            >
              <Check className="size-3.5" />
              <span>{isRead ? "Gelesen" : "Gelesen?"}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Tab Content */}
      {activeTab === "reader" ? (
        <article className="mx-auto max-w-[65ch] pt-8 sm:pt-12 px-2 sm:px-0 space-y-8">
          {/* Article Editorial Header */}
          <header className="space-y-4 border-b border-line/60 pb-8">
            <div className="flex items-center gap-2 text-xs tracking-wider uppercase font-semibold text-ink-3">
              <span className="text-brand font-bold">Stufe {article.level}</span>
              <span>·</span>
              <span>{article.readingMinutes} Min. Lesezeit</span>
              <span>·</span>
              <span>{article.wordCount} Wörter</span>
            </div>

            <h1 className="font-serif text-3xl sm:text-5xl font-normal tracking-tight text-ink leading-[1.15]">
              {article.title}
            </h1>

            {/* Subdeck / Teaser */}
            <p className="font-serif text-lg sm:text-xl text-ink-2 leading-relaxed font-normal">{article.teaser}</p>

            {/* Source & Attribution */}
            <div className="flex items-center justify-between text-xs text-ink-3 pt-2">
              <a
                href={article.source.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 hover:text-brand transition-colors"
              >
                <span>Quelle: {article.source.name}</span>
                <ExternalLink className="size-3" />
              </a>
              <span>Lizenz: {article.license}</span>
            </div>
          </header>

          {/* Editorial Article Body */}
          <div
            className={cx(
              "font-serif text-ink space-y-6 leading-[1.8] sm:leading-[1.85] tracking-normal",
              fontSizeClass,
            )}
          >
            {paragraphs.map((para, idx) => (
              <p
                // biome-ignore lint/suspicious/noArrayIndexKey: static article paragraphs
                key={idx}
                className={cx(
                  idx === 0 &&
                    "first-letter:float-left first-letter:text-5xl first-letter:pr-3 first-letter:font-serif first-letter:font-normal first-letter:leading-none first-letter:text-brand",
                )}
              >
                {para}
              </p>
            ))}
          </div>

          {/* End of Text Call-to-action */}
          <div className="mt-14 border-t border-b border-line py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <h3 className="font-serif font-medium text-ink text-lg">Text abgeschlossen</h3>
              <p className="font-serif text-xs sm:text-sm text-ink-2">
                Vertiefe die Schlüsselwörter und teste dein Verständnis mit den Übungen.
              </p>
            </div>
            <Button
              variant="primary"
              onPress={() => {
                setActiveTab("exercises");
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              className="shrink-0"
            >
              Zu den Übungen ({article.exercises.length})
            </Button>
          </div>
        </article>
      ) : (
        <div className="mx-auto max-w-[65ch] pt-8 px-2 sm:px-0">
          <ArticleExercisesTab article={article} />
        </div>
      )}
    </div>
  );
}
