import type { Level, Scenario } from "@dt/core";
import {
  Button,
  Card,
  EmptyState,
  LevelBadge,
  ListPage,
  SearchField,
  SegmentedControl,
  SkeletonText,
  cx,
} from "@dt/ui";
import { useNavigate } from "@tanstack/react-router";
import { Sparkles, User } from "lucide-react";
import { useMemo, useState } from "react";
import { ScenarioStartDialog } from "./components/ScenarioStartDialog.js";
import { useScenarios } from "./data/useScenarios.js";

type TabMode = "scenarios" | "free" | "exam";
type LevelFilter = "all" | Level;
type GroupFilter = "all" | "alltag" | "beruf" | "studium" | "pruefung" | "kapitel";

const LEVEL_TABS: readonly { id: LevelFilter; label: string }[] = [
  { id: "all", label: "Alle" },
  { id: "A1", label: "A1" },
  { id: "A2", label: "A2" },
  { id: "B1", label: "B1" },
  { id: "B2", label: "B2" },
  { id: "C1", label: "C1" },
];

const GROUP_PILLS: readonly { id: GroupFilter; label: string }[] = [
  { id: "all", label: "Alle Bereiche" },
  { id: "alltag", label: "Alltag" },
  { id: "beruf", label: "Beruf" },
  { id: "studium", label: "Studium" },
  { id: "pruefung", label: "Prüfung" },
  { id: "kapitel", label: "Aus Kurs" },
];

