// Placeholder shell from WS-00. WS-01 replaces it with the real shell (bottom tabs on phones, rail on desktop).

import { Link } from "@tanstack/react-router";
import {
  BookMarked,
  BookOpen,
  Calendar,
  Compass,
  Dumbbell,
  Glasses,
  GraduationCap,
  Headphones,
  Layers,
  type LucideIcon,
  MessageSquare,
  Mic,
  User,
} from "lucide-react";
import type { ReactNode } from "react";
import { buildTarget } from "../target.js";
import type { NavEntry, NavGroups } from "./nav.js";

const ICONS: Record<string, LucideIcon> = {
  BookMarked,
  BookOpen,
  Calendar,
  Compass,
  Dumbbell,
  Glasses,
  GraduationCap,
  Headphones,
  Layers,
  MessageSquare,
  Mic,
  User,
};

function NavList({ items }: { items: NavEntry[] }) {
  return (
    <ul className="flex flex-wrap gap-1 md:flex-col">
      {items.map((item) => {
        const Icon = ICONS[item.icon] ?? BookMarked;
        return (
          <li key={item.id}>
            <Link
              to={item.href}
              activeOptions={{ exact: item.href === "/" }}
              className="flex min-h-11 items-center gap-3 rounded-lg px-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
              activeProps={{ className: "bg-hl font-semibold text-hl-ink" }}
              inactiveProps={{ className: "text-ink-muted hover:bg-surface-2 hover:text-ink" }}
            >
              <Icon aria-hidden="true" className="size-5 shrink-0" />
              {item.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export function Shell({ nav, children }: { nav: NavGroups; children: ReactNode }) {
  return (
    <div data-target={buildTarget} className="min-h-dvh bg-bg text-ink md:flex">
      <header className="bg-surface px-3 pt-[max(1rem,env(safe-area-inset-top))] pb-3 md:min-h-dvh md:w-64 md:shrink-0">
        <p className="px-3 pb-3 text-lg font-semibold">Deutsch-Trainer</p>
        <nav aria-label="Hauptnavigation" className="space-y-1 md:space-y-4">
          <NavList items={nav.tab} />
          <NavList items={nav.rail} />
          <NavList items={nav.menu} />
        </nav>
      </header>
      <main className="min-w-0 flex-1 pb-[env(safe-area-inset-bottom)]">{children}</main>
    </div>
  );
}
