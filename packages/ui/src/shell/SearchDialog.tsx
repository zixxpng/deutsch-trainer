import { CornerDownLeft, SearchX } from "lucide-react";
import {
  Dialog as AriaDialog,
  Autocomplete,
  Header,
  ListBox,
  ListBoxItem,
  ListBoxSection,
  Modal,
  ModalOverlay,
} from "react-aria-components";
import { SearchField } from "../components/Fields.js";
import { cx } from "../lib/cx.js";
import { uiStrings } from "../strings.js";

export interface SearchResult {
  /** Unique within the dialog. */
  id: string;
  title: string;
  subtitle?: string | undefined;
  href: string;
}

export interface SearchResultGroup {
  id: string;
  /** Group heading: the feature ("Karteikarten") or "Bereiche". */
  label: string;
  results: SearchResult[];
}

export type SearchStatus = "idle" | "loading" | "done";

export interface SearchDialogProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  query: string;
  onQueryChange: (query: string) => void;
  groups: SearchResultGroup[];
  status: SearchStatus;
  /** How many sources failed; the dialog says so instead of pretending there were no hits. */
  failedSources?: number;
  /** The learner picked a result (click, tap or Enter). The caller closes the dialog and navigates. */
  onSelect: (result: SearchResult) => void;
}

/**
 * Global search (⌘K / Ctrl+K and the search button). The query field keeps focus; arrow keys move through the
 * results, Enter opens one, Escape clears the field and then closes the dialog. The caller runs the search.
 */
export function SearchDialog({
  isOpen,
  onOpenChange,
  query,
  onQueryChange,
  groups,
  status,
  failedSources = 0,
  onSelect,
}: SearchDialogProps) {
  const byId = new Map(groups.flatMap((g) => g.results.map((r) => [r.id, r] as const)));
  const count = byId.size;
  const trimmed = query.trim();
  const announcement =
    trimmed === "" ? "" : status === "loading" ? uiStrings.searchLoading : uiStrings.searchCount(count);

  return (
    <ModalOverlay
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      isDismissable
      className="fixed inset-0 z-50 flex items-start justify-center bg-scrim px-3 pt-[max(0.75rem,env(safe-area-inset-top))] data-entering:animate-fade-in data-exiting:animate-fade-out md:pt-[12dvh]"
    >
      <Modal className="flex max-h-[min(36rem,calc(100dvh-1.5rem))] w-full max-w-xl flex-col overflow-hidden rounded-xl bg-surface shadow-overlay data-entering:animate-scale-in data-exiting:animate-fade-out">
        <AriaDialog aria-label={uiStrings.searchTitle} className="flex min-h-0 flex-1 flex-col outline-none">
          <Autocomplete inputValue={query} onInputChange={onQueryChange}>
            <div className="p-3 pb-2">
              <SearchField aria-label={uiStrings.searchLabel} placeholder={uiStrings.searchPlaceholder} autoFocus />
            </div>
            <p aria-live="polite" className="sr-only">
              {announcement}
            </p>
            <ListBox
              aria-label={uiStrings.searchResults}
              onAction={(key) => {
                const result = byId.get(String(key));
                if (result) onSelect(result);
              }}
              className="min-h-0 flex-1 overflow-y-auto px-2 pb-2 outline-none"
              renderEmptyState={() => <EmptyResults query={trimmed} status={status} failed={failedSources} />}
            >
              {groups
                .filter((g) => g.results.length > 0)
                .map((group) => (
                  <ListBoxSection key={group.id} id={group.id} className="pt-2 first:pt-0">
                    <Header className="px-3 pt-1 pb-1.5 font-semibold text-ink-2 text-sm">{group.label}</Header>
                    {group.results.map((r) => (
                      <ListBoxItem
                        key={r.id}
                        id={r.id}
                        textValue={r.title}
                        className={cx(
                          "group flex min-h-touch cursor-pointer items-center gap-3 rounded-full px-4 py-2 outline-none",
                          "transition-colors duration-fast data-focused:bg-surface-2 data-pressed:bg-surface-3",
                          "data-focus-visible:focus-ring",
                        )}
                      >
                        <span className="flex min-w-0 flex-1 flex-col">
                          <span className="font-semibold leading-snug">{r.title}</span>
                          {r.subtitle && <span className="truncate text-ink-2 text-sm">{r.subtitle}</span>}
                        </span>
                        <CornerDownLeft
                          aria-hidden="true"
                          className="invisible size-4 shrink-0 text-ink-2 group-data-focused:visible"
                        />
                      </ListBoxItem>
                    ))}
                  </ListBoxSection>
                ))}
            </ListBox>
            {failedSources > 0 && count > 0 && (
              <p className="px-5 pb-3 text-ink-2 text-sm">{uiStrings.searchFailed(failedSources)}</p>
            )}
          </Autocomplete>
        </AriaDialog>
      </Modal>
    </ModalOverlay>
  );
}

function EmptyResults({ query, status, failed }: { query: string; status: SearchStatus; failed: number }) {
  if (query === "" || status === "idle")
    return <p className="px-3 py-6 text-center text-ink-2 text-sm">{uiStrings.searchIdle}</p>;
  if (status !== "done") return <p className="px-3 py-6 text-center text-ink-2 text-sm">{uiStrings.searchLoading}</p>;
  return (
    <div className="flex flex-col items-center gap-2 px-3 py-6 text-center">
      <SearchX aria-hidden="true" className="size-6 text-ink-2" />
      <p className="font-semibold">{uiStrings.searchEmpty(query)}</p>
      <p className="text-ink-2 text-sm">{failed > 0 ? uiStrings.searchFailed(failed) : uiStrings.searchEmptyHint}</p>
    </div>
  );
}
