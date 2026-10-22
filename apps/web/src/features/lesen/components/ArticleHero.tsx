import type { Article } from "@dt/core";
import { ButtonLink, LevelBadge } from "@dt/ui";
import { BookOpen, CheckCircle2, Clock, Sparkles } from "lucide-react";

export interface ArticleHeroProps {
  article: Article;
  isRead?: boolean;
}

export function ArticleHero({ article, isRead = false }: ArticleHeroProps) {
  return (
    <section className="relative overflow-hidden rounded-2xl border border-line bg-surface p-6 sm:p-8 shadow-sm">
      <div className="flex flex-col gap-4 max-w-3xl">
        {/* Eyebrow */}
        <div className="flex items-center gap-2">
          <span className="flex items-center gap-1 rounded-full bg-brand-soft px-2.5 py-1 text-xs font-semibold text-brand">
            <Sparkles className="size-3.5" />
            Artikel des Tages
          </span>
          <LevelBadge level={article.level} />
          <span className="flex items-center gap-1 text-xs text-ink-2">
            <Clock className="size-3.5 text-ink-3" />
            {article.readingMinutes} Min. Lesezeit
          </span>
          {isRead && (
            <span className="flex items-center gap-1 rounded-full bg-ok-soft px-2.5 py-0.5 text-xs font-semibold text-ok">
              <CheckCircle2 className="size-3.5" />
              Bereits gelesen
            </span>
          )}
        </div>

        {/* Title */}
        <h2 className="font-bold text-ink text-2xl sm:text-3xl leading-snug">{article.title}</h2>

        {/* Teaser */}
        <p className="text-sm sm:text-base text-ink-2 leading-relaxed">{article.teaser}</p>

        {/* Action Button & Metadata */}
        <div className="flex flex-wrap items-center gap-4 pt-2">
          <ButtonLink href={`/lesen/${article.id}`} variant="primary" className="flex items-center gap-2">
            <BookOpen className="size-4" />
            Jetzt lesen
          </ButtonLink>

          <span className="text-xs text-ink-3">
            Quelle: {article.source.name} ({article.license})
          </span>
        </div>
      </div>
    </section>
  );
}
