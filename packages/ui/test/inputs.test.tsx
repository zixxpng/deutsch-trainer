import { screen } from "@testing-library/react";
import { useRef, useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { SearchField, TextArea, TextField, UmlautBar } from "../src/index.js";
import { renderDe } from "./render.js";

describe("TextField", () => {
  it("labels the input, describes it and shows validation errors", async () => {
    const { user } = renderDe(
      <TextField
        label="Dein Name"
        description="So reden wir dich an."
        validate={(v) => (v.length < 2 ? "Bitte gib mindestens zwei Buchstaben ein." : null)}
        validationBehavior="aria"
        defaultValue="Ada"
      />,
    );
    const input = screen.getByRole("textbox", { name: "Dein Name" });
    expect(input).toHaveAccessibleDescription("So reden wir dich an.");
    expect(input).not.toHaveAttribute("aria-invalid");
    await user.clear(input);
    await user.type(input, "A");
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAccessibleDescription(/Bitte gib mindestens zwei Buchstaben ein\./);
    await user.type(input, "da");
    expect(input).toHaveValue("Ada");
    expect(input).not.toHaveAttribute("aria-invalid");
  });

  it("uses the serif answer style for German answers", () => {
    renderDe(<TextField aria-label="Antwort" variant="answer" />);
    expect(screen.getByRole("textbox", { name: "Antwort" }).className).toContain("font-serif");
  });
});

describe("TextArea with word counter", () => {
  it("counts words as the learner types and describes the field with the count", async () => {
    const { user } = renderDe(<TextArea label="Deine E-Mail" minWords={3} maxWords={5} />);
    const area = screen.getByRole("textbox", { name: "Deine E-Mail" });
    expect(screen.getByText("0 Wörter · noch 3 Wörter")).toBeInTheDocument();
    expect(area).toHaveAccessibleDescription(/0 Wörter/);

    await user.type(area, "Liebe Frau Keller");
    expect(screen.getByText("3 Wörter")).toBeInTheDocument();
    expect(screen.getByText("3 Wörter").parentElement?.className).toContain("text-ok");

    await user.type(area, " vielen Dank für alles");
    expect(screen.getByText("7 Wörter · 2 Wörter zu viel").parentElement?.className).toContain("text-bad");
    expect(screen.getByText("mindestens 3, höchstens 5")).toBeInTheDocument();
  });

  it("keeps the description and the counter both in the accessible description", () => {
    renderDe(<TextArea label="Text" description="Schreib über deinen Tag." />);
    const area = screen.getByRole("textbox", { name: "Text" });
    expect(area).toHaveAccessibleDescription(/Schreib über deinen Tag\..*0 Wörter/);
  });
});

function UmlautHarness({ onChange }: { onChange: (v: string) => void }) {
  const ref = useRef<HTMLInputElement>(null);
  const [value, setValue] = useState("Mdchen");
  return (
    <>
      <TextField
        aria-label="Antwort"
        value={value}
        onChange={(v) => {
          setValue(v);
          onChange(v);
        }}
        inputRef={ref}
      />
      <UmlautBar targetRef={ref} />
    </>
  );
}

describe("UmlautBar", () => {
  it("inserts at the cursor of a controlled field and reports the change", async () => {
    const onChange = vi.fn();
    const { user } = renderDe(<UmlautHarness onChange={onChange} />);
    const input = screen.getByRole<HTMLInputElement>("textbox", { name: "Antwort" });
    input.focus();
    input.setSelectionRange(1, 1);
    await user.click(screen.getByRole("button", { name: "ä" }));
    expect(input).toHaveValue("Mädchen");
    expect(onChange).toHaveBeenLastCalledWith("Mädchen");
    expect(input).toHaveFocus();
    expect(input.selectionStart).toBe(2);
  });

  it("types one capital with the shift toggle, then returns to lower case", async () => {
    const { user } = renderDe(<UmlautHarness onChange={() => {}} />);
    const input = screen.getByRole<HTMLInputElement>("textbox", { name: "Antwort" });
    input.focus();
    input.setSelectionRange(0, 6);
    const shift = screen.getByRole("button", { name: "Großbuchstaben" });
    await user.click(shift);
    expect(shift).toHaveAttribute("aria-pressed", "true");
    await user.click(screen.getByRole("button", { name: "Ü" }));
    expect(input).toHaveValue("Ü");
    expect(shift).toHaveAttribute("aria-pressed", "false");
    expect(screen.getByRole("button", { name: "ü" })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Sonderzeichen einfügen" })).toBeInTheDocument();
  });

  it("can be used from the keyboard; focus goes back to the field", async () => {
    const { user } = renderDe(<UmlautHarness onChange={() => {}} />);
    const input = screen.getByRole<HTMLInputElement>("textbox", { name: "Antwort" });
    input.focus();
    input.setSelectionRange(6, 6);
    await user.tab();
    expect(screen.getByRole("button", { name: "ä" })).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(input).toHaveValue("Mdchenä");
    expect(input).toHaveFocus();
  });
});

describe("SearchField", () => {
  it("is a search box with a clear button; Escape clears too", async () => {
    const onSubmit = vi.fn();
    const { user } = renderDe(<SearchField aria-label="Wörterbuch" onSubmit={onSubmit} />);
    const input = screen.getByRole("searchbox", { name: "Wörterbuch" });
    await user.type(input, "Tisch{Enter}");
    expect(onSubmit).toHaveBeenCalledWith("Tisch");
    await user.click(screen.getByRole("button", { name: "Suche löschen" }));
    expect(input).toHaveValue("");
    await user.type(input, "Stuhl{Escape}");
    expect(input).toHaveValue("");
  });
});
