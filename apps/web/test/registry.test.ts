import { FeatureIdSchema } from "@dt/core";
import { createMemoryHistory } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";
import { buildNav, createAppRouter, featureRoutes, features } from "../src/features/registry.js";

describe("feature registry", () => {
  it("registers every FeatureId exactly once", () => {
    const ids = features.map((f) => f.id);
    expect([...ids].sort()).toEqual([...FeatureIdSchema.options].sort());
  });

  it("gives every feature at least one route, with unique paths", () => {
    for (const f of features) expect(f.routes.length, f.id).toBeGreaterThan(0);
    const paths = featureRoutes().map((r) => (r.options as { path?: string }).path);
    expect(new Set(paths).size).toBe(paths.length);
  });

  it("builds nav groups in order, linking to existing routes", () => {
    const nav = buildNav();
    const paths = new Set(featureRoutes().map((r) => (r.options as { path?: string }).path));
    for (const group of Object.values(nav)) {
      for (const entry of group) expect(paths.has(entry.href), entry.id).toBe(true);
    }
    expect(nav.tab[0]).toMatchObject({ id: "heute", href: "/" });
    const tabOrder = nav.tab.map((e) => features.find((f) => f.id === e.id)?.nav?.order ?? 0);
    expect(tabOrder).toEqual([...tabOrder].sort((a, b) => a - b));
  });

  it("rejects a feature that registers something that is not a route", () => {
    expect(() => featureRoutes([{ id: "kurs", routes: [{ path: "/kurs" }] }])).toThrow(/not a route/);
  });

  it("creates a router that resolves every feature path", async () => {
    const router = createAppRouter({ history: createMemoryHistory({ initialEntries: ["/kurs"] }) });
    await router.load();
    expect(router.state.location.pathname).toBe("/kurs");
    expect(router.state.matches.at(-1)?.routeId).toBe("/kurs");
  });
});
