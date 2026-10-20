// Route-change focus management: after a navigation, focus goes to the new page's h1 (screen readers announce
// it, and the next Tab continues on the new page instead of in the old nav) and the document title follows it.

import { useRouter } from "@tanstack/react-router";
import { useEffect } from "react";

export const APP_NAME = "Deutsch-Trainer";
export const MAIN_ID = "main";

/** "Kurs – Deutsch-Trainer"; just the app name on Heute and when the page has no heading. */
export function pageTitle(heading: string | null | undefined): string {
  const text = heading?.replace(/\s+/g, " ").trim();
  return text && text !== "Heute" ? `${text} – ${APP_NAME}` : APP_NAME;
}

/** An overlay that will hand focus back to its trigger when it closes; wait for it before moving focus. */
const OVERLAY = '[aria-modal="true"], [role="menu"]';

/**
 * Waits (up to `timeoutMs`) until the page heading exists and no overlay is open, then sets the title and, when
 * `focus` is true, focuses the heading without scrolling. Returns a cancel function.
 */
export function focusPageHeading({ focus = true, timeoutMs = 3000 } = {}): () => void {
  const start = performance.now();
  let frame = 0;
  const tick = () => {
    const heading = document.getElementById(MAIN_ID)?.querySelector("h1");
    const overlay = document.querySelector(OVERLAY);
    if (heading && !overlay) {
      document.title = pageTitle(heading.textContent);
      if (focus) {
        if (!heading.hasAttribute("tabindex")) heading.setAttribute("tabindex", "-1");
        heading.focus({ preventScroll: true });
      }
      return;
    }
    if (performance.now() - start < timeoutMs) frame = requestAnimationFrame(tick);
  };
  frame = requestAnimationFrame(tick);
  return () => cancelAnimationFrame(frame);
}

/** Focuses the h1 after every change of path (not on the first load, not on search or hash changes). */
export function useRouteFocus(): void {
  const router = useRouter();
  useEffect(() => {
    let cancel = focusPageHeading({ focus: false });
    const unsubscribe = router.subscribe("onRendered", (event) => {
      cancel();
      cancel = focusPageHeading({ focus: Boolean(event.fromLocation) && event.pathChanged });
    });
    return () => {
      cancel();
      unsubscribe();
    };
  }, [router]);
}
