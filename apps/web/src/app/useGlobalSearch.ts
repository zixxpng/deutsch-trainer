import type { SearchResultGroup, SearchStatus } from "@dt/ui";
import { useEffect, useMemo, useRef, useState } from "react";
import type { ShellNav } from "./ia.js";
import { MIN_QUERY_LENGTH, type SearchOutcome, type SearchSource, normalize, runSearch } from "./search.js";

/** Pause after the last key before the sources are asked. */
export const SEARCH_DEBOUNCE_MS = 150;

export interface GlobalSearch {
  query: string;
  setQuery: (q: string) => void;
  status: SearchStatus;
  groups: SearchResultGroup[];
  failed: number;
}

/** Turns a search outcome into the dialog's groups; result ids are unique across groups. */
export function toResultGroups(outcome: SearchOutcome): SearchResultGroup[] {
  return outcome.groups.map((g) => ({
    id: g.id,
    label: g.label,
    results: g.hits.map((h, i) => ({
      id: `${g.id}:${i}:${h.href}`,
      title: h.title,
      subtitle: h.subtitle,
      href: h.href,
    })),
  }));
}

/** Debounced search over every source; answers to an older query never replace a newer one. */
export function useGlobalSearch(sources: readonly SearchSource[], pages: ShellNav): GlobalSearch {
  const [query, setQuery] = useState("");
  const [outcome, setOutcome] = useState<SearchOutcome | null>(null);
  const latest = useRef(0);

  useEffect(() => {
    const id = ++latest.current;
    if (normalize(query).length < MIN_QUERY_LENGTH) {
      setOutcome(null);
      return;
    }
    const timer = setTimeout(() => {
      void runSearch(query, sources, { pages }).then((result) => {
        if (latest.current === id) setOutcome(result);
      });
    }, SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [query, sources, pages]);

  const tooShort = normalize(query).length < MIN_QUERY_LENGTH;
  const fresh = outcome !== null && outcome.query === query.trim();
  const status: SearchStatus = tooShort ? "idle" : fresh ? "done" : "loading";
  const groups = useMemo(() => (fresh && outcome ? toResultGroups(outcome) : []), [fresh, outcome]);
  return { query, setQuery, status, groups, failed: fresh && outcome ? outcome.failed.length : 0 };
}
