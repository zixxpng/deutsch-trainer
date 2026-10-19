# Deutsch-Trainer B2 · C1

Adaptiver Trainer für B2 und C1, geordnet nach den Kapiteln von *Aspekte neu*: Grammatik, Wortschatz, Lesen, Sprechen und Schreiben.

## Benutzen

- **Einfach öffnen:** [`dist/Deutsch-Trainer.html`](dist/Deutsch-Trainer.html) herunterladen und im Browser öffnen. Eine einzige Datei, funktioniert offline auf Handy und Laptop. Der Fortschritt bleibt im Browser; unter *Heute → Statistik und Einstellungen → Sicherung* lässt er sich als Text auf ein anderes Gerät übertragen.
- **Mit Claude:** `dist/artifact.html` als Artifact auf claude.ai veröffentlichen (Fähigkeiten `db`, `user`, `sample`). Dann wird der Fortschritt mit dem Konto synchronisiert, und im Bereich *Sprechen* spielt Claude das Gegenüber im Rollenspiel und gibt Feedback zu Texten. Ohne Claude gibt es dort eine Textauswertung und eine Musterlösung.

*An adaptive German trainer for learners at B2 and C1 level (UI in German). Open `dist/Deutsch-Trainer.html` in any browser; no installation needed.*

## Aufbau

| Bereich | Inhalt |
| --- | --- |
| Heute | Tagesplan (Wiederholen, Grammatik, Wortschatz, Lesen, Sprechen, Frage des Tages), Niveau pro Bereich, Einstufungstest, Statistik und Einstellungen |
| Kurs | 20 Kapitel: Auftakt, vier Module pro Kapitel mit Lesetext und Fragen, Wortschatz, Sprechaufgaben, Porträt, Film, Grammatik, Prüfungsbezug |
| Üben | 75 Themen, die sich anpassen: Runden à 10 Aufgaben, Wiederholungen, gemischtes Üben, Prüfungssimulation |
| Sprechen | 112 Szenarien (Rollenspiel, frei sprechen, schreiben), Frage des Tages, Redemittel; mit Claude: Gegenüber im Rollenspiel und ausführliches Feedback |
| Grammatik | 52 Regelseiten mit Tabellen, Suche und Verweis auf Kapitel und Übungen |

## So passt sich der Trainer an

- **Sicherheit pro Thema:** ein Elo-Wert, der mit jeder Antwort steigt oder sinkt, gewichtet nach Schwierigkeit. Ziel: Aufgaben, die man zu etwa 70 % schafft.
- **Übungsform nach Niveau:** Auswählen → selbst schreiben (mit Grundform oder Anfangsbuchstaben) → ganzen Satz umformen. Kasus wählt die Form ebenfalls automatisch.
- **Wiederholung (Leitner):** Falsches kommt am nächsten Tag wieder, Sicheres nach 3, 7, 14, 30, 60 Tagen. Sicher Gekonntes taucht bis dahin nicht mehr auf.
- **Einstufung:** 18 Aufgaben, die je nach Antwort leichter oder schwerer werden; setzt die Startwerte und empfiehlt ein Kapitel.

## Quellcode

```
src/index.html        Gerüst der Seite
src/styles.css        Gestaltung (Farben und Schriften als Tokens oben)
src/data/             Inhalte: Übungsbanken, Kurs, Wortschatz, Grammatik, Redemittel
  buch-b2.js          neue Übungen zu den B2-Grammatikpunkten
  buch-c1.js          neue Übungen zu den C1-Grammatikpunkten
  kurs.js             Kapitel, Grammatik-Zuordnung, Strategien
  kd/b2-01 … c1-10    Kapitelinhalte: Module, Lesetexte mit Fragen, Wortschatz, Szenarien, Porträt, Film
  sprechen.js         allgemeine Szenarien und Fragen des Tages
  wortschatz.js       Kapitelwortschatz (plus Wörter aus kd/), Generator
  grammatik.js        Regelseiten
  redemittel*.js      Wendungen
  topics.js           Übungsthemen, Niveau, Regel-Kurzfassung
src/js/               Ablauf: Übungs-Engine, Anpassung (42-adapt.js), Ansichten, Navigation, Synchronisation
build.mjs             baut beide Dateien in dist/
```

Neu bauen nach einer Änderung:

```bash
node build.mjs
```

`dist/Deutsch-Trainer.html` ist die eigenständige Datei, `dist/artifact.html` die Fassung zum Veröffentlichen.

## Lizenz

MIT, siehe [LICENSE](LICENSE). *Aspekte neu* ist ein Lehrwerk des Klett-Verlags; dieses Projekt ist davon unabhängig und enthält keine Inhalte aus den Büchern, nur eigene Texte und Übungen zu den Kapitelthemen.
