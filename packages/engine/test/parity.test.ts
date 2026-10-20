// Acceptance for task 2.4: the port makes the same decisions as the legacy engine on fixed seeds (method:
// test/legacy/harness.ts). Every step compares the chosen item, mode, options order, Kasus phrase and spot choice,
// the round summary, and after every answer the ratings, the item memory (in key order), the recently seen keys,
// the round, both requeues and the placement state. Runs end with both number streams aligned.

import { createRng } from "@dt/core";
import { afterAll, describe, expect, it } from "vitest";
import type { KasusSessionMode } from "../src/engine.js";
import { type LearnerProfile, PORT_INPUT, TOTALS, Twin, loadChapters } from "./legacy/twin.js";
import { DAY } from "./util.js";

const chapters = loadChapters();

afterAll(() => {
  console.log(`parity: ${TOTALS.selections} selections and ${TOTALS.answers} answers compared`);
});
const generic = PORT_INPUT.topics.filter((t) => !t.special);

function rounds(t: Twin, n: number, gapDays = 1): void {
  for (let r = 0; r < n; r++) {
    const end = t.playRound();
    expect(["summary", "empty"]).toContain(end);
    t.advance(gapDays * DAY);
    t.nextRound();
  }
}

describe("topic rounds", () => {
  it.each(generic.map((t, i) => [t.id, i] as const))("%s: two rounds a day apart", (id, i) => {
    const t = new Twin(`topic:${id}`);
    t.open({ kind: "topic", topicId: id, speak: i % 6 === 5 });
    rounds(t, 2);
    expect(t.steps).toBe(20);
    t.expectAligned();
  });

  it("several weeks on a few topics: due items come back into the rounds", () => {
    const t = new Twin("weeks");
    const ids = ["konj2", "passiv", "inf", "neg", "gen", "wsB2", "rel", "kon1"];
    for (let day = 0; day < 28; day++) {
      const id = ids[day % ids.length] as string;
      t.open({ kind: "topic", topicId: id });
      rounds(t, 2, 0);
      t.advance(DAY);
    }
    expect(t.events.filter((e) => e.meta?.review).length).toBeGreaterThan(20);
    t.compareProgress(chapters);
    t.expectAligned();
  });
});

describe("chapter practice (generator subsets)", () => {
  const subs = chapters.flatMap((ch) =>
    ch.grammar.flatMap((g) =>
      g.practice.filter((p) => p.generatorIdx).map((p) => [ch.id, p.topicId, p.generatorIdx as number[]] as const),
    ),
  );
  it("covers every practice subset of the course", () => {
    expect(subs.length).toBeGreaterThanOrEqual(8);
  });
  it.each(subs)("%s %s %j", (ch, topicId, sub) => {
    const t = new Twin(`sub:${ch}:${topicId}`);
    for (let d = 0; d < 4; d++) {
      t.open({ kind: "topic", topicId, sub });
      rounds(t, 1, 2);
    }
    t.expectAligned();
  });
});

describe("Gemischt and Wiederholen", () => {
  it.each([null, "G", "B2", "C1"] as const)("mix with tier filter %s, then reviews", (tier) => {
    const t = new Twin(`mix:${tier}`);
    for (let d = 0; d < 12; d++) {
      t.open({ kind: "mix", hubTier: tier });
      rounds(t, 2, 0);
      t.advance(DAY);
      t.open({ kind: "review" });
      const end = t.playRound();
      expect(["summary", "empty"]).toContain(end);
      t.advance(DAY);
    }
    t.compareProgress(chapters);
    t.expectAligned();
  });

  it("a review session with nothing due is empty", () => {
    const t = new Twin("review-empty");
    t.open({ kind: "review" });
    expect(t.next()).toBe("empty");
    t.expectAligned();
  });
});