export function HubPage() {
  const navigate = useNavigate();
  const scenariosData = useScenarios();

  const [activeTab, setActiveTab] = useState<TabMode>("scenarios");
  const [levelFilter, setLevelFilter] = useState<LevelFilter>("all");
  const [groupFilter, setGroupFilter] = useState<GroupFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedScenario, setSelectedScenario] = useState<Scenario | null>(null);

  const allScenarios = scenariosData.status === "ready" ? scenariosData.data.scenarios : [];
  const dailyQuestions = scenariosData.status === "ready" ? scenariosData.data.dailyQuestions : [];

  const filteredScenarios = useMemo(() => {
    return allScenarios.filter((s) => {
      // Tab filter
      if (activeTab === "exam" && s.group !== "pruefung") return false;
      if (activeTab === "scenarios" && s.group === "pruefung") return false;

      // Level filter
      if (levelFilter !== "all" && s.level !== levelFilter) return false;

      // Group filter
      if (groupFilter !== "all" && s.group !== groupFilter) return false;

      // Search query filter
      if (searchQuery.trim().length > 0) {
        const q = searchQuery.toLowerCase();
        const matchTitle = s.title.toLowerCase().includes(q);
        const matchSituation = s.situation.toLowerCase().includes(q);
        const matchPersona = s.persona?.name.toLowerCase().includes(q) || s.persona?.role.toLowerCase().includes(q);
        if (!matchTitle && !matchSituation && !matchPersona) return false;
      }

      return true;
    });
  }, [allScenarios, activeTab, levelFilter, groupFilter, searchQuery]);

  const handleStart = (opts: {
    difficulty: "einfach" | "normal" | "herausfordernd";
    coachingMode: "turn" | "session";
  }) => {
    if (!selectedScenario) return;
    const sId = selectedScenario.id;
    setSelectedScenario(null);
    navigate({
      to: "/sprechen/$scenarioId",
      params: { scenarioId: sId },
      search: { diff: opts.difficulty, mode: opts.coachingMode },
    });
  };

  if (scenariosData.status === "loading") {
    return (
      <ListPage title="Sprechen und Rollenspiel">
        <div aria-busy="true" className="flex flex-col gap-4">
          <SkeletonText lines={6} />
        </div>
      </ListPage>
    );
  }

  if (scenariosData.status === "error") {
    return (
      <ListPage title="Sprechen und Rollenspiel">
        <EmptyState
          title="Szenarien konnten nicht geladen werden"
          action={<Button onPress={scenariosData.retry}>Erneut versuchen</Button>}
        />
      </ListPage>
    );
  }

  return (
    <ListPage title="Sprechen und Rollenspiel">
      <div className="flex flex-col gap-6">
        {/* Intro Lead */}
        <p className="text-ink-2 text-sm leading-relaxed max-w-2xl">
          Echte deutsche Alltagsszenarien, Behördengespräche und Prüfungssituationen interaktiv üben. Mit natürlicher
          Konversation, Fehlerkorrektur und Feedback.
        </p>

        {/* Mode Switcher */}
        <SegmentedControl
          value={activeTab}
          onChange={(val) => setActiveTab(val as TabMode)}
          options={[
            { id: "scenarios", label: "Szenarien" },
            { id: "free", label: "Freies Gespräch & Tagesfrage" },
            { id: "exam", label: "Prüfungssimulation" },
          ]}
        />

        {/* Tab 2: Freies Gespräch & Tagesfrage */}
        {activeTab === "free" && (
          <div className="flex flex-col gap-5">
            {dailyQuestions.length > 0 && (
              <div className="rounded-2xl border border-line bg-surface-1 p-5 shadow-xs space-y-3">
                <div className="flex items-center gap-2">
                  <span className="flex size-7 items-center justify-center rounded-full bg-brand-soft text-brand">
                    <Sparkles className="size-4" />
                  </span>
                  <span className="font-bold text-xs uppercase tracking-wider text-brand">Frage des Tages</span>
                </div>
                <h3 className="font-bold text-ink text-lg leading-snug">{dailyQuestions[0]?.question}</h3>
                <p className="text-ink-2 text-xs">
                  Antworte in 3–5 Sätzen. Die KI hört zu, stellt Nachfragen und gibt dir Feedback.
                </p>
                <div className="pt-1">
                  <Button
                    variant="primary"
                    onPress={() => {
                      const freeScenario = allScenarios.find((s) => s.id === "g-frei") || allScenarios[0];
                      if (freeScenario) setSelectedScenario(freeScenario);
                    }}
                  >
                    Jetzt antworten
                  </Button>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[
                { title: "Urlaub & Reisen", desc: "Über Traumziele, Reiseerlebnisse und Planung sprechen." },
                {
                  title: "Arbeit & Karriere",
                  desc: "Zukunftspläne, Arbeitsalltag und berufliche Wünsche diskutieren.",
                },
                { title: "Kultur & Medien", desc: "Über Filme, Bücher, Musik und Lebensstile austauschen." },
                { title: "Umwelt & Zukunft", desc: "Meinungen zu Technologie, Klima und Gesellschaft teilen." },
              ].map((topic) => (
                <button
                  type="button"
                  key={topic.title}
                  onClick={() => {
                    const freeScenario = allScenarios.find((s) => s.id === "g-frei") || allScenarios[0];
                    if (freeScenario) setSelectedScenario(freeScenario);
                  }}
                  className="rounded-2xl border border-line bg-surface-1 p-5 flex flex-col justify-between text-left hover:border-brand hover:shadow-xs transition-all focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-brand"
                >
                  <div className="space-y-1.5">
                    <h4 className="font-bold text-ink text-base">{topic.title}</h4>
                    <p className="text-ink-2 text-xs">{topic.desc}</p>
                  </div>
                  <div className="pt-3 flex items-center gap-1 font-semibold text-xs text-brand">
                    <span>Gespräch starten</span>
                    <span>→</span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Tab 1 & Tab 3: Szenarien & Prüfungssimulation */}
        {activeTab !== "free" && (
          <div className="flex flex-col gap-4">
            {/* Filter controls */}
            <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
              {/* Level selector */}
              <div className="flex items-center gap-1 overflow-x-auto pb-1 sm:pb-0">
                {LEVEL_TABS.map((lvl) => (
                  <button
                    key={lvl.id}
                    type="button"
                    onClick={() => setLevelFilter(lvl.id)}
                    className={cx(
                      "rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors",
                      levelFilter === lvl.id
                        ? "bg-brand text-white shadow-xs"
                        : "bg-surface-2 text-ink-2 hover:bg-surface-3 hover:text-ink",
                    )}
                  >
                    {lvl.label}
                  </button>
                ))}
              </div>

              {/* Search field */}
              <div className="w-full sm:w-64">
                <SearchField
                  value={searchQuery}
                  onChange={setSearchQuery}
                  placeholder="Szenario oder Rolle suchen..."
                  aria-label="Szenarien durchsuchen"
                />
              </div>
            </div>

            {/* Category pills */}
            {activeTab === "scenarios" && (
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                {GROUP_PILLS.map((grp) => (
                  <button
                    key={grp.id}
                    type="button"
                    onClick={() => setGroupFilter(grp.id)}
                    className={cx(
                      "rounded-full border px-3 py-1 text-xs font-medium whitespace-nowrap transition-colors",
                      groupFilter === grp.id
                        ? "border-brand bg-brand-soft text-brand font-semibold"
                        : "border-line bg-surface-1 text-ink-2 hover:bg-surface-2",
                    )}
                  >
                    {grp.label}
                  </button>
                ))}
              </div>
            )}

            {/* Results count */}
            <div className="text-xs text-ink-3">
              {filteredScenarios.length} {filteredScenarios.length === 1 ? "Szenario" : "Szenarien"} gefunden
            </div>

            {/* Scenarios Grid */}
            {filteredScenarios.length === 0 ? (
              <EmptyState
                title="Keine Szenarien gefunden"
                description="Versuche einen anderen Filter oder ändere deinen Suchbegriff."
                action={
                  <Button
                    variant="ghost"
                    onPress={() => {
                      setLevelFilter("all");
                      setGroupFilter("all");
                      setSearchQuery("");
                    }}
                  >
                    Filter zurücksetzen
                  </Button>
                }
              />
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredScenarios.map((scenario) => {
                  const persona = scenario.persona;
                  return (
                    <Card
                      key={scenario.id}
                      as="div"
                      className="flex flex-col justify-between p-4 rounded-xl border border-line bg-surface-1 shadow-xs hover:border-brand/60 transition-colors"
                    >
                      <div className="space-y-2.5">
                        {/* Top badges */}
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5">
                            <LevelBadge level={scenario.level} />
                            <span className="rounded-md bg-surface-2 px-2 py-0.5 text-[11px] font-medium text-ink-3 uppercase tracking-wider">
                              {scenario.group}
                            </span>
                          </div>
                          {persona && (
                            <span className="rounded-md bg-surface-2 px-2 py-0.5 text-[11px] font-medium text-ink-2">
                              {persona.register === "du" ? "Du-Form" : "Sie-Form"}
                            </span>
                          )}
                        </div>

                        {/* Title & Situation */}
                        <div>
                          <h3 className="font-bold text-ink text-base leading-snug">{scenario.title}</h3>
                          <p className="text-ink-2 text-xs line-clamp-2 mt-1 leading-relaxed">{scenario.situation}</p>
                        </div>

                        {/* Persona Info */}
                        {persona && (
                          <div className="flex items-center gap-2 rounded-lg bg-surface-2/70 p-2 text-xs text-ink-2">
                            <User className="size-3.5 text-brand shrink-0" />
                            <span className="font-semibold text-ink">{persona.name}</span>
                            <span className="text-ink-3">({persona.role})</span>
                          </div>
                        )}
                      </div>

                      {/* Footer Info & Start Action */}
                      <div className="flex items-center justify-between border-t border-line/60 pt-3 mt-3">
                        <span className="text-xs text-ink-3">{scenario.goals.length} Gesprächsziele</span>
                        <Button variant="primary" onPress={() => setSelectedScenario(scenario)}>
                          Starten
                        </Button>
                      </div>
                    </Card>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Start Modal */}
      {selectedScenario && (
        <ScenarioStartDialog
          scenario={selectedScenario}
          isOpen={Boolean(selectedScenario)}
          onClose={() => setSelectedScenario(null)}
          onStart={handleStart}
        />
      )}
    </ListPage>
  );
}
