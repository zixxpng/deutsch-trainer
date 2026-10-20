import { describe, expect, it } from "vitest";
import { countWords, formatRate, formatTime, insertAtCursor, uiStrings, upperOf } from "../src/index.js";

describe("countWords", () => {
  it.each([
    ["", 0],
    ["   ", 0],
    ["Hallo", 1],
    ["Liebe Frau Keller,\nvielen Dank!", 5],
    ["z. B. – das ist’s …", 4],
    ["E-Mail-Adresse 2026", 2],
    ["Straße, Größe, Übung", 3],
  ])("%j has %i words", (text, n) => {
    expect(countWords(text)).toBe(n);
  });
});

describe("formatTime", () => {
  it.each([
    [0, "0:00"],
    [5.9, "0:05"],
    [83, "1:23"],
    [3600 + 62, "1:01:02"],
    [-3, "0:00"],
    [Number.NaN, "0:00"],
  ])("%d s is %s", (s, text) => {
    expect(formatTime(s)).toBe(text);
  });
});

describe("strings", () => {
  it("formats rates and counts in German", () => {
    expect(formatRate(0.75)).toBe("0,75×");
    expect(uiStrings.words(1)).toBe("1 Wort");
    expect(uiStrings.words(2)).toBe("2 Wörter");
    expect(uiStrings.wordsMissing(1)).toBe("noch 1 Wort");
  });

  it("keeps ß in upper case", () => {
    expect(upperOf("ä")).toBe("Ä");
    expect(upperOf("ß")).toBe("ß");
  });
});

describe("insertAtCursor", () => {
  it("replaces the selection, moves the caret and fires input", () => {
    const input = document.createElement("input");
    document.body.append(input);
    input.value = "Fuss";
    input.setSelectionRange(2, 4);
    let fired = 0;
    input.addEventListener("input", () => fired++);
    insertAtCursor(input, "ß");
    expect(input.value).toBe("Fuß");
    expect(input.selectionStart).toBe(3);
    expect(fired).toBe(1);
    input.remove();
  });

  it("works in a textarea", () => {
    const area = document.createElement("textarea");
    area.value = "schon";
    area.setSelectionRange(2, 2);
    insertAtCursor(area, "ö");
    expect(area.value).toBe("scöhon");
  });
});
