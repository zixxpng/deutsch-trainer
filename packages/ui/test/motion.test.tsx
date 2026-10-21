import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { act, fireEvent, screen } from "@testing-library/react";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FeedbackPanel, feedbackMotion } from "../src/components/FeedbackPanel.js";
import { List, ListItem } from "../src/components/ListItem.js";
import { Sheet } from "../src/components/Sheet.js";
import { DISMISS_MIN_FLICK, dragOffset, shouldDismiss } from "../src/motion/drag.js";
import { STAGGER_WINDOW_MS, resetStaggerKeys, shouldStagger } from "../src/motion/stagger.js";
import { renderDe } from "./render.js";

const base = readFileSync(resolve(import.meta.dirname, "../src/styles/base.css"), "utf8");
const tokens = readFileSync(resolve(import.meta.dirname, "../src/styles/tokens.css"), "utf8");

describe("reduced motion safety net (base.css)", () => {
  // Both the system setting and the comfort override must stop durations, delays and page transitions.
  const blocks = [
    base.slice(base.indexOf("@media (prefers-reduced-motion: reduce)")),
    base.slice(base.indexOf(':root[data-motion="reduce"] *,')),
  ];
  for (const [i, block] of blocks.entries()) {
    it(`zeroes durations and delays and removes view transitions (${i === 0 ? "system" : "data-motion"})`, () => {
      expect(block).toContain("animation-duration: 0.01ms !important");
      expect(block).toContain("animation-delay: 0s !important");
      expect(block).toContain("transition-duration: 0.01ms !important");
      expect(block).toContain("transition-delay: 0s !important");
      expect(block).toMatch(/::view-transition-new\(\*\)\s*\{\s*animation: none !important;/);
    });
  }

  it("builds the stagger delays from the duration tokens, so they are zero with reduced motion", () => {
    const stagger = tokens.slice(tokens.indexOf("@utility stagger"), tokens.indexOf("/* Visible focus"));
    const delays = [...stagger.matchAll(/animation-delay: ([^;]+);/g)].map((m) => m[1]);
    expect(delays.length).toBe(7);
    for (const d of delays) expect(d).toMatch(/var\(--transition-duration-fast\)/);
  });
});

describe("drag to dismiss", () => {
  it("closes when pulled past 30 % of the height or flicked down", () => {
    expect(shouldDismiss({ distance: 120, velocity: 0, height: 400 })).toBe(true);
    expect(shouldDismiss({ distance: 100, velocity: 0.1, height: 400 })).toBe(false);
    expect(shouldDismiss({ distance: DISMISS_MIN_FLICK, velocity: 0.8, height: 400 })).toBe(true);
    expect(shouldDismiss({ distance: 10, velocity: 2, height: 400 })).toBe(false);
    expect(shouldDismiss({ distance: -50, velocity: 2, height: 400 })).toBe(false);
  });

  it("follows the finger down and resists pulling up", () => {
    expect(dragOffset(80)).toBe(80);
    expect(dragOffset(-100)).toBe(-20);
  });

  function SheetHarness({ onOpenChange }: { onOpenChange: (open: boolean) => void }) {
    const [open, setOpen] = useState(true);
    return (
      <Sheet
        title="Filter"
        isOpen={open}
        onOpenChange={(o) => {
          setOpen(o);
          onOpenChange(o);
        }}
      >
        <p>Inhalt</p>
      </Sheet>
    );
  }

  const handle = () => document.querySelector<HTMLElement>("[data-sheet-handle]");
  const panel = () => screen.getByRole("dialog").closest<HTMLElement>(".rounded-t-xl");

  it("moves the sheet with the pointer and closes it after a long pull", () => {
    const onOpenChange = vi.fn();
    renderDe(<SheetHarness onOpenChange={onOpenChange} />);
    const h = handle();
    if (!h) throw new Error("no handle");
    Object.defineProperty(panel() ?? h, "offsetHeight", { value: 400 });
    fireEvent.pointerDown(h, { pointerId: 1, button: 0, clientY: 100 });
    fireEvent.pointerMove(h, { pointerId: 1, clientY: 180 });
    expect(panel()?.style.transform).toBe("translateY(80px)");
    fireEvent.pointerMove(h, { pointerId: 1, clientY: 260 });
    fireEvent.pointerUp(h, { pointerId: 1, clientY: 260 });
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("springs back after a short pull and stays open", () => {
    const onOpenChange = vi.fn();
    renderDe(<SheetHarness onOpenChange={onOpenChange} />);
    const h = handle();
    if (!h) throw new Error("no handle");
    Object.defineProperty(panel() ?? h, "offsetHeight", { value: 400 });
    fireEvent.pointerDown(h, { pointerId: 1, button: 0, clientY: 100, timeStamp: 0 });
    fireEvent.pointerMove(h, { pointerId: 1, clientY: 110 });
    fireEvent.pointerUp(h, { pointerId: 1, clientY: 110 });
    expect(onOpenChange).not.toHaveBeenCalled();
    expect(panel()?.style.transform).toBe("");
  });

  it("does not move with reduced motion but still closes on a long pull", () => {
    document.documentElement.dataset.motion = "reduce";
    const onOpenChange = vi.fn();
    renderDe(<SheetHarness onOpenChange={onOpenChange} />);
    const h = handle();
    if (!h) throw new Error("no handle");
    Object.defineProperty(panel() ?? h, "offsetHeight", { value: 400 });
    fireEvent.pointerDown(h, { pointerId: 1, button: 0, clientY: 100 });
    fireEvent.pointerMove(h, { pointerId: 1, clientY: 300 });
    expect(panel()?.style.transform).toBe("");
    fireEvent.pointerUp(h, { pointerId: 1, clientY: 300 });
    expect(onOpenChange).toHaveBeenCalledWith(false);
    delete document.documentElement.dataset.motion;
  });
});

describe("feedback micro-interactions", () => {
  it("pops for correct answers, nudges for wrong ones, rises for partial", () => {
    expect(feedbackMotion("correct")).toBe("pop");
    expect(feedbackMotion("acceptable")).toBe("pop");
    expect(feedbackMotion("wrong")).toBe("nudge");
    expect(feedbackMotion("partial")).toBe("rise");
  });

  it("puts the animation on the panel and its icon, gated by motion-safe", () => {
    const { container, rerender } = renderDe(<FeedbackPanel verdict="wrong" />);
    const panelEl = container.firstElementChild as HTMLElement;
    expect(panelEl.dataset.feedbackMotion).toBe("nudge");
    expect(panelEl.className).toContain("motion-safe:animate-nudge");
    rerender(<FeedbackPanel verdict="correct" />);
    expect(container.querySelector("svg")?.getAttribute("class")).toContain("motion-safe:animate-pop");
    rerender(<FeedbackPanel verdict="correct" animate={false} />);
    expect(container.innerHTML).not.toContain("animate-");
  });
});

describe("list stagger on first load only", () => {
  beforeEach(() => {
    resetStaggerKeys();
    vi.useFakeTimers();
  });
  afterEach(() => vi.useRealTimers());

  it("staggers once per key and stops after the window", () => {
    const rows = (
      <>
        <ListItem title="Eins" />
        <ListItem title="Zwei" />
      </>
    );
    const first = renderDe(<List stagger="kapitel">{rows}</List>);
    const list = () => first.container.querySelector("ul");
    expect(list()?.className).toContain("stagger");
    act(() => vi.advanceTimersByTime(STAGGER_WINDOW_MS));
    expect(list()?.className).not.toContain("stagger");
    first.unmount();

    const again = renderDe(<List stagger="kapitel">{rows}</List>);
    expect(again.container.querySelector("ul")?.className).not.toContain("stagger");
    expect(shouldStagger(true)).toBe(true);
    expect(shouldStagger(undefined)).toBe(false);
  });
});
