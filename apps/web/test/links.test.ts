import { describe, expect, it } from "vitest";
import { isAppHref, resolveHref } from "../src/app/links.js";

describe("router hrefs", () => {
  const toApp = (p: string) => `#${p}`;

  it("routes app paths through the router", () => {
    expect(isAppHref("/kurs")).toBe(true);
    expect(isAppHref("kurs/3")).toBe(true);
    expect(resolveHref("/profil", toApp)).toBe("#/profil");
  });

  it("leaves absolute URLs, protocol-relative URLs and anchors untouched", () => {
    for (const href of [
      "https://github.com/zixxpng/deutsch-trainer/issues/new",
      "http://localhost:11434",
      "mailto:someone@example.org",
      "//example.org/x",
      "#main",
    ]) {
      expect(isAppHref(href), href).toBe(false);
      expect(resolveHref(href, toApp)).toBe(href);
    }
  });
});
