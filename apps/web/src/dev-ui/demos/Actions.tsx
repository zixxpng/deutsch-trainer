import { Button, Card, Chip, ChipGroup, IconButton, Link, SegmentedControl, Toggle } from "@dt/ui";
import { ArrowRight, Bookmark, Plus, Settings, Trash2 } from "lucide-react";
import { useState } from "react";
import { Demo, DemoGroup, Row } from "./parts.js";

export function ActionsDemo() {
  const [level, setLevel] = useState<"A2" | "B1" | "B2">("B1");
  const [pending, setPending] = useState(false);
  return (
    <DemoGroup title="Aktionen">
      <Demo
        title="Button"
        note="primary, secondary, ghost, danger; raised auf getönten Flächen; md und lg; deaktiviert, wird geladen."
      >
        <Row>
          <Button>Prüfen</Button>
          <Button variant="secondary">Überspringen</Button>
          <Button variant="ghost">Später</Button>
          <Button variant="danger">
            <Trash2 aria-hidden="true" />
            Fortschritt löschen
          </Button>
        </Row>
        <Row>
          <Button size="lg">
            Weiter
            <ArrowRight aria-hidden="true" />
          </Button>
          <Button isDisabled>Deaktiviert</Button>
          <Button
            variant="secondary"
            isPending={pending}
            onPress={() => {
              setPending(true);
              window.setTimeout(() => setPending(false), 1500);
            }}
          >
            Speichern
          </Button>
        </Row>
        <Button size="lg" fullWidth className="sm:max-w-sm">
          Runde starten
        </Button>
        <Card tone="highlight" className="max-w-md">
          <p className="text-sm">Tipp: Lern das Nomen immer mit Artikel.</p>
          <Row>
            <Button variant="raised">Zu den Artikeln</Button>
          </Row>
        </Card>
      </Demo>

      <Demo title="IconButton" note="Immer mit Namen; der Name erscheint als Tooltip bei Hover und Tastaturfokus.">
        <Row>
          <IconButton label="Neue Karte" icon={<Plus />} />
          <IconButton label="Merken" icon={<Bookmark />} variant="secondary" />
          <IconButton label="Einstellungen" icon={<Settings />} variant="primary" />
          <IconButton label="Nicht verfügbar" icon={<Plus />} isDisabled />
        </Row>
      </Demo>

      <Demo title="Link">
        <p className="max-w-reader">
          Im Fließtext: <Link href="/grammatik">Grammatik nachschlagen</Link>, extern:{" "}
          <Link href="https://klexikon.zum.de" isExternal>
            Klexikon
          </Link>
          , ruhig:{" "}
          <Link variant="quiet" href="/kurs">
            zum Kurs
          </Link>
          .
        </p>
      </Demo>

      <Demo title="SegmentedControl" note="Eine Wahl aus wenigen kurzen Optionen; Pfeiltasten wechseln.">
        <SegmentedControl
          aria-label="Niveau"
          options={[
            { id: "A2", label: "A2" },
            { id: "B1", label: "B1" },
            { id: "B2", label: "B2" },
          ]}
          value={level}
          onChange={setLevel}
        />
        <SegmentedControl
          aria-label="Ansicht"
          fullWidth
          defaultValue="liste"
          options={[
            { id: "liste", label: "Liste" },
            { id: "karten", label: "Karten" },
            { id: "aus", label: "Gesperrt", isDisabled: true },
          ]}
        />
      </Demo>

      <Demo title="Toggle" note="Ein Schalter für Einstellungen; die ganze Zeile ist die Fläche.">
        <div className="flex max-w-md flex-col rounded-lg bg-surface shadow-card px-4 py-2">
          <Toggle defaultSelected description="Jeden Abend um 19 Uhr">
            Erinnerung
          </Toggle>
          <Toggle>Ton bei richtigen Antworten</Toggle>
          <Toggle isDisabled>Synchronisation (nicht verfügbar)</Toggle>
        </div>
      </Demo>

      <Demo title="Chip" note="Filter ein und aus; ausgewählt mit Häkchen.">
        <ChipGroup aria-label="Themen" defaultSelectedKeys={["kasus"]}>
          <Chip id="kasus">Kasus</Chip>
          <Chip id="verben">Verben</Chip>
          <Chip id="konnektoren">Konnektoren</Chip>
          <Chip id="wortstellung">Wortstellung</Chip>
          <Chip id="aus" isDisabled>
            Bald
          </Chip>
        </ChipGroup>
      </Demo>
    </DemoGroup>
  );
}
