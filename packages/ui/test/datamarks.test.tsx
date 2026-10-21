import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Figure, InProgressState, Meter, StepProgress, WeekStrip } from "../src/index.js";
import { renderDe } from "./render.js";

describe("design v2 data marks", () => {
  it("Figure shows value, unit and label; a missing value is a small grey dash", () => {
    const { container } = renderDe(
      <>
        <Figure value={4} unit="Aufgaben fällig" size="lead" />
        <Figure value="–" label="richtig" missing />
      </>,
    );
    expect(screen.getByText("4")).toHaveClass("type-figure");
    expect(screen.getByText("Aufgaben fällig")).toBeInTheDocument();
    expect(screen.getByText("–")).toHaveClass("text-base");
    expect(container.querySelector(".type-figure-sm")).toHaveClass("text-ink-2");
  });

  it("Meter draws the true ratio and no stub at zero or unmeasured", () => {
    const { container } = renderDe(
      <>
        <Meter value={40} />
        <Meter value={0} />
        <Meter value={null} />
      </>,
    );
    const meters = container.querySelectorAll("[aria-hidden=true]");
    expect(meters).toHaveLength(3);
    expect((meters[0]?.firstChild as HTMLElement).style.width).toBe("40%");
    expect(meters[1]?.childElementCount).toBe(0);
    expect(meters[2]?.childElementCount).toBe(0);
  });

  it("WeekStrip names every day with its value for screen readers and marks today", () => {
    renderDe(
      <WeekStrip
        title="Aufgaben an den letzten 7 Tagen"
        formatValue={(n) => `${n} Aufgaben`}
        days={[
          { short: "Mo", name: "Montag", value: 0 },
          { short: "Di", name: "Dienstag", value: 6, isToday: true },
        ]}
      />,
    );
    const list = screen.getByRole("list", { name: "Aufgaben an den letzten 7 Tagen" });
    expect(list).toHaveTextContent("Montag: 0 Aufgaben");
    expect(list).toHaveTextContent("Dienstag: 6 Aufgaben");
    expect(screen.getByText("Heute")).toHaveClass("bg-hl");
  });

  it("StepProgress is a progressbar with the counts in words", () => {
    renderDe(
      <StepProgress
        aria-label="Fortschritt"
        total={10}
        results={["ok", "wrong", "ok"]}
        valueLabel="3 von 10, 2 richtig"
      />,
    );
    const bar = screen.getByRole("progressbar", { name: "Fortschritt" });
    expect(bar).toHaveAttribute("aria-valuenow", "3");
    expect(bar).toHaveAttribute("aria-valuetext", "3 von 10, 2 richtig");
    expect(bar.children).toHaveLength(10);
  });

  it("InProgressState says what will be here and offers what works", () => {
    renderDe(<InProgressState description="Tägliche Artikel." action={<a href="/ueben/mix">Üben</a>} />);
    expect(screen.getByRole("heading", { level: 2, name: "Entsteht gerade" })).toBeInTheDocument();
    expect(screen.getByText("Tägliche Artikel.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Üben" })).toBeInTheDocument();
  });
});
