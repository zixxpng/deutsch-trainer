import { createMemoryHistory } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";
import {
  DEV_COMFORT_PATH,
  DEV_FEEDBACK_PATH,
  DEV_GALLERY_PATH,
  DEV_SESSION_PATH,
  devRoutes,
} from "../src/dev-ui/routes.js";
import { buildNav, createAppRouter } from "../src/features/registry.js";
import { flags } from "../src/flags.js";

describe("dev gallery route", () => {
  it("exists in the web build", () => {
    expect(flags.devGallery).toBe(true);
    expect(devRoutes.map((r) => (r.options as { path?: string }).path)).toEqual([
      DEV_GALLERY_PATH,
      DEV_SESSION_PATH,
      DEV_COMFORT_PATH,
      DEV_FEEDBACK_PATH,
    ]);
  });

  for (const path of [DEV_GALLERY_PATH, DEV_SESSION_PATH, DEV_FEEDBACK_PATH]) {
    it(`resolves ${path} but stays out of every nav group`, async () => {
      const router = createAppRouter({ history: createMemoryHistory({ initialEntries: [path] }) });
      await router.load();
      expect(router.state.matches.at(-1)?.routeId).toBe(path);
      const hrefs = Object.values(buildNav())
        .flat()
        .map((e) => e.href);
      expect(hrefs).not.toContain(path);
    });
  }
});
