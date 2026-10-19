import { describe, expect, it } from "vitest";
import { createUuid } from "../src/uuid.js";

describe("UUID v7 generator", () => {
  it("generates valid UUID format", () => {
    const id = createUuid();
    expect(id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
  });

  it("generates time-ordered UUIDs", async () => {
    const ids: string[] = [];
    for (let i = 0; i < 20; i++) {
      ids.push(createUuid());
    }

    // All should be unique
    const unique = new Set(ids);
    expect(unique.size).toBe(ids.length);

    // Lexicographically sorted should match generation order (time ordering)
    const sorted = [...ids].sort();
    expect(ids).toEqual(sorted);
  });
});
