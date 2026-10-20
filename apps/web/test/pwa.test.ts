import { describe, expect, it, vi } from "vitest";
import { type InstallEnvironment, createInstallStore, isIos } from "../src/app/install.js";
import { createUpdateController } from "../src/app/update.js";

describe("update prompts", () => {
  it("announces a new version once and never applies it by itself", () => {
    const notify = vi.fn();
    const c = createUpdateController(notify);
    c.needRefresh();
    c.needRefresh();
    expect(notify.mock.calls).toEqual([["update"]]);
  });

  it("holds every notice while a session screen is open and shows it when the session ends", () => {
    const notify = vi.fn();
    const c = createUpdateController(notify);
    c.setSessionActive(true);
    c.offlineReady();
    c.needRefresh();
    expect(notify).not.toHaveBeenCalled();
    c.setSessionActive(false);
    expect(notify.mock.calls).toEqual([["update"], ["offline-ready"]]);
  });
});

/** A fake window for the install store. */
function env(opts: { ua?: string; standalone?: boolean; touch?: number } = {}): InstallEnvironment {
  const target = new EventTarget() as InstallEnvironment;
  target.matchMedia = () => ({ matches: opts.standalone ?? false });
  target.navigator = {
    userAgent: opts.ua ?? "Mozilla/5.0 (X11; Linux x86_64) Chrome/140",
    maxTouchPoints: opts.touch ?? 0,
  };
  return target;
}

function installEvent(outcome: "accepted" | "dismissed") {
  const event = new Event("beforeinstallprompt", { cancelable: true }) as Event & {
    prompt: () => Promise<void>;
    userChoice: Promise<{ outcome: string }>;
  };
  event.prompt = vi.fn(async () => {});
  event.userChoice = Promise.resolve({ outcome });
  return event;
}

describe("install prompt", () => {
  it("keeps the browser's event for later and offers it once", async () => {
    const e = env();
    const store = createInstallStore(e);
    const changed = vi.fn();
    store.subscribe(changed);
    expect(store.getState()).toBe("unavailable");
    expect(await store.install()).toBe("unavailable");

    const event = installEvent("accepted");
    e.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
    expect(store.getState()).toBe("available");
    expect(changed).toHaveBeenCalled();

    expect(await store.install()).toBe("accepted");
    expect(event.prompt).toHaveBeenCalledTimes(1);
    expect(await store.install()).toBe("unavailable");

    e.dispatchEvent(new Event("appinstalled"));
    expect(store.getState()).toBe("installed");
  });

  it("knows iPhones and iPads need the share menu, and standalone means installed", () => {
    expect(createInstallStore(env({ ua: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)" })).getState()).toBe(
      "ios",
    );
    expect(isIos(env({ ua: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)", touch: 5 }))).toBe(true);
    expect(isIos(env({ ua: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)" }))).toBe(false);
    expect(createInstallStore(env({ standalone: true })).getState()).toBe("installed");
  });
});
