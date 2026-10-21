import { describe, expect, it } from "vitest";
import { pageTransitionTypes, supportsViewTransitions, tokenMs } from "../src/app/transitions.js";

describe("page transitions", () => {
  it("reads duration tokens in ms or s, with a fallback", () => {
    expect(tokenMs("180ms", 0)).toBe(180);
    expect(tokenMs(" .18s", 0)).toBe(180);
    expect(tokenMs("0ms", 99)).toBe(0);
    expect(tokenMs("", 180)).toBe(180);
  });

  it("detects the View Transitions API", () => {
    expect(supportsViewTransitions({ startViewTransition: () => {} } as unknown as Document)).toBe(true);
    expect(supportsViewTransitions({} as Document)).toBe(false);
  });

  it("animates only a change of page, never the first render", () => {
    expect(pageTransitionTypes({ pathChanged: true })).toBe(false);
    expect(pageTransitionTypes({ fromLocation: {}, pathChanged: true })).toEqual(["page"]);
    expect(pageTransitionTypes({ fromLocation: {}, pathChanged: false })).toBe(false);
  });
});
