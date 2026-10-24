// "Über und Lizenzen". WS-11 (legal, launch) completes it; content licences of daily articles, videos and the
// lexicon are shown next to each item, as the content rules require.

import { Link, List, ListItem, ListPage, Section } from "@dt/ui";

const FONTS = [
  {
    name: "Atkinson Hyperlegible Next",
    copyright: "Copyright 2020–2024 The Atkinson Hyperlegible Next Project Authors",
    url: "https://github.com/googlefonts/atkinson-hyperlegible-next",
  },
  {
    name: "Literata",
    copyright: "Copyright 2017 The Literata Project Authors",
    url: "https://github.com/googlefonts/literata",
  },
];

const LIBRARIES: readonly [string, string][] = [
  ["React", "MIT"],
  ["React Aria Components", "Apache 2.0"],
  ["TanStack Router und Query", "MIT"],
  ["Dexie", "Apache 2.0"],
  ["Zod", "MIT"],
  ["fflate", "MIT"],
  ["Lucide Icons", "ISC"],
  ["Microsoft Fluent Emoji (3D-Bilder)", "MIT"],
  ["Tailwind CSS", "MIT"],
];

export function LicensesPage() {
  return (
    <ListPage
      title="Über und Lizenzen"
      lead="Der Deutsch-Trainer ist kostenlos, braucht kein Konto und speichert alles nur auf deinem Gerät."
      back={{ href: "/profil", label: "Profil" }}
    >
      <Section title="Die App">
        <p className="max-w-reader">
          Der Programmcode steht unter der MIT-Lizenz. Es gibt keine Werbung, keine Auswertung und keine Konten. Daten
          verlassen dein Gerät nur, wenn du neue Tagesinhalte lädst, ein Video abspielst oder einen KI-Anbieter nutzt,
          den du selbst eingerichtet hast.
        </p>
      </Section>

      <Section
        title="Schriften"
        description="Beide Schriften sind in der App enthalten und werden von keinem anderen Server geladen."
      >
        <List>
          {FONTS.map((f) => (
            <ListItem key={f.name} title={f.name} subtitle={`${f.copyright}. SIL Open Font License 1.1`} />
          ))}
        </List>
        <p className="text-sm">
          Die Lizenz:{" "}
          <Link href="https://openfontlicense.org/open-font-license-official-text/" isExternal>
            SIL Open Font License 1.1
          </Link>
        </p>
      </Section>

      <Section title="Inhalte">
        <p className="max-w-reader">
          Die Kursinhalte, Übungen und Erklärungen sind eigene Texte des Projekts. Artikel und Videos aus dem Netz
          zeigen ihre Quelle und Lizenz direkt beim Inhalt; urheberrechtlich geschützte Texte erscheinen nur als
          Überschrift, kurzer Anriss und Link. Wörterbuchdaten aus Wiktionary stehen unter CC BY-SA. Anki-Stapel, die du
          importierst, gehören dir und bleiben auf deinem Gerät.
        </p>
      </Section>

      <Section title="Verwendete Bibliotheken">
        <List>
          {LIBRARIES.map(([name, license]) => (
            <ListItem key={name} title={name} trailing={license} />
          ))}
        </List>
      </Section>
    </ListPage>
  );
}
