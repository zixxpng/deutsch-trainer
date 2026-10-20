import {
  Button,
  Card,
  DashboardCell,
  DashboardGrid,
  InstallCard,
  Link,
  List,
  ListItem,
  ListPage,
  MasterDetail,
  OfflineBadge,
  ProgressBar,
  ReaderLayout,
  SegmentedControl,
  SessionLayout,
  StatTile,
} from "@dt/ui";
import { BookOpen, Newspaper } from "lucide-react";
import { type ReactNode, useState } from "react";
import { Demo, DemoGroup } from "./parts.js";

/** A page template inside the gallery: the page background, set off from the gallery by a tone step. */
function Frame({ children, label }: { children: ReactNode; label: string }) {
  return (
    <section aria-label={label} className="overflow-hidden rounded-xl bg-surface-3 p-1.5">
      <div className="overflow-hidden rounded-lg bg-bg">{children}</div>
    </section>
  );
}

const ARTICLES = [
  { id: "markt", title: "Der Wochenmarkt zieht um", meta: "A2 · 2 Minuten" },
  { id: "rad", title: "Mit dem Rad zur Arbeit", meta: "B1 · 4 Minuten" },
  { id: "bib", title: "Die Bibliothek öffnet länger", meta: "A2 · 2 Minuten" },
];

function ReaderBody({ level = 3 }: { level?: 1 | 2 | 3 }) {
  return (
    <ReaderLayout
      level={level}
      title="Die Bibliothek öffnet länger"
      meta={<span>A2 · 2 Minuten</span>}
      footer="Beispieltext des Deutsch-Trainers, eigens für die Komponentenübersicht geschrieben."
    >
      <p>
        Ab Montag hat die Stadtbibliothek länger geöffnet. Von Montag bis Freitag kann man jetzt bis 20 Uhr kommen, am
        Samstag bis 16 Uhr. Viele Studentinnen und Studenten freuen sich darüber, denn sie lernen gern dort.
      </p>
      <p>
        Die Bibliothek hat auch einen neuen Raum für Gruppen. Dort darf man leise sprechen und zusammen arbeiten. Wer
        den Raum nutzen möchte, reserviert ihn am Eingang oder am Telefon.
      </p>
    </ReaderLayout>
  );
}

function MasterDetailDemo() {
  const [selected, setSelected] = useState<string | null>(null);
  const article = ARTICLES.find((a) => a.id === selected);
  return (
    <MasterDetail
      masterLabel="Artikel"
      detailLabel="Artikel lesen"
      master={
        <List aria-label="Artikel von heute">
          {ARTICLES.map((a) => (
            <ListItem
              key={a.id}
              leading={<Newspaper />}
              title={a.title}
              subtitle={a.meta}
              onPress={() => setSelected(a.id)}
              {...(a.id === selected ? { trailing: <span className="font-semibold text-ink">Geöffnet</span> } : {})}
            />
          ))}
        </List>
      }
      detail={
        article ? (
          <Card>
            <Button variant="ghost" onPress={() => setSelected(null)} className="self-start md:hidden">
              Zurück zur Liste
            </Button>
            <h4 className="type-heading">{article.title}</h4>
            <p className="text-ink-2">{article.meta}</p>
          </Card>
        ) : null
      }
      placeholder={
        <Card tone="inset" className="items-center py-10 text-center text-ink-2">
          Wähle einen Artikel aus der Liste.
        </Card>
      }
    />
  );
}

