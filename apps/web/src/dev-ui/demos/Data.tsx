import {
  ArticleTag,
  Bars,
  Button,
  EmptyState,
  LevelBadge,
  Loading,
  ProgressBar,
  ProgressRing,
  Skeleton,
  SkeletonText,
  Sparkline,
  StatTile,
  Tab,
  TabList,
  TabPanel,
  Tabs,
} from "@dt/ui";
import { Layers } from "lucide-react";
import { useState } from "react";
import { Demo, DemoGroup, Row } from "./parts.js";

const MINUTES = [12, 0, 25, 18, 9, 30, 22, 0, 15, 28, 11, 20, 26, 17].map((value, i) => ({
  label: `${i + 6}. Okt.`,
  value,
}));

const WORDS = [40, 52, 49, 61, 70, 66, 82, 90].map((value, i) => ({ label: `Woche ${i + 1}`, value }));

export function DataDemo() {
  const [loading, setLoading] = useState(true);
  return (
    <DemoGroup title="Daten">
      <Demo title="Tabs" note="Ansichten derselben Seite; Pfeiltasten wechseln.">
        <Tabs>
          <TabList aria-label="Lesen">
            <Tab id="heute">Heute</Tab>
            <Tab id="archiv">Archiv</Tab>
            <Tab id="gespeichert">Gespeichert</Tab>
            <Tab id="gesperrt" isDisabled>
              Bald
            </Tab>
          </TabList>
          <TabPanel id="heute">
            <p className="rounded-md bg-surface p-4">Drei neue Artikel für dein Niveau.</p>
          </TabPanel>
          <TabPanel id="archiv">
            <p className="rounded-md bg-surface p-4">Artikel der letzten 30 Tage.</p>
          </TabPanel>
          <TabPanel id="gespeichert">
            <p className="rounded-md bg-surface p-4">Noch nichts gespeichert.</p>
          </TabPanel>
        </Tabs>
      </Demo>

      <Demo title="ProgressBar und ProgressRing">
        <div className="flex max-w-md flex-col gap-4">
          <ProgressBar label="Tagesziel" value={3} maxValue={5} valueLabel="3 von 5" />
          <ProgressBar label="Kapitel 2" value={100} tone="ok" />
          <ProgressBar label="Deck wird importiert" isIndeterminate />
        </div>
        <Row>
          <ProgressRing aria-label="Tagesziel" value={60} size="sm" />
          <ProgressRing aria-label="Kapitel 3" value={35} />
          <ProgressRing aria-label="Tagesziel erreicht" value={100} tone="ok" size="lg" />
          <ProgressRing aria-label="Noch nicht begonnen" value={0} />
        </Row>
      </Demo>

      <Demo
        title="LevelBadge und ArticleTag"
        note="Der Ton vertieft sich von A nach C; die Artikel-Tönung steht immer mit dem Artikel."
      >
        <Row>
          <LevelBadge level="A1" />
          <LevelBadge level="A2" />
          <LevelBadge level="B1" />
          <LevelBadge level="B2" />
          <LevelBadge level="C1" />
          <LevelBadge level="C2" />
        </Row>
        <Row>
          <span className="inline-flex items-center gap-2 font-serif text-lg">
            <ArticleTag article="der" /> Tisch
          </span>
          <span className="inline-flex items-center gap-2 font-serif text-lg">
            <ArticleTag article="die" /> Lampe
          </span>
          <span className="inline-flex items-center gap-2 font-serif text-lg">
            <ArticleTag article="das" /> Fenster
          </span>
        </Row>
      </Demo>

      <Demo
        title="StatTile, Sparkline, Bars"
        note="Eine Reihe pro Diagramm, Werte auch als Tabelle; Hover und Tastatur zeigen denselben Tooltip."
      >
        <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
          <StatTile label="Tage in Folge" value="12" trend="up" hint="+2 seit Montag" />
          <StatTile label="Wörter gelernt" value="318" />
          <StatTile label="Minuten heute" value="17" trend="flat" />
          <StatTile
            label="Wörter pro Woche"
            value="90"
            trend="up"
            chart={<Sparkline title="Gelernte Wörter pro Woche, letzte 8 Wochen" data={WORDS} />}
          />
        </div>
        <div className="max-w-xl rounded-lg bg-surface shadow-card p-4">
          <h4 className="mb-3 font-semibold text-sm">Minuten pro Tag, letzte 14 Tage</h4>
          <Bars title="Minuten pro Tag, letzte 14 Tage" data={MINUTES} labelHeader="Tag" valueHeader="Minuten" />
        </div>
      </Demo>

      <Demo title="EmptyState">
        <EmptyState
          icon={<Layers />}
          level={3}
          title="Noch keine Karten"
          description="Importiere ein Anki-Deck oder starte mit den Grammatikkarten deines Niveaus."
          action={<Button>Deck importieren</Button>}
        />
      </Demo>

      <Demo title="Skeleton und Loading" note="Platzhalter beim Laden; Screenreader hören einmal „Wird geladen …“.">
        <Row>
          <Button variant="secondary" onPress={() => setLoading((l) => !l)}>
            {loading ? "Laden beenden" : "Laden zeigen"}
          </Button>
        </Row>
        <Loading
          isLoading={loading}
          className="max-w-md rounded-lg bg-surface shadow-card p-4"
          skeleton={
            <div className="flex flex-col gap-3">
              <Skeleton className="h-6 w-2/5" />
              <SkeletonText lines={3} />
            </div>
          }
        >
          <h4 className="type-subheading">Artikel des Tages</h4>
          <p className="mt-2 text-ink-2 text-sm">Die Stadtbibliothek öffnet am Samstag länger.</p>
        </Loading>
      </Demo>
    </DemoGroup>
  );
}
