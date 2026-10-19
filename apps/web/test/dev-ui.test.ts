import { createMemoryHistory } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";
import { DEV_GALLERY_PATH, devRoutes } from "../src/dev-ui/routes.js";
import { buildNav, createAppRouter } from "../src/features/registry.js";
import { flags } from "../src/flags.js";

describe("dev gallery route", () => {
  it("exists in the web build", () => {
    expect(flags.devGallery).toBe(true);
    expect(devRoutes.map((r) => (r.options as { path?: string }).path)).toEqual([DEV_GALLERY_PATH]);
  });

  it("resolves /dev/ui but stays out of every nav group", async () => {
    const router = createAppRouter({ history: createMemoryHistory({ initialEntries: [DEV_GALLERY_PATH] }) });
    await router.load();
    expect(router.state.matches.at(-1)?.routeId).toBe(DEV_GALLERY_PATH);
    const hrefs = Object.values(buildNav())
      .flat()
      .map((e) => e.href);
    expect(hrefs).not.toContain(DEV_GALLERY_PATH);
  });
});
