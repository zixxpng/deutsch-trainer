// The ported legacy Kasus tables (legacy/src/js/10-tables.js, legacy/src/data/kasus.js).

import { describe, expect, it } from "vitest";
import { adjectiveEnding, detCells, detFamily, detForm, isDeterminerForm, weakEnd } from "../src/german/kasus.js";

describe("Kasus tables", () => {
  it("lists every cell a determiner form can stand for", () => {
    expect(detCells("den").map((c) => `${c.case}${c.gender}`)).toEqual(["Am", "Dp"]);
    expect(detCells("einen").map((c) => `${c.case}${c.gender}`)).toEqual(["Am"]);
    expect(detCells("ein").map((c) => `${c.case}${c.gender}`)).toEqual(["Nm", "Nn", "An"]);
    expect(detCells("keine").map((c) => `${c.case}${c.gender}`)).toEqual(["Nf", "Np", "Af", "Ap"]);
    expect(detCells("euer").map((c) => c.family)).toEqual(["euer", "euer", "euer"]);
    expect(detCells("eure").length).toBeGreaterThan(0);
    expect(isDeterminerForm("tisch")).toBe(false);
    expect(detFamily("meinem")).toBe("mein");
  });

  it("builds forms for a family and a cell", () => {
    expect(detForm("kein", "A", "m")).toBe("keinen");
    expect(detForm("der", "D", "p")).toBe("den");
    expect(detForm("dies", "G", "f")).toBe("dieser");
    expect(detForm("euer", "N", "m")).toBe("euer");
    expect(detForm("nope", "N", "m")).toBeNull();
  });

  it("gives the adjective ending after der-words, ein-words and without article", () => {
    expect(weakEnd("N", "m")).toBe("e");
    expect(weakEnd("A", "m")).toBe("en");
    expect(weakEnd("A", "f")).toBe("e");
    expect(adjectiveEnding("der", "N", "m")).toEqual({ ending: "e", mode: "weak" });
    expect(adjectiveEnding("ein", "N", "m")).toEqual({ ending: "er", mode: "mixed" });
    expect(adjectiveEnding("ein", "A", "m")).toEqual({ ending: "en", mode: "weak" });
    expect(adjectiveEnding(null, "D", "f")).toEqual({ ending: "er", mode: "strong" });
    expect(adjectiveEnding(null, "G", "n")).toEqual({ ending: "en", mode: "strong" });
    expect(adjectiveEnding("viel", "N", "p")).toEqual({ ending: "e", mode: "strong" });
  });
});
