import type { LearningEvent } from "@dt/core";
import { describe, expect, it } from "vitest";
import { MemoryBackupService, MemoryProgressStore, createStubNativeBridge } from "../src/index.js";

describe("Platform stubs and in-memory services", () => {
  it("StubNativeBridge stores saved files and external URLs", async () => {
    const bridge = createStubNativeBridge();
    expect(bridge.canFetchCrossOrigin("https://example.com")).toBe(false);

    await bridge.openExternal("https://youtube.com/watch?v=123");
    expect(bridge.openedUrls).toContain("https://youtube.com/watch?v=123");

    const blob = new Blob(["test"], { type: "text/plain" });
    await bridge.saveFile("test.txt", blob);
    expect(bridge.savedFiles.has("test.txt")).toBe(true);

    await bridge.secureStore.set("api_key", "secret-123");
    expect(await bridge.secureStore.get("api_key")).toBe("secret-123");
    await bridge.secureStore.remove("api_key");
    expect(await bridge.secureStore.get("api_key")).toBeNull();
  });

  it("MemoryProgressStore appends, queries, and updates state", async () => {
    const store = new MemoryProgressStore();
    const event: LearningEvent = {
      id: "ev1",
      ts: 1000,
      feature: "ueben",
      skill: "grammatik",
      topicId: "passiv",
      outcome: { verdict: "correct", score: 1.0 },
    };

    let stateUpdated = false;
    const unsub = store.subscribe((_s) => {
      stateUpdated = true;
    });

    await store.append(event);
    expect(stateUpdated).toBe(true);

    const queried = await store.query({ feature: "ueben" });
    expect(queried.length).toBe(1);

    const state = await store.state();
    expect(state.skills.grammatik.n).toBe(1);
    expect(state.ratings.passiv?.n).toBe(1);

    unsub();
  });

  it("MemoryBackupService creates and restores backups", async () => {
    const store = new MemoryProgressStore();
    const event: LearningEvent = {
      id: "ev1",
      ts: 1000,
      feature: "ueben",
      skill: "grammatik",
      outcome: { verdict: "correct", score: 1.0 },
    };
    await store.append(event);

    const backupService = new MemoryBackupService(store);
    const blob = await backupService.create({
      includeKeys: false,
      includeMedia: false,
    });
    expect(blob.size).toBeGreaterThan(0);
    expect(await backupService.lastBackupAt()).not.toBeNull();

    const newStore = new MemoryProgressStore();
    const newBackupService = new MemoryBackupService(newStore);
    const file = new File([blob], "backup.json", { type: "application/json" });

    const result = await newBackupService.restore(file, "merge");
    expect(result.events).toBe(1);

    const events = await newStore.query({});
    expect(events.length).toBe(1);
  });
});