export function TemplatesDemo() {
  const [level, setLevel] = useState<"B2" | "C1">("B2");
  return (
    <DemoGroup
      title="Seitenvorlagen"
      description="Fertige Seitenlayouts aus @dt/ui: gleiche Breiten, Ränder, Überschriften und Zurück-Verhalten auf jeder Seite."
    >
      <Demo title="ListPage" note="Kopf mit Titel, Einleitung und Aktionen, darunter Filter und die Liste.">
        <Frame label="Beispiel ListPage">
          <ListPage
            level={3}
            title="Kurs"
            lead="Zehn Kapitel pro Niveau, mit Grammatik, Wortschatz und Redemitteln."
            actions={<Button variant="secondary">Weiterlernen</Button>}
            toolbar={
              <SegmentedControl
                aria-label="Niveau"
                options={[
                  { id: "B2", label: "B2" },
                  { id: "C1", label: "C1" },
                ]}
                value={level}
                onChange={setLevel}
              />
            }
          >
            <List aria-label={`Kapitel ${level}`}>
              <ListItem leading={<BookOpen />} title="Kapitel 1" subtitle="Leben in der Stadt" href="/kurs" />
              <ListItem leading={<BookOpen />} title="Kapitel 2" subtitle="Arbeit und Beruf" href="/kurs" />
            </List>
          </ListPage>
        </Frame>
      </Demo>

      <Demo
        title="MasterDetail"
        note="Ab 768 px Liste und Inhalt nebeneinander; auf dem Handy erst die Liste, dann der Inhalt mit Zurück."
      >
        <Frame label="Beispiel MasterDetail">
          <MasterDetailDemo />
        </Frame>
      </Demo>

      <Demo title="ReaderLayout" note="Literata, höchstens 68 Zeichen pro Zeile, Quelle unter dem Text.">
        <Frame label="Beispiel ReaderLayout">
          <ReaderBody />
        </Frame>
      </Demo>

      <Demo
        title="SessionLayout"
        note="Für Übungsrunden, Rollenspiele und Wiederholungen: ohne Tab-Leiste, mit Fortschritt und Beenden."
      >
        <Frame label="Beispiel SessionLayout">
          <SessionLayout
            hideAppChrome={false}
            level={3}
            title="Konjunktiv II"
            progress={{ value: 3, max: 10, label: "3 von 10" }}
            onExit={() => {}}
            footer={
              <>
                <Button variant="secondary">Überspringen</Button>
                <Button>Prüfen</Button>
              </>
            }
          >
            <p className="type-sentence">Wenn ich mehr Zeit hätte, würde ich öfter lesen.</p>
          </SessionLayout>
        </Frame>
        <Link href="/dev/session" variant="quiet" className="self-start">
          Als ganze Seite öffnen
        </Link>
      </Demo>

      <Demo title="DashboardGrid" note="Eine Spalte auf dem Handy, zwei ab 768 px, drei ab 1280 px.">
        <Frame label="Beispiel DashboardGrid">
          <div className="p-4 md:p-6">
            <DashboardGrid>
              <DashboardCell span={2}>
                <Card className="h-full">
                  <h4 className="type-subheading">Dein Plan für heute</h4>
                  <ProgressBar label="Erledigt" value={2} maxValue={5} valueLabel="2 von 5" />
                </Card>
              </DashboardCell>
              <DashboardCell>
                <StatTile label="Serie" value="4 Tage" hint="Weiter so: morgen sind es 5." />
              </DashboardCell>
              <DashboardCell>
                <StatTile label="Karten fällig" value="18" />
              </DashboardCell>
              <DashboardCell>
                <StatTile label="Wörter gelernt" value="240" trend="up" />
              </DashboardCell>
              <DashboardCell>
                <StatTile label="Minuten diese Woche" value="85" trend="flat" />
              </DashboardCell>
            </DashboardGrid>
          </div>
        </Frame>
      </Demo>
      <Demo
        title="InstallCard und OfflineBadge"
        note="Für Profil (WS-09): die App installieren oder auf iOS zum Home-Bildschirm hinzufügen; Offline-Hinweis im Kopf."
      >
        <div className="grid gap-3 md:grid-cols-3">
          <InstallCard state="available" onInstall={() => {}} level={3} />
          <InstallCard state="ios" onInstall={() => {}} level={3} />
          <InstallCard state="installed" onInstall={() => {}} level={3} />
        </div>
        <OfflineBadge offline className="self-start" />
      </Demo>
    </DemoGroup>
  );
}
