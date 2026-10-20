import { screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import {
  type AppChrome,
  AppChromeContext,
  Button,
  DashboardCell,
  DashboardGrid,
  ListPage,
  MasterDetail,
  PageHeader,
  ReaderLayout,
  SessionLayout,
} from "../src/index.js";
import { renderDe } from "./render.js";

function fakeChrome() {
  const leave = vi.fn();
  const chrome: AppChrome = { enterSession: vi.fn(() => leave), goBack: vi.fn() };
  const Wrapper = ({ children }: { children: ReactNode }) => (
    <AppChromeContext.Provider value={chrome}>{children}</AppChromeContext.Provider>
  );
  return { chrome, leave, Wrapper };
}

describe("PageHeader and ListPage", () => {
  it("renders an h1 with lead, meta and actions; back goes through the shell", async () => {
    const { chrome, Wrapper } = fakeChrome();
    const { user } = renderDe(
      <Wrapper>
        <ListPage
          title="Kurs"
          lead="Zehn Kapitel pro Niveau."
          meta="B2"
          back={{ href: "/" }}
          actions={<Button>Weiterlernen</Button>}
          toolbar={<span>Filter</span>}
        >
          <p>Liste</p>
        </ListPage>
      </Wrapper>,
    );
    expect(screen.getByRole("heading", { level: 1, name: "Kurs" })).toBeInTheDocument();
    expect(screen.getByText("Zehn Kapitel pro Niveau.")).toBeInTheDocument();
    expect(screen.getByText("Filter")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Zurück" }));
    expect(chrome.goBack).toHaveBeenCalledWith("/");
  });

  it("takes a lower heading level for panes and the gallery", () => {
    renderDe(<PageHeader title="Kapitel 3" level={3} back={{ href: "/kurs", label: "Alle Kapitel" }} />);
    expect(screen.getByRole("heading", { level: 3, name: "Kapitel 3" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Alle Kapitel" })).toBeInTheDocument();
  });
});

describe("MasterDetail", () => {
  it("shows the list alone on phones until something is selected, then the detail alone", () => {
    const { rerender } = renderDe(
      <MasterDetail
        masterLabel="Artikel"
        detailLabel="Artikel lesen"
        master={<p>Liste</p>}
        placeholder={<p>Wähle</p>}
      />,
    );
    const master = screen.getByRole("region", { name: "Artikel" });
    const detail = screen.getByRole("region", { name: "Artikel lesen" });
    expect(master.className).not.toContain("hidden");
    expect(detail.className).toContain("hidden md:block");
    expect(screen.getByText("Wähle")).toBeInTheDocument();

    rerender(
      <MasterDetail masterLabel="Artikel" detailLabel="Artikel lesen" master={<p>Liste</p>} detail={<p>Text</p>} />,
    );
    expect(screen.getByRole("region", { name: "Artikel" }).className).toContain("hidden md:block");
    expect(screen.getByRole("region", { name: "Artikel lesen" }).className).not.toContain("hidden");
    expect(screen.getByText("Text")).toBeInTheDocument();
  });
});

describe("ReaderLayout", () => {
  it("sets the German text in the reading style, at most 68 characters wide, with its source", () => {
    renderDe(
      <ReaderLayout
        title="Die Bibliothek öffnet länger"
        footer="Quelle: Klexikon, CC BY-SA 4.0"
        aside={<p>Glossar</p>}
        asideLabel="Glossar"
      >
        <p>Ab Montag hat die Stadtbibliothek länger geöffnet.</p>
      </ReaderLayout>,
    );
    expect(screen.getByRole("article")).toBeInTheDocument();
    const text = screen.getByText(/Ab Montag/).parentElement as HTMLElement;
    expect(text).toHaveAttribute("lang", "de");
    expect(text.className).toContain("type-reading");
    expect(text.className).toContain("max-w-reader");
    expect(screen.getByRole("contentinfo")).toHaveTextContent("Klexikon");
    expect(screen.getByRole("complementary", { name: "Glossar" })).toBeInTheDocument();
  });
});

describe("SessionLayout", () => {
  it("hides the app chrome while mounted and shows progress and Beenden", async () => {
    const { chrome, leave, Wrapper } = fakeChrome();
    const { user, unmount } = renderDe(
      <Wrapper>
        <SessionLayout
          title="Konjunktiv II"
          progress={{ value: 3, max: 10, label: "3 von 10" }}
          exitHref="/ueben"
          footer={<Button>Prüfen</Button>}
        >
          <p>Aufgabe</p>
        </SessionLayout>
      </Wrapper>,
    );
    expect(chrome.enterSession).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("heading", { level: 1, name: "Konjunktiv II" })).toBeInTheDocument();
    expect(screen.getByRole("progressbar", { name: "Fortschritt" })).toHaveAttribute("aria-valuetext", "3 von 10");
    await user.click(screen.getByRole("button", { name: "Beenden" }));
    expect(chrome.goBack).toHaveBeenCalledWith("/ueben");
    unmount();
    expect(leave).toHaveBeenCalled();
  });

  it("uses onExit when given and can stay inside the chrome (gallery)", async () => {
    const { chrome, Wrapper } = fakeChrome();
    const onExit = vi.fn();
    const { user } = renderDe(
      <Wrapper>
        <SessionLayout title="Runde" onExit={onExit} hideAppChrome={false} level={3}>
          <p>Aufgabe</p>
        </SessionLayout>
      </Wrapper>,
    );
    expect(chrome.enterSession).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Beenden" }));
    expect(onExit).toHaveBeenCalled();
    expect(chrome.goBack).not.toHaveBeenCalled();
  });
});

describe("DashboardGrid", () => {
  it("lays cells out in 1, 2 and 3 columns; cells can span", () => {
    renderDe(
      <DashboardGrid data-testid="grid">
        <DashboardCell span={2}>A</DashboardCell>
        <DashboardCell span="full">B</DashboardCell>
        <DashboardCell>C</DashboardCell>
      </DashboardGrid>,
    );
    expect(screen.getByTestId("grid").className).toContain("md:grid-cols-2 xl:grid-cols-3");
    expect(screen.getByText("A").className).toContain("md:col-span-2");
    expect(screen.getByText("B").className).toContain("xl:col-span-3");
    expect(screen.getByText("C").className).not.toContain("col-span");
  });
});
