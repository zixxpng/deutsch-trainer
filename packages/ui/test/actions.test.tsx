import { screen } from "@testing-library/react";
import { Plus } from "lucide-react";
import { describe, expect, it, vi } from "vitest";
import { Button, Chip, ChipGroup, IconButton, Link, SegmentedControl, Toggle } from "../src/index.js";
import { renderDe } from "./render.js";

describe("Button", () => {
  it("is a button with its text as name and fires on click, Enter and Space", async () => {
    const onPress = vi.fn();
    const { user } = renderDe(<Button onPress={onPress}>Prüfen</Button>);
    const button = screen.getByRole("button", { name: "Prüfen" });
    await user.click(button);
    button.focus();
    await user.keyboard("{Enter}");
    await user.keyboard(" ");
    expect(onPress).toHaveBeenCalledTimes(3);
  });

  it("does nothing while disabled or pending", async () => {
    const onPress = vi.fn();
    const { user, rerender } = renderDe(
      <Button isDisabled onPress={onPress}>
        Weiter
      </Button>,
    );
    await user.click(screen.getByRole("button", { name: "Weiter" }));
    rerender(
      <Button isPending onPress={onPress}>
        Weiter
      </Button>,
    );
    await user.click(screen.getByRole("button", { name: /Weiter/ }));
    expect(onPress).not.toHaveBeenCalled();
  });

  it("applies the variant and keeps the consumer's classes last", () => {
    renderDe(
      <Button variant="danger" className="mt-4">
        Löschen
      </Button>,
    );
    const cls = screen.getByRole("button", { name: "Löschen" }).className;
    expect(cls).toContain("text-bad");
    expect(cls.endsWith("mt-4")).toBe(true);
  });

  it("has a raised variant on the surface tone for tinted panels", () => {
    renderDe(<Button variant="raised">Nur vertippt</Button>);
    expect(screen.getByRole("button", { name: "Nur vertippt" }).className).toContain("bg-surface ");
  });
});

describe("IconButton", () => {
  it("is named by its label and shows it as a tooltip on keyboard focus", async () => {
    const { user } = renderDe(<IconButton label="Neue Karte" icon={<Plus />} />);
    const button = screen.getByRole("button", { name: "Neue Karte" });
    expect(button.querySelector("[aria-hidden=true] svg")).not.toBeNull();
    await user.tab();
    expect(button).toHaveFocus();
    expect(await screen.findByRole("tooltip")).toHaveTextContent("Neue Karte");
  });
});

describe("Link", () => {
  it("renders an anchor; external links open a new tab and say so", () => {
    renderDe(
      <>
        <Link href="/kurs">Zum Kurs</Link>
        <Link href="https://de.wikipedia.org" isExternal>
          Wikipedia
        </Link>
      </>,
    );
    expect(screen.getByRole("link", { name: "Zum Kurs" })).toHaveAttribute("href", "/kurs");
    const external = screen.getByRole("link", { name: /Wikipedia/ });
    expect(external).toHaveAttribute("target", "_blank");
    expect(external).toHaveAttribute("rel", "noopener noreferrer");
    expect(external).toHaveAccessibleName(/^Wikipedia ?\(öffnet in einem neuen Tab\)$/);
  });
});

describe("SegmentedControl", () => {
  const options = [
    { id: "B1", label: "B1" },
    { id: "B2", label: "B2" },
    { id: "C1", label: "C1" },
  ] as const;

  it("is a radio group with one selected option; click and arrow keys change it", async () => {
    const onChange = vi.fn();
    const { user } = renderDe(
      <SegmentedControl aria-label="Niveau" options={options} defaultValue="B1" onChange={onChange} />,
    );
    expect(screen.getByRole("radiogroup", { name: "Niveau" })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "B1" })).toBeChecked();

    await user.click(screen.getByRole("radio", { name: "B2" }));
    expect(onChange).toHaveBeenLastCalledWith("B2");
    expect(screen.getByRole("radio", { name: "B2" })).toBeChecked();

    await user.keyboard("{ArrowRight}");
    expect(screen.getByRole("radio", { name: "C1" })).toHaveFocus();
    await user.keyboard(" ");
    expect(onChange).toHaveBeenLastCalledWith("C1");
  });

  it("never deselects the current option", async () => {
    const { user } = renderDe(<SegmentedControl aria-label="Niveau" options={options} defaultValue="B1" />);
    await user.click(screen.getByRole("radio", { name: "B1" }));
    expect(screen.getByRole("radio", { name: "B1" })).toBeChecked();
  });
});

describe("Toggle", () => {
  it("is a switch with label and description that toggles by click and Space", async () => {
    const onChange = vi.fn();
    const { user } = renderDe(
      <Toggle onChange={onChange} description="Jeden Abend um 19 Uhr">
        Erinnerung
      </Toggle>,
    );
    const toggle = screen.getByRole("switch", { name: /Erinnerung/ });
    expect(toggle).not.toBeChecked();
    await user.click(toggle);
    expect(toggle).toBeChecked();
    await user.keyboard(" ");
    expect(toggle).not.toBeChecked();
    expect(onChange.mock.calls).toEqual([[true], [false]]);
    expect(screen.getByText("Jeden Abend um 19 Uhr")).toBeInTheDocument();
  });
});

describe("Chip", () => {
  it("toggles aria-pressed and shows a check mark when selected", async () => {
    const { user } = renderDe(<Chip>Präpositionen</Chip>);
    const chip = screen.getByRole("button", { name: "Präpositionen" });
    expect(chip).toHaveAttribute("aria-pressed", "false");
    await user.click(chip);
    expect(chip).toHaveAttribute("aria-pressed", "true");
    expect(chip.querySelector("svg")).not.toBeNull();
  });

  it("ChipGroup allows several selected chips", async () => {
    const onSelectionChange = vi.fn();
    const { user } = renderDe(
      <ChipGroup aria-label="Themen" onSelectionChange={onSelectionChange}>
        <Chip id="kasus">Kasus</Chip>
        <Chip id="verben">Verben</Chip>
      </ChipGroup>,
    );
    await user.click(screen.getByRole("button", { name: "Kasus" }));
    await user.click(screen.getByRole("button", { name: "Verben" }));
    expect([...(onSelectionChange.mock.lastCall?.[0] ?? [])].sort()).toEqual(["kasus", "verben"]);
  });
});
