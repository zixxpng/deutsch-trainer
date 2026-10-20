import { useCallback, useSyncExternalStore } from "react";

/** Desktop layout with the rail: the `lg` breakpoint of the tokens (64rem = 1024 px). */
export const DESKTOP_QUERY = "(min-width: 64rem)";

/** Live result of a media query; read synchronously on the first render, so the right chrome paints at once. */
export function useMediaQuery(query: string): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const list = window.matchMedia(query);
      list.addEventListener("change", onChange);
      return () => list.removeEventListener("change", onChange);
    },
    [query],
  );
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => false,
  );
}
