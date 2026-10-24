import { act, screen, within } from "@testing-library/react";
import { Calendar } from "lucide-react";
import type { ReactNode } from "react";
import { RouterProvider } from "react-aria-components";
import { describe, expect, it, vi } from "vitest";
import {
  type AppChrome,
  AppChromeContext,
  DailyStatus,
  NavRail,
  ProfileMenu,
  SearchDialog,
  type SearchResultGroup,
  type ShellNavItem,
  SkipLink,
  SubNav,
  TabBar,
} from "../src/index.js";
import { renderDe } from "./render.js";

function withRouter(navigate = vi.fn()) {
  return ({ children }: { children: ReactNode }) => <RouterProvider navigate={navigate}>{children}</RouterProvider>;
}

const tabs: ShellNavItem[] = [
  { id: "heute", label: "Heute", href: "/", icon: <Calendar /> },
  { id: "ueben", label: "Üben", href: "/ueben", icon: <Calendar />, current: "section" },
  { id: "kurs", label: "Kurs", href: "/kurs", icon: <Calendar /> },
];

describe("TabBar", () => {
  it("is the main navigation; a section tab says it holds the page without claiming to be it", () => {
    const Wrapper = withRouter();
    renderDe(
      <Wrapper>
        <TabBar items={tabs} />
      </Wrapper>,
    );
    const nav = screen.getByRole("navigation", { name: "Hauptnavigation" });
    expect(nav).toHaveAttribute("data-app-tabbar");
    const links = within(nav).getAllByRole("link");
    expect(links.map((l) => l.textContent)).toEqual(["Heute", "Üben", "Kurs"]);
    expect(within(nav).getByRole("link", { name: "Üben" })).toHaveAttribute("aria-current", "true");
    expect(within(nav).getByRole("link", { name: "Heute" })).not.toHaveAttribute("aria-current");
  });

  it("calls onReselect when the current tab is pressed again, and navigates otherwise", async () => {
    const navigate = vi.fn();
    const onReselect = vi.fn();
    const Wrapper = withRouter(navigate);
    const { user } = renderDe(
      <Wrapper>
        <TabBar
          items={[{ ...tabs[0], current: "page" } as ShellNavItem, tabs[2] as ShellNavItem]}
          onReselect={onReselect}
        />
      </Wrapper>,
    );
    await user.click(screen.getByRole("link", { name: "Heute" }));
    expect(onReselect).toHaveBeenCalledWith(expect.objectContaining({ id: "heute" }));
    await user.click(screen.getByRole("link", { name: "Kurs" }));
    expect(onReselect).toHaveBeenCalledTimes(1);
    expect(navigate).toHaveBeenLastCalledWith("/kurs", undefined);
  });
});

describe("NavRail and SubNav", () => {
  it("lists sections with their secondary items and marks the page", () => {
    const Wrapper = withRouter();
    renderDe(
      <Wrapper>
        <NavRail
          header={<p>Kopf</p>}
          footer={<p>Fuß</p>}
          items={[
            { id: "kurs", label: "Kurs", href: "/kurs" },
            {
              id: "ueben",
              label: "Üben",
              href: "/ueben",
              current: "section",
              children: [
                { id: "karteikarten", label: "Karteikarten", href: "/karteikarten", current: "page" },
                { id: "grammatik", label: "Grammatik", href: "/grammatik" },
              ],
            },
          ]}
        />
      </Wrapper>,
    );
    const nav = screen.getByRole("navigation", { name: "Hauptnavigation" });
    expect(within(nav).getAllByRole("link")).toHaveLength(4);
    expect(within(nav).getByRole("link", { name: "Karteikarten" })).toHaveAttribute("aria-current", "page");
    expect(within(nav).getByRole("link", { name: "Üben" })).toHaveAttribute("aria-current", "true");
    expect(screen.getByText("Kopf")).toBeInTheDocument();
    expect(screen.getByText("Fuß")).toBeInTheDocument();
  });

  it("SubNav is a navigation named by its section", () => {
    const Wrapper = withRouter();
    renderDe(
      <Wrapper>
        <SubNav
          label="Medien"
          items={[
            { id: "lesen", label: "Lesen", href: "/lesen" },
            { id: "hoeren", label: "Hören", href: "/hoeren", current: "page" },
          ]}
        />
      </Wrapper>,
    );
    const nav = screen.getByRole("navigation", { name: "Medien" });
    expect(within(nav).getByRole("link", { name: "Hören" })).toHaveAttribute("aria-current", "page");
    expect(within(nav).getByRole("link", { name: "Lesen" })).not.toHaveAttribute("aria-current");
  });
});

describe("ProfileMenu", () => {
  const items: ShellNavItem[] = [
    { id: "profil", label: "Profil", href: "/profil", current: "page" },
    { id: "feedback", label: "Feedback", href: "/feedback" },
  ];

  it("is a disclosure: the button expands a navigation of links, Escape closes it and returns focus", async () => {
    const Wrapper = withRouter();
    const { user } = renderDe(
      <Wrapper>
        <ProfileMenu items={items} />
      </Wrapper>,
    );
    const button = screen.getByRole("button", { name: "Profil" });
    expect(button).toHaveAttribute("aria-expanded", "false");
    expect(button).toHaveAttribute("aria-current", "true");
    expect(screen.queryByRole("navigation", { name: "Profil" })).toBeNull();

    await user.click(button);
    expect(button).toHaveAttribute("aria-expanded", "true");
    const nav = screen.getByRole("navigation", { name: "Profil" });
    expect(within(nav).getByRole("link", { name: "Profil" })).toHaveAttribute("aria-current", "page");
    await user.tab();
    expect(within(nav).getByRole("link", { name: "Profil" })).toHaveFocus();

    await user.keyboard("{Escape}");
    expect(button).toHaveAttribute("aria-expanded", "false");
    expect(button).toHaveFocus();
  });

  it("closes after a link is chosen and on a click outside", async () => {
    const navigate = vi.fn();
    const Wrapper = withRouter(navigate);
    const { user } = renderDe(
      <Wrapper>
        <ProfileMenu items={items} variant="row" />
        <p>Außen</p>
      </Wrapper>,
    );
    const button = screen.getByRole("button", { name: "Dein Lernprofil" });
    await user.click(button);
    await user.click(screen.getByRole("link", { name: "Feedback" }));
    expect(navigate).toHaveBeenCalledWith("/feedback", undefined);
    expect(button).toHaveAttribute("aria-expanded", "false");

    await user.click(button);
    await user.click(screen.getByText("Außen"));
    expect(button).toHaveAttribute("aria-expanded", "false");
  });
});

