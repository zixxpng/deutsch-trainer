// Root route. Feature routes attach to it (getParentRoute: () => rootRoute) and features/registry.ts builds the tree.
// The nav comes through router context, so this file never imports the registry.

import { Link, Outlet, createRootRouteWithContext, useRouter } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { I18nProvider, RouterProvider } from "react-aria-components";
import { PlaceholderPage } from "../app/PlaceholderPage.js";
import { Shell } from "../app/Shell.js";
import { isAppHref, resolveHref } from "../app/links.js";
import type { NavGroups } from "../app/nav.js";
import type { SearchSource } from "../app/search.js";

export interface RouterContext {
  nav: NavGroups;
  /** Every feature's FeatureManifest.search, for the global search (⌘K). */
  search: SearchSource[];
}

/**
 * React Aria providers for every page: German locale for built-in strings and number formats ("60 %"), and the
 * router, so `href` on @dt/ui links and list rows navigates without a reload (hash URLs in the single file).
 * Absolute URLs (`Link isExternal`) bypass the router and keep their href.
 */
function AriaProviders({ children }: { children: ReactNode }) {
  const router = useRouter();
  return (
    <I18nProvider locale="de-DE">
      <RouterProvider
        navigate={(to) => {
          // External links never get here (React Aria opens other origins natively); guard anyway.
          if (isAppHref(to)) void router.navigate({ to });
          else window.location.assign(to);
        }}
        useHref={(to) =>
          resolveHref(to, (path) => router.history.createHref(router.buildLocation({ to: path }).publicHref))
        }
      >
        {children}
      </RouterProvider>
    </I18nProvider>
  );
}

function RootLayout() {
  const { nav, search } = rootRoute.useRouteContext();
  return (
    <AriaProviders>
      <Shell nav={nav} search={search}>
        <Outlet />
      </Shell>
    </AriaProviders>
  );
}

function NotFound() {
  return (
    <PlaceholderPage title="Seite nicht gefunden" lead="Diese Adresse gibt es im Deutsch-Trainer nicht.">
      <Link to="/" className="underline underline-offset-4">
        Zurück zu Heute
      </Link>
    </PlaceholderPage>
  );
}

export const rootRoute = createRootRouteWithContext<RouterContext>()({
  component: RootLayout,
  notFoundComponent: NotFound,
});
