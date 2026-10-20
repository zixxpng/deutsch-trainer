import { screen, within } from "@testing-library/react";
import { Layers } from "lucide-react";
import { describe, expect, it } from "vitest";
import {
  ArticleTag,
  Bars,
  Button,
  EmptyState,
  LevelBadge,
  Loading,
  ProgressBar,
  ProgressRing,
  Skeleton,
  Sparkline,
  StatTile,
  Tab,
  TabList,
  TabPanel,
  Tabs,
} from "../src/index.js";
import { renderDe } from "./render.js";

describe("Tabs", () => {
  it("switches panels with click and arrow keys", async () => {
    const { user } = renderDe(
      <Tabs>
        <TabList aria-label="Lesen">
          <Tab id="heute">Heute</Tab>
          <Tab id="archiv">Archiv</Tab>
        </TabList>
        <TabPanel id="heute">Artikel von heute</TabPanel>
        <TabPanel id="archiv">Ältere Artikel</TabPanel>
      </Tabs>,
    );
    expect(screen.getByRole("tablist", { name: "Lesen" })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Heute" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tabpanel")).toHaveTextContent("Artikel von heute");

    await user.click(screen.getByRole("tab", { name: "Archiv" }));
    expect(screen.getByRole("tabpanel")).toHaveTextContent("Ältere Artikel");

    await user.keyboard("{ArrowLeft}");
    expect(screen.getByRole("tab", { name: "Heute" })).toHaveAttribute("aria-selected", "true");
  });
});

