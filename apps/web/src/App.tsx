import type { FeatureId } from "@dt/core";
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
  MessageSquare,
  Mic,
  User,
} from "lucide-react";
import type React from "react";
import { useState } from "react";
import { featureRegistry, getNavItems } from "./features/registry.js";
import { buildTarget } from "./target.js";

const ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  Calendar,
  BookOpen,
  Dumbbell,
  BookMarked,
  Layers,
  Glasses,
  Headphones,
  Mic,
  GraduationCap,
  User,
  MessageSquare,
  Compass,
};

export function App() {
  const [activeTab, setActiveTab] = useState<FeatureId>("heute");
  const { tabs, rails, menus } = getNavItems();

  const currentFeature = featureRegistry.find((f) => f.id === activeTab) ?? featureRegistry[0];
  const Component = currentFeature?.component ?? (() => null);

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col md:flex-row">
      {/* Sidebar for Desktop */}
      <aside className="w-full md:w-64 bg-zinc-900 border-r border-zinc-800 flex flex-col shrink-0">
        <div className="p-4 border-b border-zinc-800 flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-lg tracking-tight bg-gradient-to-r from-emerald-400 to-teal-300 bg-clip-text text-transparent">
                Deutsch-Trainer
              </span>
              <span className="text-xs px-2 py-0.5 rounded-full font-medium bg-emerald-950 text-emerald-400 border border-emerald-800">
                2.0
              </span>
            </div>
            <p className="text-xs text-zinc-500 mt-0.5">
              Target: <span className="text-zinc-400 font-mono">{buildTarget}</span>
            </p>
          </div>
        </div>

        {/* Primary Tabs */}
        <div className="p-3">
          <p className="text-[11px] font-semibold text-zinc-500 uppercase tracking-wider px-3 mb-2">Hauptbereiche</p>
          <nav className="space-y-1">
            {tabs.map((tab) => {
              const Icon = (tab.nav?.icon && ICONS[tab.nav.icon]) || BookMarked;
              const isActive = activeTab === tab.id;
              return (
                <button
                  type="button"
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium transition-colors ${
                    isActive
                      ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                      : "text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/50"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {tab.nav?.label}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Secondary Skills / Rail */}
        <div className="p-3 border-t border-zinc-800/60">
          <p className="text-[11px] font-semibold text-zinc-500 uppercase tracking-wider px-3 mb-2">Fertigkeiten</p>
          <nav className="space-y-1">
            {rails.map((item) => {
              const Icon = (item.nav?.icon && ICONS[item.nav.icon]) || BookMarked;
              const isActive = activeTab === item.id;
              return (
                <button
                  type="button"
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium transition-colors ${
                    isActive
                      ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                      : "text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/50"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {item.nav?.label}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Menu items */}
        <div className="mt-auto p-3 border-t border-zinc-800">
          <nav className="space-y-1">
            {menus.map((item) => {
              const Icon = (item.nav?.icon && ICONS[item.nav.icon]) || User;
              const isActive = activeTab === item.id;
              return (
                <button
                  type="button"
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-medium transition-colors ${
                    isActive ? "bg-zinc-800 text-zinc-100" : "text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/50"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {item.nav?.label}
                </button>
              );
            })}
          </nav>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 overflow-y-auto">
        <Component />
      </main>
    </div>
  );
}
