// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import type { GradeResult, GradeTask } from "@dt/core";
import { type AppealEvent, gradeSync } from "@dt/grader";
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactElement } from "react";
import { I18nProvider } from "react-aria-components";
import { afterEach, describe, expect, it, vi } from "vitest";
import { GradeFeedback } from "./GradeFeedback.js";
import { ISSUE_URL, reportText, reportUrl } from "./report.js";

afterEach(() => cleanup());

const renderDe = (ui: ReactElement) => render(<I18nProvider locale="de-DE">{ui}</I18nProvider>);

const grade = (task: GradeTask, answer: string) => gradeSync(task, answer, { level: "A2", helperLang: "en" });

const kein: GradeTask = {
  type: "rewrite",
  exerciseId: "a1-rw-kein",
  source: "Ich trinke Kaffee.",
  instruction: "Verneine den Satz.",
  models: ["Ich trinke keinen Kaffee."],
};
const kleinen: GradeTask & { context: string } = {
  type: "exact",
  exerciseId: "a2-ex-kleinen-wohnung",
  accepted: ["kleinen"],
  lemmaHint: "klein",
  context: "Ich wohne in einer ___ Wohnung.",
};
const dass: GradeTask = {
  type: "rewrite",
  exerciseId: "b1-rw-dass",
  source: "Er kommt morgen.",
  instruction: "Beginne mit „Ich glaube, dass …“.",
  models: ["Ich glaube, dass er morgen kommt."],
};
const weil: GradeTask = {
  type: "rewrite",
  exerciseId: "a2-rw-weil",
  source: "Ich lerne Deutsch. Ich möchte in Wien studieren.",
  instruction: "Verbinde die Sätze mit „weil“.",
  models: ["Ich lerne Deutsch, weil ich in Wien studieren möchte."],
};
const heute: GradeTask = {
  type: "rewrite",
  exerciseId: "a2-rw-heute",
  source: "Ich gehe ins Kino.",
  instruction: "Beginne mit „Heute“.",
  models: ["Heute gehe ich ins Kino."],
};
const open: GradeTask = {
  type: "open",
  exerciseId: "demo.schreiben#1",
  question: "Lade Amina zu deiner Party ein.",
  rubricId: "message-a2",
  level: "A2",
  points: ["Party", "Uhrzeit", "Essen"],
};

describe("GradeFeedback: verdicts", () => {
  it("says a correct answer is right and offers nothing to fix", () => {
    const task: GradeTask = { ...kein };
    renderDe(
      <GradeFeedback
        result={grade(task, "Ich trinke keinen Kaffee.")}
        answer="Ich trinke keinen Kaffee."
        task={task}
      />,
    );
    expect(screen.getByText("Richtig.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Fehler/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Meine Antwort stimmt auch" })).not.toBeInTheDocument();
    expect(screen.queryByText(/Stelle zum Verbessern/)).not.toBeInTheDocument();
    expect(screen.queryByText("Warum?")).not.toBeInTheDocument();
  });

  it("never praises a wrong answer", () => {
    renderDe(<GradeFeedback result={grade(kleinen, "kleine")} answer="kleine" task={kleinen} />);
    expect(screen.getByText("Noch nicht.")).toBeInTheDocument();
    expect(screen.queryByText(/Richtig\./)).not.toBeInTheDocument();
  });

  it("keeps the shell's props as a drop-in for FeedbackPanel", () => {
    const result: GradeResult = { ...grade(kleinen, "kleine"), corrected: undefined };
    renderDe(
      <GradeFeedback
        result={result}
        answer="kleine"
        task={kleinen}
        title="Nicht ganz."
        solution="kleinen"
        explanation="Nach „einer“ steht die schwache Endung -en."
        actions={<button type="button">Weiter</button>}
      />,
    );
    expect(screen.getByText("Nicht ganz.")).toBeInTheDocument();
    expect(screen.getByText("kleinen")).toBeInTheDocument();
    expect(screen.getByText("Nach „einer“ steht die schwache Endung -en.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Weiter" })).toBeInTheDocument();
  });
});

