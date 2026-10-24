// App shell (WS-01, task 1.3): phone and tablet get a header, a section sub-navigation and a bottom tab bar;
// desktops (from 1024 px) a left rail. Session screens hide all of it. The information architecture comes from
// ia.ts; the presentational parts live in @dt/ui (shell/).

import {
  type AppChrome,
  AppChromeContext,
  AppHeader,
  Avatar,
  BrandLink,
  DailyStatus,
  NavRail,
  OfflineBadge,
  ProfileMenu,
  SearchButton,
  type SearchResult,
  type ShellNavItem,
  SkipLink,
  SubNav,
  TabBar,
  ToastRegion,
  sectionScope,
} from "@dt/ui";
import { useRouter, useRouterState } from "@tanstack/react-router";
import { type ReactNode, Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { buildTarget } from "../target.js";
import { SECTION_EMOJI } from "./SectionIcon.js";
import { useAvatar } from "./avatar.js";
import { primeBadges, useBadges } from "./badges.js";
import { MAIN_ID, useRouteFocus } from "./focus.js";
import {
  type SectionId,
  type ShellEntry,
  buildShellNav,
  entryCurrent,
  findCurrent,
  hasSubNav,
  railChildren,
  railCurrent,
  tabCurrent,
  tabHref,
} from "./ia.js";
import { iconFor } from "./icons.js";
import { installStore } from "./install.js";
import type { NavGroups } from "./nav.js";
import { useOnline } from "./online.js";
import type { SearchSource } from "./search.js";
import { useDailyStatus } from "./status.js";
import { prefersReducedMotion, usePageTransitions } from "./transitions.js";
import { DESKTOP_QUERY, useMediaQuery } from "./useMediaQuery.js";

/** Loaded on the first search, so React Aria's autocomplete stays out of the initial bundle. */
const GlobalSearch = lazy(() => import("./GlobalSearch.js"));
/** Service worker registration and update prompts; only the hosted web app has a service worker. */
const PwaPrompts = lazy(() => import("./PwaPrompts.js"));

function Icon({ name }: { name: string }) {
  const C = iconFor(name);
  return <C aria-hidden="true" />;
}

function toItem(entry: ShellEntry, current: ShellNavItem["current"]): ShellNavItem {
  return { id: entry.id, label: entry.label, href: entry.href, icon: <Icon name={entry.icon} />, current };
}

const isApple = () =>
  typeof navigator !== "undefined" && /Mac|iPhone|iPad|iPod/.test(navigator.platform || navigator.userAgent);

const RAIL_KEY = "dt-rail";
function readCollapsed(): boolean {
  try {
    return localStorage.getItem(RAIL_KEY) === "collapsed";
  } catch {
    return false;
  }
}

export interface ShellProps {
  nav: NavGroups;
  search: readonly SearchSource[];
  children: ReactNode;
}

export function Shell({ nav, search, children }: ShellProps) {
  const router = useRouter();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const shellNav = useMemo(() => buildShellNav(nav), [nav]);
  const place = findCurrent(pathname, shellNav);
  const desktop = useMediaQuery(DESKTOP_QUERY);
  const status = useDailyStatus();
  const avatar = useAvatar();
  const online = useOnline();
  const badges = useBadges();
  const [collapsed, setCollapsed] = useState(readCollapsed);
  const toggleRail = useCallback((next: boolean) => {
    setCollapsed(next);
    try {
      localStorage.setItem(RAIL_KEY, next ? "collapsed" : "open");
    } catch {
      // Private mode: the rail still toggles for this visit.
    }
  }, []);
  useEffect(() => {
    const id = window.setTimeout(primeBadges, 1500);
    return () => window.clearTimeout(id);
  }, []);
  useRouteFocus();
  usePageTransitions();
  // Catch the one-time install event early; the Profil screen (WS-09) offers it with useInstallPrompt().
  useEffect(() => {
    installStore();
  }, []);

  // Tabs keep their place within a visit: Medien returns to Hören if that was open last.
  const lastVisited = useRef(new Map<SectionId, string>());
  if (place.section) lastVisited.current.set(place.section.id, pathname);

  // Session mode: a counter, so overlapping session screens (during a transition) do not flicker the chrome.
  const [sessions, setSessions] = useState(0);
  const session = sessions > 0;
  const chrome = useMemo<AppChrome>(
    () => ({
      enterSession: () => {
        setSessions((n) => n + 1);
        let left = false;
        return () => {
          if (left) return;
          left = true;
          setSessions((n) => n - 1);
        };
      },
      goBack: (fallbackHref) => {
        if (router.history.canGoBack()) router.history.back();
        else void router.navigate({ to: fallbackHref, replace: true });
      },
    }),
    [router],
  );

  // Global search: ⌘K / Ctrl+K anywhere, or the search button. Mounted on first use, then kept.
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchUsed, setSearchUsed] = useState(false);
  const openSearch = useCallback(() => {
    setSearchUsed(true);
    setSearchOpen(true);
  }, []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === "k") {
        e.preventDefault();
        openSearch();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [openSearch]);
  const onSelect = useCallback(
    (result: SearchResult) => {
      setSearchOpen(false);
      void router.navigate({ href: result.href });
    },
    [router],
  );
  // Close the search on any navigation (the platform back button included).
  const lastPath = useRef(pathname);
  useEffect(() => {
    if (lastPath.current !== pathname) setSearchOpen(false);
    lastPath.current = pathname;
  }, [pathname]);

  const scrollToTop = useCallback(() => {
    window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? "auto" : "smooth" });
  }, []);

  const menuItems = shellNav.menu.map((e) => toItem(e, entryCurrent(e, place)));
  const tabs: ShellNavItem[] = shellNav.sections.map((s) => ({
    id: s.id,
    label: s.label,
    href: tabHref(s, lastVisited.current),
    icon: <Icon name={s.icon} />,
    emoji: SECTION_EMOJI[s.id],
    tone: s.id,
    current: tabCurrent(s, place),
  }));
  const rail: ShellNavItem[] = shellNav.sections.map((s) => ({
    id: s.id,
    label: s.label,
    href: tabHref(s, lastVisited.current),
    icon: <Icon name={s.icon} />,
    emoji: SECTION_EMOJI[s.id],
    badge: badges[s.id],
    tone: s.id,
    current: railCurrent(s, place),
    children: railChildren(s).map((e) => toItem(e, entryCurrent(e, place))),
  }));
  const profileDetail = menuItems.find((i) => i.current === "page")?.label ?? "Niveau, Ziele, Daten";
  const subNavSection = place.section && hasSubNav(place.section) ? place.section : undefined;

  return (
    <AppChromeContext.Provider value={chrome}>
      <div
        data-target={buildTarget}
        data-layout={session ? "session" : desktop ? "rail" : "tabs"}
        className="min-h-dvh text-ink lg:flex"
      >
        <SkipLink targetId={MAIN_ID} />
        {!session && desktop && (
          <NavRail
            items={rail}
            collapsed={collapsed}
            onCollapsedChange={toggleRail}
            header={
              collapsed ? (
                <>
                  <BrandLink name="none" />
                  <SearchButton onPress={openSearch} />
                </>
              ) : (
                <>
                  <BrandLink />
                  <SearchButton variant="field" onPress={openSearch} apple={isApple()} />
                  <OfflineBadge offline={!online} className="self-start" />
                </>
              )
            }
            footer={
              collapsed ? (
                <>
                  <DailyStatus goal={status.goal} streakDays={status.streakDays} variant="ring" />
                  <ProfileMenu items={menuItems} variant="rail" avatar={<Avatar name={avatar} size="md" />} />
                </>
              ) : (
                <>
                  <DailyStatus goal={status.goal} streakDays={status.streakDays} variant="row" />
                  <ProfileMenu
                    items={menuItems}
                    variant="row"
                    avatar={<Avatar name={avatar} size="md" />}
                    detail={profileDetail}
                  />
                </>
              )
            }
          />
        )}
        {!session && !desktop && (
          <>
            <AppHeader
              start={<BrandLink name="sm" />}
              end={
                <>
                  <OfflineBadge offline={!online} className="mr-1" />
                  <SearchButton onPress={openSearch} />
                  <DailyStatus goal={status.goal} streakDays={status.streakDays} className="px-1" />
                  <ProfileMenu items={menuItems} avatar={<Avatar name={avatar} size="sm" />} />
                </>
              }
            />
            {subNavSection && (
              <SubNav
                label={subNavSection.label}
                tone={subNavSection.id}
                items={subNavSection.entries.map((e) => toItem(e, entryCurrent(e, place)))}
              />
            )}
          </>
        )}
        <main
          id={MAIN_ID}
          tabIndex={-1}
          {...sectionScope(place.section?.id)}
          className="min-w-0 flex-1 pb-[calc(var(--app-bottom-inset,0px)+env(safe-area-inset-bottom))] focus-visible:outline-none"
        >
          {children}
        </main>
        {!session && !desktop && <TabBar items={tabs} onReselect={(item) => item.href === pathname && scrollToTop()} />}
        <ToastRegion />
        {buildTarget === "web" && (
          <Suspense fallback={null}>
            <PwaPrompts session={session} />
          </Suspense>
        )}
        {searchUsed && (
          <Suspense fallback={null}>
            <GlobalSearch
              isOpen={searchOpen}
              onOpenChange={setSearchOpen}
              sources={search}
              pages={shellNav}
              onSelect={onSelect}
            />
          </Suspense>
        )}
      </div>
    </AppChromeContext.Provider>
  );
}
