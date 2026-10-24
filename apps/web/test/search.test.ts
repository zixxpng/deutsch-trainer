import type { FeatureManifest, SearchHit } from "@dt/core";
import { describe, expect, it } from "vitest";
import { buildShellNav } from "../src/app/ia.js";
import { matchPages, normalize, runSearch, searchSources } from "../src/app/search.js";
import { toResultGroups } from "../src/app/useGlobalSearch.js";
import { buildNav, features } from "../src/features/registry.js";

const pages = buildShellNav(buildNav());

/** A fake feature with a search, as WS-02/05/07 will register them. */
function fake(id: FeatureManifest["id"], label: string, search: (q: string) => Promise<SearchHit[]>): FeatureManifest {
  return { id, nav: { label, icon: "BookOpen", order: 1, placement: "tab" }, routes: [], search };
}

const kurs = fake("kurs", "Kurs", async (q) =>
  q.toLowerCase().includes("konj")
    ? [
        { title: "Konjunktiv II", subtitle: "B2 · Kapitel 3", href: "/kurs/b2-3", kind: "chapter" },
        { title: "Konjunktiv II (doppelt)", href: "/kurs/b2-3", kind: "chapter" },
      ]
    : [],
);
const karten = fake("karteikarten", "Karteikarten", async () => [
  { title: "der Konjunktiv", href: "/karteikarten/deck-1#n2", kind: "card" },
]);

describe("global search", () => {
  it("only features with a search offer one; sources come from manifests that do", () => {
    // Grammatik (WS-02), Lesen (WS-05), Sprechen (WS-04) and Profil (WS-09) currently provide search.
    expect(searchSources(features).map((s) => s.id)).toEqual(["grammatik", "lesen", "sprechen", "profil"]);
    const sources = searchSources([kurs, { id: "heute", routes: [] }, karten]);
    expect(sources.map((s) => [s.id, s.label])).toEqual([
      ["kurs", "Kurs"],
      ["karteikarten", "Karteikarten"],
    ]);
  });

  it("normalises umlauts, ß and ae/oe/ue so learners without a German keyboard find things", () => {
    expect(normalize("Hören")).toBe(normalize("hoeren"));
    expect(normalize("Hören")).toBe(normalize("horen"));
    expect(normalize("Straße")).toBe(normalize("strasse"));
    expect(normalize("  Üben   und  ")).toBe("uben und");
  });

  it("finds the app's own pages by name, section or Profil", () => {
    expect(matchPages("karten", pages).map((h) => h.href)).toEqual(["/karteikarten"]);
    expect(matchPages("hoeren", pages)).toEqual([
      { title: "Hören", subtitle: "Bereich Medien", href: "/hoeren", kind: "page" },
    ]);
    expect(matchPages("medien", pages).map((h) => h.href)).toEqual(["/lesen", "/hoeren"]);
    expect(matchPages("feedback", pages)[0]).toMatchObject({ subtitle: "Profil" });
    expect(matchPages("", pages)).toEqual([]);
  });

  it("aggregates every source in parallel, drops duplicates and groups by feature", async () => {
    const out = await runSearch("Konj", searchSources([kurs, karten]), { pages });
    expect(out.failed).toEqual([]);
    expect(out.groups.map((g) => g.id)).toEqual(["kurs", "karteikarten"]);
    expect(out.groups[0]?.hits).toHaveLength(1);
    expect(toResultGroups(out)[1]?.results[0]).toMatchObject({
      title: "der Konjunktiv",
      href: "/karteikarten/deck-1#n2",
    });
  });

  it("puts the built-in pages first and limits each group", async () => {
    const many = fake("lesen", "Lesen", async () =>
      Array.from({ length: 20 }, (_, i) => ({ title: `Artikel ${i}`, href: `/lesen/${i}`, kind: "article" })),
    );
    const out = await runSearch("lesen", searchSources([many]), { pages, limit: 3 });
    expect(out.groups.map((g) => [g.id, g.hits.length])).toEqual([
      ["pages", 1],
      ["lesen", 3],
    ]);
  });

  it("reports failing, slow and malformed sources without failing the search", async () => {
    const broken = fake("lesen", "Lesen", async () => {
      throw new Error("offline");
    });
    const slow = fake("hoeren", "Hören", () => new Promise(() => {}));
    const odd = fake("sprechen", "Sprechen", async () => [{ title: 3 } as unknown as SearchHit]);
    const out = await runSearch("konj", searchSources([broken, slow, odd, kurs]), { timeoutMs: 30 });
    expect(out.failed).toEqual(["lesen", "hoeren"]);
    expect(out.groups.map((g) => g.id)).toEqual(["kurs"]);
  });

  it("asks nobody for queries shorter than two letters", async () => {
    let called = false;
    const spy = fake("kurs", "Kurs", async () => {
      called = true;
      return [];
    });
    expect(await runSearch(" k ", searchSources([spy]), { pages })).toEqual({ query: "k", groups: [], failed: [] });
    expect(called).toBe(false);
  });

  it("a search without hits anywhere returns no groups (the dialog shows its German empty state)", async () => {
    const out = await runSearch("xyzq", searchSources([kurs, karten]).slice(0, 1), { pages });
    expect(out.groups).toEqual([]);
  });
});
