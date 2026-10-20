import { fireEvent, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import {
  AudioPlayerBar,
  Button,
  ChatBubble,
  ChatLog,
  ChoiceGroup,
  ChoiceOption,
  ExerciseFrame,
  ExerciseSentence,
  FeedbackPanel,
  Flashcard,
  Gap,
  Tile,
  TileGroup,
  WordPopover,
} from "../src/index.js";
import { renderDe } from "./render.js";

describe("ExerciseFrame", () => {
  it("is a region named by the prompt with a live feedback slot and actions", () => {
    const { rerender } = renderDe(
      <ExerciseFrame prompt="Ergänze im Konjunktiv II." meta="3 von 10" actions={<Button>Prüfen</Button>}>
        <ExerciseSentence>
          Wenn ich Zeit <Gap />, käme ich.
        </ExerciseSentence>
      </ExerciseFrame>,
    );
    const region = screen.getByRole("region", { name: "Ergänze im Konjunktiv II." });
    expect(within(region).getByText("Lücke")).toHaveClass("sr-only");
    expect(within(region).getByRole("button", { name: "Prüfen" })).toBeInTheDocument();
    const live = region.querySelector("[aria-live=polite]");
    expect(live).toBeEmptyDOMElement();

    rerender(
      <ExerciseFrame prompt="Ergänze im Konjunktiv II." feedback={<FeedbackPanel verdict="correct" solution="hätte" />}>
        <ExerciseSentence>…</ExerciseSentence>
      </ExerciseFrame>,
    );
    expect(screen.getByRole("region").querySelector("[aria-live=polite]")).toHaveTextContent("Richtig.");
  });
});

describe("ChoiceGroup", () => {
  it("is a radio group: arrow keys move, selection is reported", async () => {
    const onChange = vi.fn();
    const { user } = renderDe(
      <ChoiceGroup label="Wähle die richtige Form" onChange={onChange}>
        <ChoiceOption value="hätte" shortcut="1">
          hätte
        </ChoiceOption>
        <ChoiceOption value="habe" shortcut="2">
          habe
        </ChoiceOption>
      </ChoiceGroup>,
    );
    expect(screen.getByRole("radiogroup", { name: "Wähle die richtige Form" })).toBeInTheDocument();
    await user.click(screen.getByRole("radio", { name: "hätte" }));
    expect(onChange).toHaveBeenLastCalledWith("hätte");
    await user.keyboard("{ArrowDown}");
    expect(onChange).toHaveBeenLastCalledWith("habe");
  });

  it("marks the checked result with words, not colour alone", () => {
    renderDe(
      <ChoiceGroup label="Form" value="habe" isDisabled>
        <ChoiceOption value="hätte" status="correct">
          hätte
        </ChoiceOption>
        <ChoiceOption value="habe" status="wrong">
          habe
        </ChoiceOption>
      </ChoiceGroup>,
    );
    expect(screen.getByRole("radio", { name: "hätte, richtig" })).toBeDisabled();
    expect(screen.getByRole("radio", { name: "habe, falsch" })).toBeChecked();
  });
});

describe("Tile", () => {
  it("is a button; a used tile is disabled; checked tiles say right or wrong", async () => {
    const onPress = vi.fn();
    const { user } = renderDe(
      <>
        <TileGroup label="Wörter">
          <Tile onPress={onPress}>gestern</Tile>
          <Tile state="used">habe</Tile>
        </TileGroup>
        <TileGroup label="Dein Satz" tone="answer">
          <Tile state="correct">Ich</Tile>
          <Tile state="wrong">gearbeitet</Tile>
        </TileGroup>
      </>,
    );
    const pool = screen.getByRole("group", { name: "Wörter" });
    await user.click(within(pool).getByRole("button", { name: "gestern" }));
    expect(onPress).toHaveBeenCalledOnce();
    expect(within(pool).getByRole("button", { name: "habe" })).toBeDisabled();
    const answer = screen.getByRole("group", { name: "Dein Satz" });
    expect(within(answer).getByRole("button", { name: "Ich, richtig" })).toBeInTheDocument();
    expect(within(answer).getByRole("button", { name: "gearbeitet, falsch" })).toBeInTheDocument();
  });
});

describe("Chat", () => {
  it("is a log of messages with speakers for screen readers", () => {
    renderDe(
      <ChatLog label="Gespräch mit Frau Keller">
        <ChatBubble from="partner" name="Frau Keller">
          Guten Tag! Was kann ich für Sie tun?
        </ChatBubble>
        <ChatBubble from="learner">Ich möchte mich ummelden.</ChatBubble>
        <ChatBubble from="coach">Achte auf die Höflichkeitsform.</ChatBubble>
        <ChatBubble from="partner" name="Frau Keller" isTyping />
      </ChatLog>,
    );
    const log = screen.getByRole("log", { name: "Gespräch mit Frau Keller" });
    const items = within(log).getAllByRole("listitem");
    expect(items).toHaveLength(4);
    expect(items[1]).toHaveTextContent("Du:Ich möchte mich ummelden.");
    expect(items[2]).toHaveTextContent(/^Tipp:/);
    expect(items[3]).toHaveTextContent("schreibt …");
  });
});

describe("Flashcard", () => {
  it("flips with its button; the back appears in a live region and the front leaves the tree", async () => {
    const onFlipChange = vi.fn();
    const { user, container } = renderDe(
      <Flashcard front={<p>der Tisch</p>} back={<p>table</p>} onFlipChange={onFlipChange} />,
    );
    expect(screen.queryByText("table")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Antwort zeigen" }));
    expect(onFlipChange).toHaveBeenCalledWith(true);
    const back = screen.getByText("table").closest("[aria-live]");
    expect(back).toHaveAttribute("aria-live", "polite");
    expect(screen.getByText("der Tisch").parentElement).toHaveAttribute("inert");
    expect(container.querySelector("[aria-hidden=true]")).toHaveTextContent("der Tisch");

    await user.keyboard(" ");
    expect(screen.getByRole("button", { name: "Antwort zeigen" })).toHaveFocus();
    expect(screen.getByText("table").closest("[aria-live]")).toHaveAttribute("inert");
  });
});

describe("AudioPlayerBar", () => {
  it("reports play, seek and speed; the position reads as time", async () => {
    const onPlayPause = vi.fn();
    const onRateChange = vi.fn();
    const onSeek = vi.fn();
    const { user } = renderDe(
      <AudioPlayerBar
        title="Hörtext 3: Am Bahnhof"
        isPlaying={false}
        onPlayPause={onPlayPause}
        currentTime={83}
        duration={296}
        onSeek={onSeek}
        onBack={() => {}}
        rate={1}
        onRateChange={onRateChange}
      />,
    );
    const player = screen.getByRole("group", { name: "Hörtext 3: Am Bahnhof" });
    await user.click(within(player).getByRole("button", { name: "Abspielen" }));
    expect(onPlayPause).toHaveBeenCalledOnce();
    const slider = within(player).getByRole("slider", { name: "Position" });
    expect(slider).toHaveAttribute("aria-valuetext", "1:23 von 4:56");
    fireEvent.change(slider, { target: { value: "120" } }); // jsdom has no arrow-key stepping for range inputs
    expect(onSeek).toHaveBeenCalledWith(120);
    await user.click(within(player).getByRole("button", { name: "Geschwindigkeit 1×" }));
    expect(onRateChange).toHaveBeenCalledWith(0.75);
    expect(within(player).getByRole("button", { name: "5 Sekunden zurück" })).toBeInTheDocument();
  });
});

describe("WordPopover", () => {
  it("opens from the word, shows loading, then the entry, and saves", async () => {
    const onOpenChange = vi.fn();
    const onSave = vi.fn();
    const { user, rerender } = renderDe(<WordPopover word="Tisches" entry={undefined} onOpenChange={onOpenChange} />);
    await user.click(screen.getByRole("button", { name: "Tisches" }));
    expect(onOpenChange).toHaveBeenCalledWith(true);
    const dialog = await screen.findByRole("dialog", { name: "Tisches" });
    expect(within(dialog).getByRole("status")).toHaveTextContent("Wird geladen …");

    rerender(
      <WordPopover
        word="Tisches"
        entry={{ lemma: "Tisch", article: "der", plural: "die Tische", meaning: "ein Möbelstück", level: "A1" }}
        onSave={onSave}
      />,
    );
    const entry = screen.getByRole("dialog", { name: "Tisches" });
    expect(within(entry).getByText("Tisch")).toBeInTheDocument();
    expect(within(entry).getByText("der")).toHaveClass("bg-der");
    expect(within(entry).getByText("Plural: die Tische")).toBeInTheDocument();
    await user.click(within(entry).getByRole("button", { name: "Wort speichern" }));
    expect(onSave).toHaveBeenCalledOnce();
  });

  it("says when the dictionary has no entry", async () => {
    const { user } = renderDe(<WordPopover word="xyz" entry={null} />);
    await user.click(screen.getByRole("button", { name: "xyz" }));
    expect(await screen.findByText("Kein Eintrag im Wörterbuch.")).toBeInTheDocument();
  });
});

describe("FeedbackPanel", () => {
  it("says the verdict in words, strikes a wrong answer and folds the explanation", async () => {
    const { user } = renderDe(
      <FeedbackPanel
        verdict="wrong"
        yourAnswer="habe"
        solution="hätte"
        explanation="Irreale Bedingung: Konjunktiv II."
        actions={<Button variant="ghost">Meine Antwort stimmt auch</Button>}
      />,
    );
    expect(screen.getByText("Noch nicht.")).toBeInTheDocument();
    expect(screen.getByText("habe").tagName).toBe("S");
    expect(screen.getByText("Lösung:", { exact: false })).toHaveClass("sr-only");
    const explanation = screen.getByText("Irreale Bedingung: Konjunktiv II.");
    expect(explanation).not.toBeVisible();
    await user.click(screen.getByText("Warum?"));
    expect(explanation).toBeVisible();
    expect(screen.getByRole("button", { name: "Meine Antwort stimmt auch" })).toBeInTheDocument();
  });

  it.each([
    ["correct", "Richtig."],
    ["acceptable", "Auch richtig."],
    ["partial", "Fast richtig."],
  ] as const)("%s reads %s", (verdict, text) => {
    renderDe(<FeedbackPanel verdict={verdict} yourAnswer="hätte" />);
    expect(screen.getByText(text)).toBeInTheDocument();
    expect(screen.getByText("hätte").tagName).toBe(verdict === "partial" ? "S" : "P");
  });
});