describe("GradeFeedback: findings", () => {
  it("marks a typo as a minor finding with a dashed underline and the corrected word", async () => {
    const user = userEvent.setup();
    const answer = "Ich trinke keinen Kaffe.";
    renderDe(<GradeFeedback result={grade(kein, answer)} answer={answer} task={kein} />);
    const mark = screen.getByRole("button", { name: "Kleiner Fehler 1: Kaffe" });
    expect(mark).toHaveClass("decoration-dashed");
    expect(screen.getByText("1 Stelle zum Verbessern")).toBeInTheDocument();
    // the diff says what changed in words, not only in colour
    expect(screen.getByText(/Richtig ist: Ich trinke keinen Kaffee\./)).toHaveClass("sr-only");
    expect(screen.getByText(/Gestrichen: Kaffe\./)).toBeInTheDocument();
    expect(screen.getByText(/Neu: Kaffee\./)).toBeInTheDocument();

    await user.click(mark);
    const popover = await screen.findByRole("dialog");
    expect(within(popover).getByRole("heading", { name: "Rechtschreibung" })).toBeInTheDocument();
    expect(within(popover).getByText("Kleiner Tippfehler: richtig ist „Kaffee“.")).toBeInTheDocument();
    const helper = within(popover).getByText("Small typo: it is “Kaffee”.");
    expect(helper).toHaveAttribute("lang", "en");
  });

  it("marks an ending error as major, links the rule and explains why", async () => {
    const user = userEvent.setup();
    renderDe(<GradeFeedback result={grade(kleinen, "kleine")} answer="kleine" task={kleinen} />);
    const mark = screen.getByRole("button", { name: "Fehler 1: kleine" });
    expect(mark).toHaveClass("decoration-wavy");
    const list = screen.getByRole("list", { name: "1 Stelle zum Verbessern" });
    expect(within(list).getByText("Achte auf die Adjektivendung: „kleinen“.")).toBeInTheDocument();
    expect(within(list).getByRole("link", { name: "Regel ansehen" })).toHaveAttribute(
      "href",
      "/grammatik/adjektiv-endung",
    );
    // the changed ending is highlighted inside the corrected word
    expect(document.querySelector("ins mark")?.textContent).toBe("n");
    await user.click(screen.getByText("Warum?"));
    expect(screen.getByText(/Falsche Adjektivdeklination/)).toBeVisible();
  });

  it("opens a word-order finding by keyboard and returns focus on Escape", async () => {
    const user = userEvent.setup();
    const answer = "Ich glaube, dass er kommt morgen.";
    renderDe(
      <GradeFeedback result={grade(dass, answer)} answer={answer} task={dass} ruleHref={(id) => `/regeln/${id}`} />,
    );
    const mark = screen.getByRole("button", { name: "Fehler 1: kommt" });
    await user.tab();
    expect(mark).toHaveFocus();
    await user.keyboard("{Enter}");
    const popover = await screen.findByRole("dialog");
    expect(within(popover).getByText("Im Nebensatz steht das Verb am Ende.")).toBeInTheDocument();
    expect(within(popover).getByRole("link", { name: "Regel ansehen" })).toHaveAttribute("href", "/regeln/ws-verbende");
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    await waitFor(() => expect(mark).toHaveFocus());
  });

  it("shows a missing comma as an insertion point", () => {
    const answer = "Ich lerne Deutsch weil ich in Wien studieren möchte.";
    renderDe(<GradeFeedback result={grade(weil, answer)} answer={answer} task={weil} />);
    expect(
      screen.getByRole("button", { name: "Kleiner Fehler 1: hier fehlt etwas" }).querySelector("svg"),
    ).not.toBeNull();
    expect(screen.getByText(/Neu: ,\./)).toBeInTheDocument();
    expect(screen.queryByText(/Gestrichen/)).not.toBeInTheDocument();
  });

  it("shows a task finding (instruction not followed)", () => {
    const answer = "Ich gehe heute ins Kino.";
    renderDe(<GradeFeedback result={grade(heute, answer)} answer={answer} task={heute} />);
    expect(screen.getByRole("button", { name: "Fehler 1: Ich" })).toBeInTheDocument();
    expect(screen.getAllByText("Beginne den Satz mit „Heute“.").length).toBeGreaterThan(0);
  });

  it("merges overlapping findings into one mark with a popover for both", async () => {
    const user = userEvent.setup();
    const answer = "der neue Film";
    const result: GradeResult = {
      verdict: "wrong",
      score: 0.2,
      layer: "rules",
      errors: [
        {
          start: 0,
          end: 3,
          text: "der",
          tag: "KASUS.AKK_DAT",
          severity: "major",
          message: "Hier brauchst du den Akkusativ: „den“.",
        },
        {
          start: 4,
          end: 8,
          text: "neue",
          tag: "ENDUNG.ADJEKTIV",
          severity: "major",
          message: "Achte auf die Adjektivendung: „neuen“.",
        },
        { start: 0, end: 8, text: "der neue", tag: "GROSS_KLEIN", severity: "minor", message: "Klein." },
      ],
      corrected: "den neuen Film",
      confidence: 0.9,
      srsRating: 1,
    };
    renderDe(<GradeFeedback result={result} answer={answer} />);
    const mark = screen.getByRole("button", { name: "Fehler 1 und 2 und 3: der neue" });
    expect(screen.getByText("3 Stellen zum Verbessern")).toBeInTheDocument();
    await user.click(mark);
    const popover = await screen.findByRole("dialog");
    expect(within(popover).getByRole("heading", { name: "3 Hinweise" })).toBeInTheDocument();
    expect(within(popover).getByText("Achte auf die Adjektivendung: „neuen“.")).toBeInTheDocument();
  });

  it("says when the answer was empty", () => {
    const result = grade(kleinen, "");
    renderDe(<GradeFeedback result={result} answer="" task={kleinen} />);
    expect(screen.getByText(/keine Antwort/)).toBeInTheDocument();
  });

  it("labels AI findings as suggestions", () => {
    const answer = "Ich trinke keinen Kaffe.";
    renderDe(<GradeFeedback result={{ ...grade(kein, answer), layer: "ai" }} answer={answer} task={kein} />);
    // in the findings list and on the corrected version
    expect(screen.getAllByText("Vorschlag der KI")).toHaveLength(2);
  });

  it("lets the caller decide which findings come from the AI and hide rule links", () => {
    renderDe(
      <GradeFeedback
        result={grade(kleinen, "kleine")}
        answer="kleine"
        task={kleinen}
        isAiFinding={() => true}
        ruleHref={null}
        whyExtra={<p>Eine Erklärung in anderen Worten.</p>}
      />,
    );
    expect(screen.getByText("Vorschlag der KI")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Regel ansehen" })).not.toBeInTheDocument();
    expect(screen.getByText("Eine Erklärung in anderen Worten.")).toBeInTheDocument();
  });
});

describe("GradeFeedback: rubric", () => {
  const answer =
    "Liebe Amina, am Samstag mache ich eine Party. Kommst du? Sie beginnt um 19 Uhr. Ich koche Suppe, aber du kannst auch Kuchen mitbringen, weil ich keinen Ofen habe. Viele Grüße, Tomasz";

  it("shows measured criteria as bars and self-assessed ones as a checklist", async () => {
    const user = userEvent.setup();
    const onSelfAssess = vi.fn();
    renderDe(<GradeFeedback result={grade(open, answer)} answer={answer} task={open} onSelfAssess={onSelfAssess} />);
    // not graded without AI, so no "Fast richtig."
    expect(screen.getByText("Dein Text im Überblick.")).toBeInTheDocument();
    expect(screen.queryByText("Fast richtig.")).not.toBeInTheDocument();
    const checklist = screen.getByRole("region", { name: "Checkliste" });
    const bars = within(checklist).getAllByRole("progressbar");
    expect(bars).toHaveLength(4);
    expect(within(checklist).getByRole("progressbar", { name: "Alle Punkte" })).toHaveAttribute(
      "aria-valuetext",
      "1 von 2",
    );
    // no answer echo and no appeal for an open task
    expect(screen.queryByText("Deine Antwort:")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Meine Antwort stimmt auch" })).not.toBeInTheDocument();

    const box = within(checklist).getByRole("checkbox", { name: "Trifft zu: Sprache" });
    await user.click(box);
    expect(box).toBeChecked();
    expect(onSelfAssess).toHaveBeenLastCalledWith([{ criterion: "Sprache", score: 2, max: 2 }]);
    await user.click(box);
    expect(onSelfAssess).toHaveBeenLastCalledWith([{ criterion: "Sprache", score: 0, max: 2 }]);
  });
});

describe("GradeFeedback: appeal without AI", () => {
  it("counts the answer as acceptable with a flag and offers a prefilled report", async () => {
    const user = userEvent.setup();
    const events: AppealEvent[] = [];
    renderDe(
      <GradeFeedback
        result={grade(kleinen, "kleine")}
        answer="kleine"
        task={kleinen}
        level="A2"
        onAppeal={(e) => events.push(e)}
      />,
    );
    expect(screen.getByText(/Sei ehrlich zu dir/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Meine Antwort stimmt auch" }));
    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({
      exerciseId: "a2-ex-kleinen-wohnung",
      outcome: { verdict: "acceptable" },
      meta: { appeal: "self", originalVerdict: "wrong" },
    });
    expect(screen.getByText("Von dir als richtig gezählt.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Meine Antwort stimmt auch" })).not.toBeInTheDocument();
    const report = screen.getByRole("link", { name: /Fehler melden/ });
    expect(report).toHaveAttribute("target", "_blank");
    const href = new URL(report.getAttribute("href") ?? "");
    expect(`${href.origin}${href.pathname}`).toBe(ISSUE_URL);
    expect(href.searchParams.get("title")).toBe("Antwort auch richtig? a2-ex-kleinen-wohnung");
    expect(href.searchParams.get("body")).toContain("- Meine Antwort: „kleine“");
    // the corrections stay visible: counting it does not make the grader agree
    expect(screen.getByRole("button", { name: "Fehler 1: kleine" })).toBeInTheDocument();
  });

  it("can be switched off, controlled, or used without the report link", () => {
    const result = grade(kleinen, "kleine");
    const { rerender } = renderDe(<GradeFeedback result={result} answer="kleine" task={kleinen} appeal="never" />);
    expect(screen.queryByRole("button", { name: "Meine Antwort stimmt auch" })).not.toBeInTheDocument();
    rerender(
      <I18nProvider locale="de-DE">
        <GradeFeedback result={result} answer="kleine" task={kleinen} appealed reportBaseUrl={null} />
      </I18nProvider>,
    );
    expect(screen.getByText("Von dir als richtig gezählt.")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /Fehler melden/ })).not.toBeInTheDocument();
  });
});

describe("report", () => {
  it("prefills the issue with the exercise, the answer and the verdict, nothing else", () => {
    const result = grade(dass, "Ich glaube, dass er kommt morgen.");
    const { title, body } = reportText({
      task: dass,
      answer: "Ich glaube, dass er kommt morgen.",
      result,
      level: "B1",
    });
    expect(title).toBe("Antwort auch richtig? b1-rw-dass");
    expect(body).toContain("- Übung: b1-rw-dass (rewrite)");
    expect(body).toContain("- Niveau: B1");
    expect(body).toContain("- Aufgabe: Beginne mit „Ich glaube, dass …“.");
    expect(body).toContain("- Lösungen in der Übung: „Ich glaube, dass er morgen kommt.“");
    expect(body).toContain("- Bewertung: wrong (rules, WORTSTELLUNG.VERBENDE)");
    expect(body).not.toContain("auch richtig“ gezählt");
  });

  it("cuts long answers and works without a task", () => {
    const long = "a".repeat(1000);
    const result: GradeResult = {
      verdict: "wrong",
      score: 0,
      layer: "rules",
      errors: [],
      confidence: 0.5,
      srsRating: 1,
    };
    const { title, body } = reportText({ answer: long, result });
    expect(title).toBe("Antwort auch richtig? Übung");
    expect(body).toContain("- Übung: ohne ID");
    expect(body.length).toBeLessThan(800);
    expect(reportUrl({ answer: "x", result }, "https://example.org/issues/new")).toMatch(
      /^https:\/\/example\.org\/issues\/new\?title=/,
    );
  });
});
