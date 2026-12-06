import type { Filters, Metadata } from "@service-pulse/contracts";
import { useCallback, useMemo, useRef, useSyncExternalStore } from "react";
import type { UpdateFilters } from "@/types/dashboard";
import {
  parseFilterSearch,
  SEARCH_DEBOUNCE_MS,
  writeFilterSearch,
} from "@/utils/dashboard-filters";

const filtersChanged = "service-pulse:filters-changed";
const readLocationSearch = () => window.location.search;

export function useDashboardFilters(metadata: Metadata) {
  const lastSearchEdit = useRef<number | null>(null);
  const subscribe = useCallback((notify: () => void) => {
    function onPopState() {
      lastSearchEdit.current = null;
      notify();
    }
    window.addEventListener("popstate", onPopState);
    window.addEventListener(filtersChanged, notify);
    return () => {
      window.removeEventListener("popstate", onPopState);
      window.removeEventListener(filtersChanged, notify);
    };
  }, []);

  const search = useSyncExternalStore(subscribe, readLocationSearch);
  const filters = useMemo(
    () => parseFilterSearch(search, metadata),
    [search, metadata],
  );

  const setFilters: UpdateFilters = useCallback(
    (changes: Partial<Filters>) => {
      const url = new URL(window.location.href);
      const next = { ...parseFilterSearch(url.search, metadata), ...changes };
      const keys = Object.keys(changes);
      const editingSearch = keys.length === 1 && keys[0] === "search";
      if (!editingSearch) lastSearchEdit.current = null;

      writeFilterSearch(url, next, metadata);
      if (url.href === window.location.href) return;

      const now = performance.now();
      const replace =
        editingSearch &&
        lastSearchEdit.current !== null &&
        now - lastSearchEdit.current < SEARCH_DEBOUNCE_MS;
      lastSearchEdit.current = editingSearch ? now : null;
      if (replace) window.history.replaceState(window.history.state, "", url);
      else window.history.pushState(window.history.state, "", url);
      window.dispatchEvent(new Event(filtersChanged));
    },
    [metadata],
  );

  return { filters, setFilters };
}
