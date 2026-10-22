import type { Article } from "@dt/core";
import { LevelBadge, cx } from "@dt/ui";
import { Link } from "@tanstack/react-router";
import { CheckCircle2, Clock, ExternalLink } from "lucide-react";

export interface ArticleCardProps {
  article: Article;
  isRead?: boolean;
}

export function ArticleCard({ article, isRead = false }: ArticleCardProps) {
  return (
    <Link
      to="/lesen/$articleId"
      params={{ articleId: article.id }}
      className={cx(
        "group relative flex flex-col justify-between rounded-xl border border-line bg-surface p-5 transition-all duration-fast hover:border-line-strong hover:shadow-sm focus-visible:focus-ring",
        isRead && "opacity-85",
      )}
    >
      <div className="space-y-3">
        {/* Top Badges */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <LevelBadge level={article.level} />
            <span className="flex items-center gap-1 text-xs text-ink-2">
              <Clock className="size-3.5 text-ink-3" />
              {article.readingMinutes} Min.
            </span>
          </div>

          {isRead && (
            <span className="flex items-center gap-1 rounded-full bg-ok-soft px-2 py-0.5 text-[11px] font-semibold text-ok">
              <CheckCircle2 className="size-3" />
              Gelesen
            </span>
          )}
        </div>

        {/* Title */}
        <h3 className="font-bold text-ink text-base group-hover:text-brand transition-colors line-clamp-2">
          {article.title}
        </h3>

        {/* Teaser */}
        <p className="text-xs text-ink-2 leading-relaxed line-clamp-3">{article.teaser}</p>
      </div>

      {/* Footer Info */}
      <div className="mt-4 flex items-center justify-between border-t border-line/60 pt-3 text-[11px] text-ink-3">
        <span className="flex items-center gap-1 truncate max-w-[70%]">{article.source.name}</span>
        <div className="flex items-center gap-1 text-brand font-medium group-hover:translate-x-0.5 transition-transform">
          Lesen
          <ExternalLink className="size-3" />
        </div>
      </div>
    </Link>
  );
}
