import type { BuildTarget, NativeBridge } from "@dt/core";
import { describe, expect, it } from "vitest";

const TARGETS: BuildTarget[] = ["app-desktop", "app-android", "web", "single-file", "claude-artifact"];

/**
 * Behaviour every NativeBridge must have that can be checked without network or a user.
 * fetch is covered by each implementation's own tests with recorded responses (WS-09).
 */
export function describeNativeBridgeContract(name: string, create: () => NativeBridge | Promise<NativeBridge>): void {
  describe(`NativeBridge contract: ${name}`, () => {
    it("names a known build target", async () => {
      const bridge = await create();
      expect(TARGETS).toContain(bridge.target);
    });

    it("offers a backup folder only in the apps", async () => {
      const bridge = await create();
      const isApp = bridge.target === "app-desktop" || bridge.target === "app-android";
      expect(bridge.backupFolder !== undefined).toBe(isApp);
    });

    it("answers canFetchCrossOrigin with a boolean", async () => {
      const bridge = await create();
      expect(typeof bridge.canFetchCrossOrigin("https://de.wikipedia.org/wiki/Fahrrad")).toBe("boolean");
    });

    it("secure store: missing keys are null, values can be set, replaced and removed", async () => {
      const { secureStore } = await create();
      expect(await secureStore.get("contract-test-key")).toBeNull();
      await secureStore.set("contract-test-key", "first");
      await secureStore.set("contract-test-key", "second");
      expect(await secureStore.get("contract-test-key")).toBe("second");
      await secureStore.remove("contract-test-key");
      expect(await secureStore.get("contract-test-key")).toBeNull();
    });
  });
}
