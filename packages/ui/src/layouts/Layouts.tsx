// Page templates (WS-01, task 1.5). Features compose these instead of laying out pages themselves, so every screen
// shares the same widths, gutters, heading and back behaviour. See packages/ui/README.md "Page templates".

import { ChevronLeft, X } from "lucide-react";
import { type HTMLAttributes, type ReactNode, useEffect } from "react";
import { Button, IconButton } from "../components/Button.js";
import { ProgressBar, StepProgress, type StepResult } from "../components/Progress.js";
import { cx } from "../lib/cx.js";
import { useAppChrome } from "../shell/chrome.js";
import { uiStrings } from "../strings.js";

type HeadingLevel = 1 | 2 | 3;
const headingTag = (level: HeadingLevel) => (level === 1 ? "h1" : level === 2 ? "h2" : "h3");

export interface BackTarget {
  /** Where "Zurück" leads when there is no in-app history (a deep link or a reload). */
  href: string;
  /** Defaults to "Zurück"; name the parent where it helps ("Alle Kapitel"). */
  label?: string;
}

/** "Zurück": the previous in-app screen when there is one, otherwise the parent (see AppChrome.goBack). */
export function BackButton({ href, label = uiStrings.back }: BackTarget) {
  const chrome = useAppChrome();
  return (
    <Button variant="ghost" onPress={() => chrome.goBack(href)} className="-ml-3 self-start pr-3 pl-2 text-ink-2">
      <ChevronLeft aria-hidden="true" />
      {label}
    </Button>
  );
}

export interface PageHeaderProps {
  title: ReactNode;
  /** One or two sentences under the title. */
  lead?: ReactNode;
  /** A line above the title (level badge, chapter number). */
  meta?: ReactNode;
  back?: BackTarget;
  /** Buttons on the right (below the title on phones). */
  actions?: ReactNode;
  /** 1 for a page (default); lower inside the gallery or a pane. */
  level?: HeadingLevel;
  /** The page's 3D emoji (an EmojiWell), left of the title: the page's face (Lavendel live). */
  emoji?: ReactNode;
  className?: string;
}

/** Title block of a page: back, meta, h1, lead and actions. The shell focuses the h1 after each navigation. */
export function PageHeader({ title, lead, meta, back, actions, level = 1, emoji, className }: PageHeaderProps) {
  const H = headingTag(level);
  return (
    <header className={cx("flex flex-col gap-2", className)}>
      {back && <BackButton {...back} />}
      <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-3">
        <div className="flex min-w-0 items-start gap-4">
          {emoji && <span className="mt-1 shrink-0">{emoji}</span>}
          <div className="flex min-w-0 flex-col gap-2">
            {meta && <div className="flex flex-wrap items-center gap-2 text-ink-2 text-sm">{meta}</div>}
            <H className={level === 1 ? "type-display" : "type-heading"}>{title}</H>
            {lead && <p className="max-w-reader text-ink-2">{lead}</p>}
          </div>
        </div>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </div>
    </header>
  );
}

const pageFrame = "mx-auto flex w-full flex-col px-gutter py-6 md:py-10";

export interface ListPageProps extends Omit<PageHeaderProps, "className"> {
  /** Filters, a segmented control or a search field between the header and the list. */
  toolbar?: ReactNode;
  children: ReactNode;
  /** `page` (780 px, default) or `wide` (1000 px) for grids of cards. */
  width?: "page" | "wide";
  className?: string;
}

/** A page whose body is a list or a stack of sections: chapter overview, deck list, archive, settings. */
export function ListPage({ toolbar, children, width = "page", className, ...header }: ListPageProps) {
  return (
    <div className={cx(pageFrame, "gap-6", width === "wide" ? "max-w-wide" : "max-w-page", className)}>
      <PageHeader {...header} />
      {toolbar && <div className="flex flex-wrap items-center gap-2">{toolbar}</div>}
      <div className="flex flex-col gap-6">{children}</div>
    </div>
  );
}

export interface MasterDetailProps {
  /** The list (chapters, articles, decks). */
  master: ReactNode;
  /** The selected item; `null`/`undefined` when nothing is selected. */
  detail?: ReactNode;
  /** Shown in the detail pane on wide screens while nothing is selected. */
  placeholder?: ReactNode;
  /** Accessible names of the two panes. */
  masterLabel: string;
  detailLabel: string;
  className?: string;
}

/**
 * List and detail side by side from 768 px (the list sticks while the detail scrolls); on phones one at a time:
 * the list until something is selected, then the detail (which should offer a PageHeader `back` to the list).
 * Selection lives in the URL (a child route or a search param), so the platform back button returns to the list.
 */
