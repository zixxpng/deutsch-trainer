# Deutsch-Trainer B2 · C1

Adaptiver Trainer für B2 und C1, geordnet nach den Kapiteln von *Aspekte neu*: Grammatik, Wortschatz, Lesen, Sprechen und Schreiben.

## Benutzen

- **Einfach öffnen:** [`legacy/dist/Deutsch-Trainer.html`](legacy/dist/Deutsch-Trainer.html) herunterladen und im Browser öffnen. Eine einzige Datei, funktioniert offline auf Handy und Laptop. Der Fortschritt bleibt im Browser; unter *Heute → Statistik und Einstellungen → Sicherung* lässt er sich als Text auf ein anderes Gerät übertragen.
- **Mit Claude:** `legacy/dist/artifact.html` als Artifact auf claude.ai veröffentlichen (Fähigkeiten `db`, `user`, `sample`). Dann wird der Fortschritt mit dem Konto synchronisiert, und im Bereich *Sprechen* spielt Claude das Gegenüber im Rollenspiel und gibt Feedback zu Texten. Ohne Claude gibt es dort eine Textauswertung und eine Musterlösung.

*An adaptive German trainer for learners at B2 and C1 level (UI in German). Open `legacy/dist/Deutsch-Trainer.html` in any browser; no installation needed.*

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

## Quellcode (Legacy-Version)
 
```
legacy/src/index.html   Gerüst der Seite
legacy/src/styles.css   Gestaltung (Farben und Schriften als Tokens oben)
legacy/src/data/        Inhalte: Übungsbanken, Kurs, Wortschatz, Grammatik, Redemittel
legacy/src/js/          Ablauf: Übungs-Engine, Anpassung, Ansichten, Navigation
legacy/build.mjs        baut beide Dateien in legacy/dist/
```

Neu bauen nach einer Änderung:

```bash
pnpm --filter @dt/legacy build
```

`legacy/dist/Deutsch-Trainer.html` ist die eigenständige Datei, `legacy/dist/artifact.html` die Fassung zum Veröffentlichen.

## Lizenz

MIT, siehe [LICENSE](LICENSE). *Aspekte neu* ist ein Lehrwerk des Klett-Verlags; dieses Projekt ist davon unabhängig und enthält keine Inhalte aus den Büchern, nur eigene Texte und Übungen zu den Kapitelthemen.
