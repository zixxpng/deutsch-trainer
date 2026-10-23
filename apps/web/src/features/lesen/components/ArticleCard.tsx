import type { Article } from "@dt/core";
import { cx } from "@dt/ui";
import { Link } from "@tanstack/react-router";
import { ArrowUpRight, Check } from "lucide-react";

export interface ArticleCardProps {
  article: Article;
  isRead?: boolean;
  variant?: "standard" | "compact";
}

export function ArticleCard({ article, isRead = false, variant = "standard" }: ArticleCardProps) {
  if (variant === "compact") {
    return (
      <Link
        to="/lesen/$articleId"
        params={{ articleId: article.id }}
        className="group flex flex-col justify-between py-3.5 border-b border-line/50 hover:border-line transition-colors focus-visible:focus-ring outline-none"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <span className="text-[11px] font-semibold tracking-wider uppercase text-ink-3">
              Stufe {article.level} · {article.readingMinutes} Min.
            </span>
            <h4 className="font-serif text-base font-normal text-ink group-hover:text-brand transition-colors leading-snug line-clamp-2">
              {article.title}
            </h4>
          </div>
          <ArrowUpRight className="size-4 shrink-0 text-ink-3 group-hover:text-brand group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all mt-1" />
        </div>
      </Link>
    );
  }

  return (
    <Link
      to="/lesen/$articleId"
      params={{ articleId: article.id }}
      className={cx(
        "group relative flex flex-col justify-between border-b border-line/60 pb-7 pt-2 transition-colors focus-visible:focus-ring outline-none",
        isRead && "opacity-80",
      )}
    >
      <div className="space-y-2.5">
        {/* Subtle Kicker / Meta */}
        <div className="flex items-center justify-between text-xs text-ink-3">
          <div className="flex items-center gap-2">
            <span className="font-semibold uppercase tracking-wider text-ink-3 text-[11px]">Stufe {article.level}</span>
            <span>·</span>
            <span>{article.readingMinutes} Min. Lesezeit</span>
          </div>

          {isRead && (
            <span className="flex items-center gap-1 text-[11px] font-medium text-ok">
              <Check className="size-3" />
              Gelesen
            </span>
          )}
        </div>

        {/* Headline */}
        <h3 className="font-serif text-xl sm:text-2xl font-normal text-ink leading-snug group-hover:text-brand transition-colors">
          {article.title}
        </h3>

        {/* Teaser */}
        <p className="font-serif text-sm text-ink-2 leading-relaxed line-clamp-3">{article.teaser}</p>
      </div>

      {/* Footer Info */}
      <div className="mt-4 flex items-center justify-between text-xs text-ink-3">
        <span>{article.source.name}</span>
        <span className="inline-flex items-center gap-1 font-semibold text-brand text-xs group-hover:translate-x-0.5 transition-transform">
          Lesen
          <ArrowUpRight className="size-3.5" />
        </span>
      </div>
    </Link>
  );
}