export function MasterDetail({ master, detail, placeholder, masterLabel, detailLabel, className }: MasterDetailProps) {
  const hasDetail = detail !== null && detail !== undefined;
  return (
    <div
      className={cx(
        "mx-auto grid w-full max-w-6xl items-start gap-6 px-gutter py-6 md:grid-cols-[minmax(15rem,20rem)_minmax(0,1fr)] md:py-10 xl:gap-10",
        className,
      )}
    >
      <section
        aria-label={masterLabel}
        className={cx(
          "md:sticky md:top-[calc(var(--app-top-inset,0px)+1.5rem)] md:max-h-[calc(100dvh-var(--app-top-inset,0px)-var(--app-bottom-inset,0px)-3rem)] md:overflow-y-auto",
          hasDetail && "hidden md:block",
        )}
      >
        {master}
      </section>
      <section aria-label={detailLabel} className={cx("min-w-0", !hasDetail && "hidden md:block")}>
        {hasDetail ? detail : placeholder}
      </section>
    </div>
  );
}

export interface ReaderLayoutProps extends Omit<PageHeaderProps, "className" | "actions"> {
  /** The German text: paragraphs (`<p>`), lists, quotes. Set in Literata, at most 68 characters per line. */
  children: ReactNode;
  /** Source, licence and attribution under the text (required for external texts). */
  footer?: ReactNode;
  /** Glossary or notes: beside the text from 1280 px, below it before. */
  aside?: ReactNode;
  asideLabel?: string;
  /** Tools above the text (font size, save, listen). */
  actions?: ReactNode;
  className?: string;
}

/** A reading view: one comfortable column for the text, its source underneath and an optional glossary. */
export function ReaderLayout({
  children,
  footer,
  aside,
  asideLabel,
  actions,
  className,
  ...header
}: ReaderLayoutProps) {
  return (
    <article
      className={cx(
        "mx-auto grid w-full max-w-wide items-start gap-8 px-gutter py-6 md:py-10 xl:max-w-6xl xl:grid-cols-[minmax(0,1fr)_18rem]",
        className,
      )}
    >
      <div className="flex min-w-0 flex-col gap-6">
        <PageHeader {...header} {...(actions ? { actions } : {})} />
        <div
          lang="de"
          data-reader-text=""
          className="type-reading max-w-reader [overflow-wrap:break-word] [&_blockquote]:border-line-strong [&_blockquote]:border-l-2 [&_blockquote]:pl-4 [&>*+*]:mt-[1em]"
        >
          {children}
        </div>
        {footer && <footer className="max-w-reader text-ink-2 text-sm">{footer}</footer>}
      </div>
      {aside && (
        <aside
          {...(asideLabel ? { "aria-label": asideLabel } : {})}
          className="flex flex-col gap-4 xl:sticky xl:top-[calc(var(--app-top-inset,0px)+1.5rem)]"
        >
          {aside}
        </aside>
      )}
    </article>
  );
}

export interface SessionLayoutProps {
  /** What the session is ("Konjunktiv II", "Beim Bürgeramt"); the page heading. */
  title: ReactNode;
  /**
   * Round progress in the header, e.g. `{ value: 3, max: 10, label: "3 von 10" }`. With `steps` (the results so far)
   * it shows one segment per step (StepProgress) instead of a bar; `srLabel` is then its spoken value.
   */
  progress?: { value: number; max: number; label?: string; steps?: readonly StepResult[]; srLabel?: string };
  /** Leaves the session. Without it, "Beenden" goes back (AppChrome.goBack) or to `exitHref`. */
  onExit?: () => void;
  exitHref?: string;
  exitLabel?: string;
  /** Small tools on the right of the header (settings, hint). */
  actions?: ReactNode;
  /** The main actions, stuck to the bottom edge ("Prüfen", "Weiter"). */
  footer?: ReactNode;
  /**
   * A side panel from 1024 px (a role-play's goals and phrases). The screen widens to fit it; below 1024 px it is not
   * shown, so the session offers the same help another way (a Sheet behind a header button).
   */
  aside?: ReactNode;
  /** Accessible name of the side panel. */
  asideLabel?: string;
  children: ReactNode;
  /** Hide the app's tab bar, header and rail while mounted (default). The gallery turns it off. */
  hideAppChrome?: boolean;
  level?: HeadingLevel;
  className?: string;
}

/**
 * A focused screen for an exercise round, a role-play or a review: no tab bar, a slim header with "Beenden",
 * the title and the progress, the content in one column and the actions at the bottom within thumb reach.
 */
