// The search dialog with its state. Loaded on the first ⌘K or press of the search button (see Shell.tsx), so its
// code (React Aria's autocomplete, list box and modal) is not part of the initial bundle.

import { SearchDialog, type SearchResult } from "@dt/ui";
import type { ShellNav } from "./ia.js";
import type { SearchSource } from "./search.js";
import { useGlobalSearch } from "./useGlobalSearch.js";

export interface GlobalSearchProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  sources: readonly SearchSource[];
  pages: ShellNav;
  onSelect: (result: SearchResult) => void;
}

export default function GlobalSearch({ isOpen, onOpenChange, sources, pages, onSelect }: GlobalSearchProps) {
  const search = useGlobalSearch(sources, pages);
  return (
    <SearchDialog
      isOpen={isOpen}
      onOpenChange={(open) => {
        if (!open) search.setQuery("");
        onOpenChange(open);
      }}
      query={search.query}
      onQueryChange={search.setQuery}
      groups={search.groups}
      status={search.status}
      failedSources={search.failed}
      onSelect={(result) => {
        search.setQuery("");
        onSelect(result);
      }}
    />
  );
}