describe("ProgressBar and ProgressRing", () => {
  it("exposes value, label and a German value text", () => {
    renderDe(<ProgressBar label="Tagesziel" value={3} maxValue={5} />);
    const bar = screen.getByRole("progressbar", { name: "Tagesziel" });
    expect(bar).toHaveAttribute("aria-valuenow", "3");
    expect(bar.getAttribute("aria-valuetext")).toMatch(/^60\s%$/); // Intl puts a no-break space before %
    expect(screen.getByText("60 %")).toBeInTheDocument();
  });

  it("supports a custom value label and the indeterminate state", () => {
    renderDe(
      <>
        <ProgressBar label="Runde" value={4} maxValue={10} valueLabel="4 von 10" />
        <ProgressBar aria-label="Import" isIndeterminate />
      </>,
    );
    expect(screen.getByRole("progressbar", { name: "Runde" })).toHaveAttribute("aria-valuetext", "4 von 10");
    expect(screen.getByRole("progressbar", { name: "Import" })).not.toHaveAttribute("aria-valuenow");
  });

  it("a small ProgressRing shows no value text (it does not fit) but keeps the value for screen readers", () => {
    renderDe(<ProgressRing aria-label="Tagesziel" value={60} size="sm" />);
    const ring = screen.getByRole("progressbar", { name: "Tagesziel" });
    expect(ring).toHaveTextContent("");
    expect(ring).toHaveAttribute("aria-valuenow", "60");
  });

  it("ProgressRing has a name and shows its value in the middle", () => {
    renderDe(<ProgressRing aria-label="Kapitel 3" value={0.25} minValue={0} maxValue={1} tone="ok" />);
    const ring = screen.getByRole("progressbar", { name: "Kapitel 3" });
    expect(ring).toHaveTextContent("25 %");
    expect(ring.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
  });
});

describe("Badges", () => {
  it("LevelBadge reads as 'Niveau B2' and is tinted by level", () => {
    renderDe(<LevelBadge level="B2" />);
    const badge = screen.getByText("B2");
    expect(badge).toHaveTextContent("Niveau B2");
    expect(badge.className).toContain("bg-hl-soft");
  });

  it("ArticleTag always shows the article text on its tint", () => {
    renderDe(<ArticleTag article="die" />);
    const tag = screen.getByText("die");
    expect(tag.className).toContain("bg-die");
    expect(tag.className).toContain("text-die-ink");
  });
});

describe("StatTile, EmptyState, Skeleton", () => {
  it("StatTile gives the trend a text alternative", () => {
    renderDe(<StatTile label="Tage in Folge" value={12} trend="up" hint="+2 seit Montag" />);
    expect(screen.getByText("12")).toBeInTheDocument();
    expect(screen.getByText("gestiegen")).toHaveClass("sr-only");
    expect(screen.getByText("Tage in Folge")).toBeInTheDocument();
  });

  it("EmptyState has a heading, text and one action", () => {
    renderDe(
      <EmptyState
        icon={<Layers />}
        title="Noch keine Karten"
        description="Importiere ein Anki-Deck oder starte mit den Grammatikkarten."
        action={<Button>Deck importieren</Button>}
      />,
    );
    expect(screen.getByRole("heading", { level: 2, name: "Noch keine Karten" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Deck importieren" })).toBeInTheDocument();
  });

  it("Loading marks the region busy with one status message, then shows the content", () => {
    const { rerender } = renderDe(
      <Loading isLoading skeleton={<Skeleton className="h-8" />}>
        Fertig
      </Loading>,
    );
    expect(screen.getByRole("status")).toHaveTextContent("Wird geladen …");
    expect(screen.getByRole("status").parentElement).toHaveAttribute("aria-busy", "true");
    rerender(
      <Loading isLoading={false} skeleton={<Skeleton />}>
        Fertig
      </Loading>,
    );
    expect(screen.getByText("Fertig")).toBeInTheDocument();
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  });
});

const days = [
  { label: "Mo", value: 12 },
  { label: "Di", value: 0 },
  { label: "Mi", value: 25 },
  { label: "Do", value: 18 },
];

describe("Bars", () => {
  it("is a named image with a table view of every value", () => {
    renderDe(<Bars title="Minuten pro Tag" data={days} />);
    expect(screen.getByRole("img", { name: "Minuten pro Tag" })).toBeInTheDocument();
    const table = screen.getByRole("table", { name: "Minuten pro Tag" });
    expect(within(table).getAllByRole("row")).toHaveLength(days.length + 1);
    expect(within(table).getByRole("rowheader", { name: "Mi" })).toBeInTheDocument();
    expect(within(table).getByText("25")).toBeInTheDocument();
  });

  it("draws one mark per day, a stub for zero, and labels only the highlighted bar", () => {
    const { container } = renderDe(<Bars title="Minuten" data={days} />);
    const svg = container.querySelector("svg");
    expect(svg?.querySelectorAll("path")).toHaveLength(3);
    expect(svg?.querySelectorAll("rect")).toHaveLength(1);
    expect(svg?.querySelectorAll("text")).toHaveLength(1);
    expect(svg?.querySelector("text")).toHaveTextContent("18");
  });

  it("shows the same tooltip for keyboard focus as for hover", async () => {
    const { user } = renderDe(<Bars title="Minuten" data={days} />);
    await user.tab();
    const chart = screen.getByRole("img", { name: "Minuten" });
    expect(chart).toHaveFocus();
    expect(chart).toHaveTextContent("Do");
    await user.keyboard("{ArrowLeft}");
    expect(chart).toHaveTextContent("Mi");
    await user.keyboard("{Home}");
    expect(chart).toHaveTextContent("Mo");
  });
});

describe("Sparkline", () => {
  it("is a named image with a table view and marks the latest point", () => {
    const { container } = renderDe(<Sparkline title="Wörter pro Woche" data={days} />);
    expect(screen.getByRole("img", { name: "Wörter pro Woche" })).toBeInTheDocument();
    expect(screen.getByRole("table", { name: "Wörter pro Woche" })).toBeInTheDocument();
    expect(container.querySelector("polyline")).not.toBeNull();
    expect(container.querySelectorAll("circle")).toHaveLength(1);
  });
});
