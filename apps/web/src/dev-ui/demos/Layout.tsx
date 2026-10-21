import {
  Button,
  Card,
  Dialog,
  DialogTrigger,
  IconButton,
  List,
  ListItem,
  Popover,
  Section,
  SegmentedControl,
  Sheet,
  ToastRegion,
  Toggle,
  Tooltip,
  TooltipTrigger,
  createToastQueue,
  showToast,
} from "@dt/ui";
import { BookOpen, Info, MessageSquare, Trash2 } from "lucide-react";
import { Demo, DemoGroup, Row } from "./parts.js";

// The gallery has its own toast queue so it never shares messages with the app's region.
const galleryToasts = createToastQueue();

export function LayoutDemo() {
  return (
    <>
      <DemoGroup title="Layout">
        <Demo
          title="Card"
          note="surface auf der Seite, inset in einer Fläche, highlight für eine Regel oder einen Tipp."
        >
          <div className="grid gap-3 md:grid-cols-3">
            <Card>
              <h4 className="type-subheading">Heute</h4>
              <p className="text-ink-2 text-sm">3 von 5 Aufgaben erledigt.</p>
            </Card>
            <Card tone="highlight">
              <h4 className="type-subheading">Regel</h4>
              <p className="text-sm">Nach „wegen“ steht im Schriftlichen der Genitiv.</p>
            </Card>
            <Card>
              <Card tone="inset">
                <p className="text-sm">Eine Fläche in der Fläche.</p>
              </Card>
            </Card>
          </div>
        </Demo>

        <Demo
          title="ListItem"
          note="Statisch, als Link oder als Button; Zeilen trennen sich durch Ton, nicht durch Linien."
        >
          <List aria-label="Beispiele" className="max-w-xl" stagger="gallery-list">
            <ListItem leading={<BookOpen />} title="Kapitel 1" subtitle="Arbeitswelt im Wandel" href="/kurs" />
            <ListItem leading={<MessageSquare />} title="Rollenspiel" subtitle="Beim Bürgeramt" href="/sprechen" />
            <ListItem leading={<Trash2 />} title="Verlauf löschen" onPress={() => {}} />
            <ListItem title="Version" trailing="2.0.0" />
          </List>
        </Demo>

        <Demo title="Section" note="Ein benannter Bereich mit Überschrift, Beschreibung und Aktionen.">
          <Card>
            <Section
              level={3}
              title="Wortschatz"
              description="20 neue Wörter in diesem Kapitel"
              actions={<Button variant="secondary">Üben</Button>}
            >
              <p className="text-sm">Inhalt des Bereichs.</p>
            </Section>
          </Card>
        </Demo>
      </DemoGroup>

      <DemoGroup title="Überlagerungen">
        <Demo title="Dialog" note="Fokus wandert hinein und zurück; Escape schließt.">
          <Row>
            <DialogTrigger>
              <Button variant="danger">Fortschritt löschen …</Button>
              <Dialog
                role="alertdialog"
                isDismissable={false}
                title="Fortschritt löschen?"
                description="Alle Ergebnisse auf diesem Gerät werden gelöscht. Das kann nicht rückgängig gemacht werden."
                actions={({ close }) => (
                  <>
                    <Button variant="secondary" onPress={close}>
                      Abbrechen
                    </Button>
                    <Button variant="danger" onPress={close}>
                      Löschen
                    </Button>
                  </>
                )}
              />
            </DialogTrigger>
            <DialogTrigger>
              <Button variant="secondary">Hinweis zeigen</Button>
              <Dialog title="Neu im Kurs" actions={({ close }) => <Button onPress={close}>Verstanden</Button>}>
                <p>Kapitel 4 ist jetzt freigeschaltet.</p>
              </Dialog>
            </DialogTrigger>
          </Row>
        </Demo>

        <Demo title="Sheet" note="Am Handy unten, ab 768 px als Seitenleiste.">
          <DialogTrigger>
            <Button variant="secondary">Filter öffnen</Button>
            <Sheet
              title="Filter"
              description="Welche Übungen möchtest du sehen?"
              actions={({ close }) => <Button onPress={close}>Anwenden</Button>}
            >
              <SegmentedControl
                aria-label="Niveau"
                fullWidth
                defaultValue="b1"
                options={[
                  { id: "a2", label: "A2" },
                  { id: "b1", label: "B1" },
                  { id: "b2", label: "B2" },
                ]}
              />
              <div className="flex flex-col">
                <Toggle defaultSelected>Nur fällige Aufgaben</Toggle>
                <Toggle>Mit Hörtexten</Toggle>
              </div>
            </Sheet>
          </DialogTrigger>
        </Demo>

        <Demo title="Popover und Tooltip">
          <Row>
            <DialogTrigger>
              <Button variant="ghost">
                <Info aria-hidden="true" />
                Was ist ein Konnektor?
              </Button>
              <Popover title="Konnektor">
                <p className="text-sm">Ein Wort, das Sätze verbindet, zum Beispiel „weil“, „obwohl“ oder „deshalb“.</p>
              </Popover>
            </DialogTrigger>
            <TooltipTrigger>
              <Button variant="secondary">Mit Tooltip</Button>
              <Tooltip>Kurzer Hinweis zur Aktion</Tooltip>
            </TooltipTrigger>
            <IconButton label="Hilfe" icon={<Info />} />
          </Row>
        </Demo>

        <Demo title="Toast" note="Kurze Rückmeldung unten in der Mitte; pausiert bei Hover und Fokus.">
          <Row>
            <Button
              variant="secondary"
              onPress={() =>
                showToast(
                  { title: "Gespeichert", description: "12 Karten im Deck „Alltag“", tone: "ok" },
                  { queue: galleryToasts },
                )
              }
            >
              Erfolg melden
            </Button>
            <Button
              variant="secondary"
              onPress={() =>
                showToast(
                  { title: "Import fehlgeschlagen", description: "Die Datei ist kein Anki-Deck.", tone: "bad" },
                  { queue: galleryToasts, timeout: 0 },
                )
              }
            >
              Fehler melden
            </Button>
            <Button
              variant="ghost"
              onPress={() => showToast({ title: "Neue Version verfügbar" }, { queue: galleryToasts })}
            >
              Hinweis
            </Button>
          </Row>
          <ToastRegion queue={galleryToasts} />
        </Demo>
      </DemoGroup>
    </>
  );
}