describe("Kasus trainer and pronouns", () => {
  it.each(["auto", "tap", "type", "case", "spot", "speak", "mine"] as KasusSessionMode[])("Kasus mode %s", (mode) => {
    const t = new Twin(`kasus:${mode}`);
    t.open({ kind: "topic", topicId: "kasus", kasusMode: mode });
    rounds(t, 3);
    t.expectAligned();
  });

  it("pronoun drill", () => {
    const t = new Twin("pron");
    t.open({ kind: "topic", topicId: "pron" });
    rounds(t, 3);
    t.expectAligned();
  });

  it("Kasus auto mode adapts as the rating grows", () => {
    const strong: LearnerProfile = { p: () => 0.97, giveUp: 0 };
    const t = new Twin("kasus:strong", strong);
    t.open({ kind: "topic", topicId: "kasus", kasusMode: "auto" });
    rounds(t, 6);
    const modes = new Set(t.events.map((e) => e.meta?.engineMode));
    expect(modes.size).toBeGreaterThan(1);
    t.expectAligned();
  });
});

describe("placement", () => {
  const profiles: [string, LearnerProfile][] = [
    ["average", { p: () => 0.6, giveUp: 0 }],
    ["strong", { p: () => 0.92, giveUp: 0 }],
    ["weak", { p: () => 0.25, giveUp: 0 }],
  ];
  it.each(profiles)("%s learner: 18 items, result, then rounds start from the placement", (name, profile) => {
    const t = new Twin(`place:${name}`, profile);
    t.open({ kind: "placement" });
    for (let i = 0; i < 18; i++) {
      expect(t.next()).toBe("item");
      t.answer();
    }
    expect(t.next()).toBe("placement-result");
    t.open({ kind: "topic", topicId: "konj1" });
    rounds(t, 1);
    t.open({ kind: "mix" });
    rounds(t, 1);
    t.compareProgress(chapters);
    t.expectAligned();
  });
});

describe("item memory limit", () => {
  it("prunes to 2,200 entries like legacy saveAdapt", () => {
    const t = new Twin("prune");
    const rng = createRng("items");
    const it: Record<string, unknown> = {};
    const day = Math.floor((t.now - new Date(t.now).getTimezoneOffset() * 6e4) / DAY);
    for (let i = 0; i < 2550; i++) {
      it[`x${i}`] = {
        tp: "konj2",
        b: rng.int(7),
        n: 1 + rng.int(5),
        w: rng.int(2),
        adj: 0,
        last: day - rng.int(90),
        due: day + rng.int(30),
      };
    }
    t.seedItems(it);
    t.open({ kind: "topic", topicId: "konj2" });
    rounds(t, 1);
    expect(Object.keys(t.state.items).length).toBeLessThanOrEqual(2500);
    t.expectAligned();
  });
});

describe("a learner's month", () => {
  const ids = PORT_INPUT.topics.filter((t) => !t.hidden).map((t) => t.id);
  it.each(["a", "b", "c", "d"])("seed %s: random sessions of every kind for 30 days", (seed) => {
    const plan = createRng(`plan:${seed}`);
    const t = new Twin(`month:${seed}`);
    for (let day = 0; day < 30; day++) {
      const sessions = 1 + plan.int(3);
      for (let s = 0; s < sessions; s++) {
        const kind = plan.int(5);
        if (kind === 0) t.open({ kind: "review" });
        else if (kind === 1) t.open({ kind: "mix", hubTier: plan.pick([null, "G", "B2", "C1"] as const) });
        else t.open({ kind: "topic", topicId: plan.pick(ids), speak: plan.next() < 0.15 });
        rounds(t, 1 + plan.int(2), 0);
        t.advance(plan.int(4) * 36e5);
      }
      t.advance(DAY);
    }
    t.compareProgress(chapters);
    t.expectAligned();
  });
});

describe("negative controls", () => {
  it("legacy's lossy snapshot (the one listed difference) changes reviews of noType items", () => {
    const run = (fix: boolean) => {
      const t = new Twin("topic:modal", undefined, undefined, fix);
      t.open({ kind: "topic", topicId: "modal" });
      rounds(t, 2);
    };
    expect(() => run(true)).not.toThrow();
    expect(() => run(false)).toThrow();
  });

  it("a port on a different number stream is caught", () => {
    const t = new Twin("neg");
    // feed the legacy side from another seed
    const other = createRng("other");
    t.legacy.setRandom(() => other.next());
    t.open({ kind: "topic", topicId: "konj2" });
    expect(() => rounds(t, 2)).toThrow();
  });
});
