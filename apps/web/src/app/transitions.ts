// Page transitions (WS-01, task 1.4). Where the View Transitions API exists, the router wraps each navigation in
// document.startViewTransition (RouterProvider `defaultViewTransition` in main.tsx) and shell.css animates only the
// page content (`view-transition-name: page` on <main>): the old page fades out, the new one rises in, the chrome
// stays put. Elsewhere this hook plays a short fade on <main> instead. With reduced motion (system or the comfort
// setting) nothing moves: the CSS removes the view-transition animations and this fallback does not run.

import { useRouter } from "@tanstack/react-router";
import { useEffect } from "react";
import { MAIN_ID } from "./focus.js";

export function supportsViewTransitions(doc: Document = document): boolean {
  return typeof (doc as Document & { startViewTransition?: unknown }).startViewTransition === "function";
}

export function prefersReducedMotion(): boolean {
  return (
    document.documentElement.dataset.motion === "reduce" ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

/**
 * Which navigations get a view transition (RouterProvider `defaultViewTransition={{ types: pageTransitionTypes }}`):
 * only a change of page. The first render has nothing to transition from, and during a view transition the page
 * does not take taps, so animating it would only delay the first interaction; search and hash changes stay put.
 */
export function pageTransitionTypes(change: { fromLocation?: unknown; pathChanged: boolean }): string[] | false {
  return change.fromLocation !== undefined && change.pathChanged ? ["page"] : false;
}

/** A duration token in ms ("180ms" or ".18s" after minification). */
export function tokenMs(value: string, fallback: number): number {
  const match = /^([\d.]+)(ms|s)$/.exec(value.trim());
  if (!match) return fallback;
  return Number(match[1]) * (match[2] === "s" ? 1000 : 1);
}

/** The fallback fade for browsers without view transitions. */
export function usePageTransitions(): void {
  const router = useRouter();
  useEffect(() => {
    if (supportsViewTransitions()) return;
    return router.subscribe("onRendered", (event) => {
      if (!event.fromLocation || !event.pathChanged || prefersReducedMotion()) return;
      const main = document.getElementById(MAIN_ID);
      if (!main?.animate) return;
      const style = getComputedStyle(document.documentElement);
      main.animate([{ opacity: 0 }, { opacity: 1 }], {
        duration: tokenMs(style.getPropertyValue("--transition-duration-base"), 180),
        easing: style.getPropertyValue("--ease-out").trim() || "ease-out",
      });
    });
  }, [router]);
}