export function SessionLayout({
  title,
  progress,
  onExit,
  exitHref = "/",
  exitLabel = uiStrings.exitSession,
  actions,
  footer,
  aside,
  asideLabel,
  children,
  hideAppChrome = true,
  level = 1,
  className,
}: SessionLayoutProps) {
  const chrome = useAppChrome();
  useEffect(() => (hideAppChrome ? chrome.enterSession() : undefined), [chrome, hideAppChrome]);
  const H = headingTag(level);
  const exit = onExit ?? (() => chrome.goBack(exitHref));
  // With a side panel the screen takes the wide measure and splits into the main column and the panel from 1024 px.
  const width = aside ? "max-w-wide" : "max-w-page";
  const columns = aside ? "lg:grid lg:grid-cols-[minmax(0,1fr)_18rem] lg:gap-x-10" : "";

  return (
    <div data-session-layout="" className={cx("flex flex-col", hideAppChrome && "min-h-dvh", className)}>
      <header
        className={cx("z-30 bg-bg/40 backdrop-blur-lg", hideAppChrome && "sticky top-0 pt-[env(safe-area-inset-top)]")}
      >
        <div
          className={cx(
            "mx-auto flex items-center gap-2 py-2 pr-[max(var(--spacing-gutter),env(safe-area-inset-right))] pl-[max(0.5rem,env(safe-area-inset-left))]",
            width,
          )}
        >
          <IconButton label={exitLabel} icon={<X />} onPress={exit} tooltip={false} />
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <H className="truncate font-semibold text-base leading-snug">{title}</H>
            {progress && !progress.steps && (
              <ProgressBar
                aria-label={uiStrings.sessionProgress}
                value={progress.value}
                maxValue={progress.max}
                {...(progress.label ? { valueLabel: progress.label } : {})}
                showValue={false}
              />
            )}
          </div>
          {actions && <div className="flex shrink-0 items-center gap-1">{actions}</div>}
          {progress?.label && !progress.steps && (
            <span aria-hidden="true" className="shrink-0 font-semibold text-ink-2 text-sm">
              {progress.label}
            </span>
          )}
        </div>
        {progress?.steps && (
          // The round as one segment per step, on its own row so every step is wide enough to read at 360 px.
          <div className={cx("mx-auto flex items-center gap-3 px-gutter pb-2.5", width)}>
            <StepProgress
              aria-label={uiStrings.sessionProgress}
              total={progress.max}
              results={progress.steps}
              showCurrent={progress.value < progress.max}
              {...(progress.srLabel || progress.label ? { valueLabel: progress.srLabel ?? progress.label } : {})}
              className="flex-1"
            />
            {progress.label && (
              <span aria-hidden="true" className="shrink-0 font-semibold text-ink-2 text-sm tabular-nums">
                {progress.label}
              </span>
            )}
          </div>
        )}
      </header>
      {aside ? (
        <div className={cx("mx-auto w-full flex-1 px-gutter py-6", width, columns)}>
          <div className="flex min-w-0 flex-col gap-4">{children}</div>
          <aside
            aria-label={asideLabel}
            className="hidden lg:sticky lg:top-20 lg:flex lg:max-h-[calc(100dvh-15rem)] lg:flex-col lg:gap-4 lg:self-start lg:overflow-y-auto"
          >
            {aside}
          </aside>
        </div>
      ) : (
        <div className="mx-auto flex w-full max-w-page flex-1 flex-col gap-4 px-gutter py-6">{children}</div>
      )}
      {footer && (
        <div
          className={cx(
            "z-20 bg-bg/40 pt-3 backdrop-blur-lg",
            hideAppChrome ? "sticky bottom-0 pb-[calc(env(safe-area-inset-bottom)+0.75rem)]" : "pb-3",
          )}
        >
          <div className={cx("mx-auto px-gutter", width, columns)}>
            <div className="flex min-w-0 gap-2 *:flex-1">{footer}</div>
          </div>
        </div>
      )}
    </div>
  );
}

export interface DashboardGridProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
}

/** Tiles of a dashboard (Heute, Fortschritt): one column on phones, two from 768 px, three from 1280 px. */
export function DashboardGrid({ className, ...props }: DashboardGridProps) {
  return <div {...props} className={cx("grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3", className)} />;
}

export interface DashboardCellProps extends HTMLAttributes<HTMLElement> {
  /** Columns to span: 2 (from 768 px) or the full row. */
  span?: 1 | 2 | "full";
  as?: "div" | "section" | "article" | "li";
  children: ReactNode;
}

/** One cell of a DashboardGrid; put a Card or StatTile inside, or give it a `bg-surface` yourself. */
export function DashboardCell({ span = 1, as: Tag = "div", className, ...props }: DashboardCellProps) {
  return (
    <Tag
      {...props}
      className={cx(
        "min-w-0",
        span === 2 && "md:col-span-2",
        span === "full" && "md:col-span-2 xl:col-span-3",
        className,
      )}
    />
  );
}
