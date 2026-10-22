import { Button, LevelBadge, cx } from "@dt/ui";
import { Link, useParams } from "@tanstack/react-router";
import { ArrowLeft, BookOpen, CheckCircle2, Clock, ExternalLink, FileQuestion } from "lucide-react";
import { useEffect, useState } from "react";
import { ArticleExercisesTab } from "./components/ArticleExercisesTab.js";
import { useArticle } from "./data/useArticles.js";

export function ArticleReaderPage() {
  const { articleId } = useParams({ from: "/lesen/$articleId" });
  const { article, isRead, markAsRead } = useArticle(articleId);

  const [activeTab, setActiveTab] = useState<"reader" | "exercises">("reader");
  const [fontSizeClass, setFontSizeClass] = useState<"text-base" | "text-lg" | "text-xl">("text-lg");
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
      <div className="flex flex-col items-center justify-center p-12 space-y-4">
        <p className="text-ink-2">Artikel wird geladen oder wurde nicht gefunden...</p>
        <Link to="/lesen" className="text-brand underline text-sm">
          Zurück zur Übersicht
        </Link>
      </div>
    );
  }

  const paragraphs = article.text ? article.text.split("\n\n").filter(Boolean) : [];

  return (
    <div className="space-y-6 pb-20">
      {/* Sticky Top Reading Bar */}
      <div className="sticky top-0 z-30 -mx-4 -mt-4 border-b border-line bg-surface/95 px-4 py-2.5 backdrop-blur-md sm:-mx-6 sm:px-6">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Link
              to="/lesen"
              className="flex items-center gap-1 rounded-lg p-1.5 text-xs text-ink-2 hover:bg-surface-2 hover:text-ink transition-colors cursor-pointer"
            >
              <ArrowLeft className="size-4" />
              <span className="hidden sm:inline">Alle Artikel</span>
            </Link>
            <div className="h-4 w-px bg-line hidden sm:block" />
            <span className="text-xs font-semibold text-ink truncate max-w-[200px] sm:max-w-md">{article.title}</span>
          </div>

          {/* Controls */}
          <div className="flex items-center gap-2">
            {/* Font size toggle */}
            <div className="flex items-center rounded-lg border border-line bg-surface-2 p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setFontSizeClass("text-base")}
                className={cx(
                  "rounded-md px-2 py-1 font-semibold transition-colors cursor-pointer",
                  fontSizeClass === "text-base" ? "bg-surface text-ink shadow-xs" : "text-ink-3 hover:text-ink",
                )}
                title="Normale Schriftgröße"
              >
                A
              </button>
              <button
                type="button"
                onClick={() => setFontSizeClass("text-lg")}
                className={cx(
                  "rounded-md px-2 py-1 font-semibold transition-colors cursor-pointer",
                  fontSizeClass === "text-lg" ? "bg-surface text-ink shadow-xs" : "text-ink-3 hover:text-ink",
                )}
                title="Größere Schriftgröße"
              >
                A+
              </button>
            </div>

            {/* Read Status Toggle */}
            <Button
              variant={isRead ? "secondary" : "primary"}
              size="md"
              onPress={markAsRead}
              className="flex items-center gap-1.5 text-xs"
            >
              <CheckCircle2 className={cx("size-3.5", isRead ? "text-ok" : "")} />
              <span>{isRead ? "Gelesen" : "Als gelesen markieren"}</span>
            </Button>
          </div>
        </div>

        {/* Scroll Progress Indicator Bar */}
        <div className="absolute bottom-0 left-0 h-0.5 w-full bg-line/30">
          <div className="h-full bg-brand transition-all duration-150" style={{ width: `${scrollProgress}%` }} />
        </div>
      </div>

      {/* Article Header */}
      <header className="mx-auto max-w-prose space-y-4 pt-4">
        <div className="flex flex-wrap items-center gap-2">
          <LevelBadge level={article.level} />
          <span className="flex items-center gap-1 text-xs text-ink-2">
            <Clock className="size-3.5 text-ink-3" />
            {article.readingMinutes} Min. Lesezeit ({article.wordCount} Wörter)
          </span>
          <span className="text-xs text-ink-3">· {article.date}</span>
        </div>

        <h1 className="font-bold text-ink text-2xl sm:text-4xl leading-tight">{article.title}</h1>

        <p className="text-base sm:text-lg text-ink-2 leading-relaxed border-l-2 border-brand pl-4 italic">
          {article.teaser}
        </p>

        <div className="flex items-center justify-between border-b border-line pb-4 text-xs text-ink-3">
          <a
            href={article.source.url}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1 hover:text-brand transition-colors"
          >
            <span>Quelle: {article.source.name}</span>
            <ExternalLink className="size-3" />
          </a>
          <span>Lizenz: {article.license}</span>
        </div>
      </header>

      {/* Tabs */}
      <div className="mx-auto max-w-prose border-b border-line">
        <div className="flex items-center gap-6">
          <button
            type="button"
            onClick={() => setActiveTab("reader")}
            className={cx(
              "flex items-center gap-2 border-b-2 py-2.5 text-sm font-semibold transition-colors cursor-pointer",
              activeTab === "reader" ? "border-brand text-brand" : "border-transparent text-ink-2 hover:text-ink",
            )}
          >
            <BookOpen className="size-4" />
            Artikel lesen
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("exercises")}
            className={cx(
              "flex items-center gap-2 border-b-2 py-2.5 text-sm font-semibold transition-colors cursor-pointer",
              activeTab === "exercises" ? "border-brand text-brand" : "border-transparent text-ink-2 hover:text-ink",
            )}
          >
            <FileQuestion className="size-4" />
            Wortschatz &amp; Übungen ({article.exercises.length})
          </button>
        </div>
      </div>

      {/* Tab Content */}
      {activeTab === "reader" ? (
        <article className="mx-auto max-w-prose space-y-6 pt-2">
          <div className={cx("font-serif leading-relaxed text-ink space-y-5", fontSizeClass)}>
            {paragraphs.map((para, idx) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: static article paragraphs
              <p key={idx} className="leading-8 text-justify">
                {para}
              </p>
            ))}
          </div>

          {/* End of article box */}
          <div className="mt-12 rounded-2xl border border-line bg-surface-2 p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div>
              <h3 className="font-bold text-ink text-base">Artikel beendet!</h3>
              <p className="text-xs text-ink-2">Teste jetzt dein Textverständnis mit den interaktiven Übungen.</p>
            </div>
            <Button variant="primary" onPress={() => setActiveTab("exercises")} className="shrink-0">
              Zu den Übungen ({article.exercises.length})
            </Button>
          </div>
        </article>
      ) : (
        <ArticleExercisesTab article={article} />
      )}
    </div>
  );
}
