import type { Article } from "@dt/core";
import { Link } from "@tanstack/react-router";
import { ArrowRight, Check } from "lucide-react";

export interface ArticleHeroProps {
  article: Article;
  isRead?: boolean;
}

export function ArticleHero({ article, isRead = false }: ArticleHeroProps) {
  return (
    <article className="group relative border-b border-line pb-10 pt-2 transition-colors">
      <div className="flex flex-col gap-4 max-w-4xl">
        {/* Editorial Kicker */}
        <div className="flex items-center gap-3 text-xs tracking-wider uppercase font-semibold text-ink-3">
          <span className="text-brand font-bold">Leitartikel</span>
          <span className="text-line-strong">/</span>
          <span>Stufe {article.level}</span>
          <span className="text-line-strong">/</span>
          <span>{article.readingMinutes} Min. Lesezeit</span>
          {isRead && (
            <span className="ml-auto flex items-center gap-1 text-[11px] font-medium text-ok normal-case">
              <Check className="size-3.5" />
              Gelesen
            </span>
          )}
        </div>

        {/* Major Headline */}
        <Link
          to="/lesen/$articleId"
          params={{ articleId: article.id }}
          className="focus-visible:focus-ring rounded-sm outline-none"
        >
          <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-normal tracking-tight text-ink leading-[1.16] group-hover:text-brand transition-colors">
            {article.title}
          </h2>
        </Link>

        {/* Lead Excerpt */}
        <p className="font-serif text-base sm:text-lg text-ink-2 leading-relaxed max-w-3xl">{article.teaser}</p>

        {/* Byline & Quiet Read Action */}
        <div className="flex flex-wrap items-center justify-between gap-4 pt-2 text-xs text-ink-3">
          <div className="flex items-center gap-3">
            <span>Quelle: {article.source.name}</span>
            <span>·</span>
            <span>Lizenz: {article.license}</span>
            {article.topics?.[0] && (
              <>
                <span>·</span>
                <span className="capitalize">{article.topics[0]}</span>
              </>
            )}
          </div>

          <Link
            to="/lesen/$articleId"
            params={{ articleId: article.id }}
            className="inline-flex items-center gap-1.5 font-semibold text-brand hover:text-ink transition-colors group-hover:translate-x-1 duration-fast"
          >
            <span>Text lesen</span>
            <ArrowRight className="size-3.5" />
          </Link>
        </div>
      </div>
    </article>
  );
}
