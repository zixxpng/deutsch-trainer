import { act, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { InstallCard, OfflineBadge, ToastRegion, createToastQueue, showToast } from "../src/index.js";
import { renderDe } from "./render.js";

describe("OfflineBadge", () => {
  it("is a status region that says offline only while offline", () => {
    const { rerender } = renderDe(<OfflineBadge offline={false} />);
    const status = screen.getByRole("status");
    expect(status).toBeEmptyDOMElement();
    rerender(<OfflineBadge offline />);
    expect(screen.getByRole("status")).toHaveTextContent(/Offline.*Du bist offline/);
  });
});

describe("InstallCard", () => {
  it("offers to install when the browser can, explains the share menu on iOS, and hides otherwise", async () => {
    const onInstall = vi.fn();
    const { user, rerender, container } = renderDe(<InstallCard state="available" onInstall={onInstall} />);
    expect(screen.getByRole("heading", { level: 2, name: "App installieren" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Installieren" }));
    expect(onInstall).toHaveBeenCalled();

    rerender(<InstallCard state="ios" onInstall={onInstall} level={3} />);
    expect(screen.getByRole("heading", { level: 3, name: "Zum Home-Bildschirm hinzufügen" })).toBeInTheDocument();
    expect(screen.getByText(/„Teilen“/)).toBeInTheDocument();
    expect(screen.queryByRole("button")).toBeNull();

    rerender(<InstallCard state="installed" onInstall={onInstall} />);
    expect(screen.getByRole("region", { name: "Als App installiert" })).toBeInTheDocument();

    rerender(<InstallCard state="unavailable" onInstall={onInstall} />);
    expect(container).toBeEmptyDOMElement();
  });
});

describe("Toast action", () => {
  it("shows one action button that runs and closes the toast", async () => {
    const queue = createToastQueue();
    const onAction = vi.fn();
    const { user } = renderDe(<ToastRegion queue={queue} />);
    act(() => {
      showToast({ title: "Neue Version verfügbar", action: { label: "Neu laden", onAction } }, { timeout: 0, queue });
    });
    await user.click(await screen.findByRole("button", { name: "Neu laden" }));
    expect(onAction).toHaveBeenCalledTimes(1);
    expect(queue.visibleToasts).toHaveLength(0);
  });
});
