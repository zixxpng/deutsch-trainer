// Root route. Feature routes attach to it (getParentRoute: () => rootRoute) and features/registry.ts builds the tree.
// The nav comes through router context, so this file never imports the registry.

import { Link, Outlet, createRootRouteWithContext } from "@tanstack/react-router";
import { PlaceholderPage } from "../app/PlaceholderPage.js";
import { Shell } from "../app/Shell.js";
import type { NavGroups } from "../app/nav.js";

export interface RouterContext {
  nav: NavGroups;
}

function RootLayout() {
  const { nav } = rootRoute.useRouteContext();
  return (
    <Shell nav={nav}>
      <Outlet />
    </Shell>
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
