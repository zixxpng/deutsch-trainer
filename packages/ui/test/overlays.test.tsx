import { act, screen, waitFor, within } from "@testing-library/react";
import { BookOpen } from "lucide-react";
import { describe, expect, it, vi } from "vitest";
import {
  Button,
  Card,
  Dialog,
  DialogTrigger,
  List,
  ListItem,
  Popover,
  Section,
  Sheet,
  ToastRegion,
  createToastQueue,
  showToast,
} from "../src/index.js";
import { renderDe } from "./render.js";

/**
 * Our close button. React Aria also adds visually hidden "Schließen" dismiss buttons for screen readers on touch
 * devices (no Escape key there), so the name alone is not unique.
 */
function visibleClose(dialog: HTMLElement): HTMLElement {
  const button = within(dialog)
    .getAllByRole("button", { name: "Schließen" })
    .find((b) => b.className.includes("size-touch"));
  if (!button) throw new Error("no visible close button");
  return button;
}

describe("Card and Section", () => {
  it("Card renders the element asked for with the tone", () => {
    renderDe(
      <Card as="article" tone="highlight" aria-label="Regel">
        Text
      </Card>,
    );
    const card = screen.getByRole("article", { name: "Regel" });
    expect(card.className).toContain("bg-hl-soft");
  });

  it("Section is a region named by its heading", () => {
    renderDe(
      <Section title="Wortschatz" description="20 neue Wörter" actions={<Button>Üben</Button>}>
        <p>Inhalt</p>
      </Section>,
    );
    const region = screen.getByRole("region", { name: "Wortschatz" });
    expect(within(region).getByRole("heading", { level: 2, name: "Wortschatz" })).toBeInTheDocument();
    expect(within(region).getByRole("button", { name: "Üben" })).toBeInTheDocument();
  });
});

describe("List and ListItem", () => {
  it("renders link rows, button rows and static rows", async () => {
    const onPress = vi.fn();
    const { user } = renderDe(
      <List aria-label="Kapitel">
        <ListItem title="Kapitel 1" subtitle="Arbeitswelt" href="/kurs/b2-1" leading={<BookOpen />} />
        <ListItem title="Fortschritt löschen" onPress={onPress} />
        <ListItem title="Version" trailing="2.0.0" />
      </List>,
    );
    expect(screen.getAllByRole("listitem")).toHaveLength(3);
    expect(screen.getByRole("link", { name: /Kapitel 1.*Arbeitswelt/ })).toHaveAttribute("href", "/kurs/b2-1");
    await user.click(screen.getByRole("button", { name: "Fortschritt löschen" }));
    expect(onPress).toHaveBeenCalledOnce();
    expect(screen.getByText("2.0.0")).toBeInTheDocument();
  });
});

describe("Dialog", () => {
  it("opens from its trigger, traps focus, closes with Escape and returns focus", async () => {
    const { user } = renderDe(
      <DialogTrigger>
        <Button>Löschen …</Button>
        <Dialog
          title="Fortschritt löschen?"
          description="Das kann nicht rückgängig gemacht werden."
          actions={({ close }) => (
            <>
              <Button variant="secondary" onPress={close}>
                Abbrechen
              </Button>
              <Button variant="danger">Löschen</Button>
            </>
          )}
        />
      </DialogTrigger>,
    );
    const trigger = screen.getByRole("button", { name: "Löschen …" });
    await user.click(trigger);
    const dialog = await screen.findByRole("dialog", { name: "Fortschritt löschen?" });
    expect(dialog).toContainElement(document.activeElement as HTMLElement);
    expect(within(dialog).getByText("Das kann nicht rückgängig gemacht werden.")).toBeInTheDocument();

    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    await waitFor(() => expect(trigger).toHaveFocus());
  });

  it("closes from the close button and from an action", async () => {
    const { user } = renderDe(
      <DialogTrigger>
        <Button>Öffnen</Button>
        <Dialog title="Hinweis" actions={({ close }) => <Button onPress={close}>Verstanden</Button>} />
      </DialogTrigger>,
    );
    await user.click(screen.getByRole("button", { name: "Öffnen" }));
    await user.click(visibleClose(await screen.findByRole("dialog")));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Öffnen" }));
    await user.click(await screen.findByRole("button", { name: "Verstanden" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("works controlled", async () => {
    const onOpenChange = vi.fn();
    const { user } = renderDe(<Dialog title="Kontrolliert" isOpen onOpenChange={onOpenChange} />);
    expect(screen.getByRole("dialog", { name: "Kontrolliert" })).toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
});

describe("Sheet", () => {
  it("is a modal dialog with a heading and a close button", async () => {
    const { user } = renderDe(
      <DialogTrigger>
        <Button>Filter</Button>
        <Sheet title="Filter">
          <p>Optionen</p>
        </Sheet>
      </DialogTrigger>,
    );
    await user.click(screen.getByRole("button", { name: "Filter" }));
    const sheet = await screen.findByRole("dialog", { name: "Filter" });
    expect(within(sheet).getByText("Optionen")).toBeInTheDocument();
    await user.click(visibleClose(sheet));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});

describe("Popover", () => {
  it("opens anchored to its trigger and closes with Escape", async () => {
    const { user } = renderDe(
      <DialogTrigger>
        <Button variant="ghost">Mehr</Button>
        <Popover title="Aktionen">
          <Button>Teilen</Button>
        </Popover>
      </DialogTrigger>,
    );
    const trigger = screen.getByRole("button", { name: "Mehr" });
    await user.click(trigger);
    expect(await screen.findByRole("dialog", { name: "Aktionen" })).toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    await waitFor(() => expect(trigger).toHaveFocus());
  });
});

describe("Toast", () => {
  it("shows queued messages in a labelled region until closed", async () => {
    const queue = createToastQueue();
    const { user } = renderDe(<ToastRegion queue={queue} />);
    expect(screen.queryByRole("region")).not.toBeInTheDocument();

    act(() => {
      showToast({ title: "Gespeichert", description: "12 Karten", tone: "ok" }, { queue, timeout: 0 });
    });
    const region = await screen.findByRole("region");
    const toast = within(region).getByRole("alertdialog");
    expect(toast).toHaveTextContent("Gespeichert");
    expect(toast).toHaveTextContent("12 Karten");

    await user.click(within(toast).getByRole("button", { name: "Schließen" }));
    expect(screen.queryByText("Gespeichert")).not.toBeInTheDocument();
  });
});