describe("SkipLink and DailyStatus", () => {
  it("SkipLink moves focus to the main element without changing the URL", async () => {
    Element.prototype.scrollIntoView = vi.fn();
    const { user } = renderDe(
      <>
        <SkipLink />
        <main id="main" tabIndex={-1}>
          Inhalt
        </main>
      </>,
    );
    await user.tab();
    const link = screen.getByRole("link", { name: "Zum Inhalt springen" });
    expect(link).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(screen.getByRole("main")).toHaveFocus();
    expect(window.location.hash).toBe("");
  });

  it("DailyStatus says the goal and the streak in words", () => {
    renderDe(<DailyStatus goal={{ done: 4, target: 10 }} streakDays={1} variant="row" />);
    const ring = screen.getByRole("progressbar", { name: "Tagesziel" });
    expect(ring).toHaveAttribute("aria-valuetext", "4 von 10 Minuten");
    // The rail writes the streak out; the compact header variant keeps it for screen readers only.
    expect(screen.getByText("1 Tag in Folge")).not.toHaveClass("sr-only");
  });

  it("DailyStatus in the header shows the streak as a number", () => {
    renderDe(<DailyStatus goal={{ done: 4, target: 10 }} streakDays={3} />);
    expect(screen.getByText("3 Tage in Folge")).toHaveClass("sr-only");
  });
});

describe("SearchDialog", () => {
  const groups: SearchResultGroup[] = [
    {
      id: "pages",
      label: "Bereiche",
      results: [{ id: "p1", title: "Karteikarten", subtitle: "Bereich Üben", href: "/karteikarten" }],
    },
    { id: "kurs", label: "Kurs", results: [{ id: "k1", title: "Konjunktiv II", href: "/kurs/b2-3" }] },
  ];

  function renderSearch(props: Partial<Parameters<typeof SearchDialog>[0]> = {}) {
    const onSelect = vi.fn();
    const onQueryChange = vi.fn();
    const utils = renderDe(
      <SearchDialog
        isOpen
        onOpenChange={() => {}}
        query=""
        onQueryChange={onQueryChange}
        groups={[]}
        status="idle"
        onSelect={onSelect}
        {...props}
      />,
    );
    return { ...utils, onSelect, onQueryChange };
  }

  it("opens with the field focused and a German hint", () => {
    renderSearch();
    expect(screen.getByRole("dialog", { name: "Suche" })).toBeInTheDocument();
    expect(screen.getByRole("searchbox", { name: "Suchbegriff" })).toHaveFocus();
    expect(screen.getByText(/Tippe ein Wort/)).toBeInTheDocument();
  });

  it("says when nothing was found, and when a source failed", () => {
    const { rerender } = renderSearch({ query: "xyzq", status: "done" });
    expect(screen.getByText("Keine Treffer für „xyzq“.")).toBeInTheDocument();
    expect(screen.getByText(/Prüfe die Schreibweise/)).toBeInTheDocument();
    rerender(
      <SearchDialog
        isOpen
        onOpenChange={() => {}}
        query="xyzq"
        onQueryChange={() => {}}
        groups={[]}
        status="done"
        failedSources={1}
        onSelect={() => {}}
      />,
    );
    expect(screen.getByText("Ein Bereich konnte gerade nicht durchsucht werden.")).toBeInTheDocument();
  });

  it("groups results under headings and opens one with the arrow keys and Enter", async () => {
    const { user, onSelect, onQueryChange } = renderSearch({ query: "ka", status: "done", groups });
    const list = screen.getByRole("listbox", { name: "Treffer" });
    expect(
      within(list)
        .getAllByRole("option")
        .map((o) => o.textContent),
    ).toEqual(["KarteikartenBereich Üben", "Konjunktiv II"]);
    expect(within(list).getByRole("group", { name: "Kurs" })).toBeInTheDocument();
    expect(screen.getByText("2 Treffer")).toHaveClass("sr-only");

    await user.keyboard("r");
    expect(onQueryChange).toHaveBeenCalledWith("kar");
    await user.keyboard("{ArrowDown}{ArrowDown}{Enter}");
    expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({ href: "/kurs/b2-3" }));
  });
});

describe("AppChrome defaults", () => {
  it("without a provider, goBack uses the browser history", () => {
    const back = vi.spyOn(window.history, "back").mockImplementation(() => {});
    let chrome: AppChrome | undefined;
    function Probe() {
      return (
        <AppChromeContext.Consumer>
          {(c) => {
            chrome = c;
            return null;
          }}
        </AppChromeContext.Consumer>
      );
    }
    renderDe(<Probe />);
    act(() => chrome?.goBack("/kurs"));
    expect(back).toHaveBeenCalled();
    expect(chrome?.enterSession()).toBeTypeOf("function");
    back.mockRestore();
  });
});
