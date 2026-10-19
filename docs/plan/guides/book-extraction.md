# Book analysis and extraction (A1, A2, B1)

How WS-08 lane 8a turns the owner's textbooks into a syllabus the platform can follow, **without copying any book content**.
The output is structure only: chapter numbers and titles, themes, communicative goals, grammar points, vocabulary fields,
text types and exam tasks. Everything learners see is written new.

Run this when the owner provides the books. It costs nothing: all tools are free and run locally; page reading is done by a
Claude Code subagent (part of the owner's Claude plan, no API key).

## 0. Rules

- Books stay in `books/` (git-ignored). Never commit, upload or share them, never paste their pages into external services.
- Raw extraction output (text, OCR, page images) stays in `books/extracted/` (git-ignored).
- Only `content/levels/<level>/syllabus.yaml` and `content/levels/progression.yaml` are committed, and they contain short
  titles and lists, no sentences from the books.
- Never copy texts, dialogues, exercises, example sentences, images, audio transcripts or solutions.
- Word lists in the books are used for **coverage checks** only (are our chapter words appropriate?), not copied into the repo.

## 1. Intake

1. Owner places the PDFs in `books/<level>/`, e.g. `books/a1/<series>-a1-kursbuch.pdf`, `books/a1/<series>-a1-arbeitsbuch.pdf`.
   The course book (Kursbuch) is the main source; the workbook (Arbeitsbuch) only helps identify exercise types per chapter.
2. Create `books/manifest.yaml` (git-ignored):

```yaml
- file: a1/<series>-a1-kursbuch.pdf
  series: <name>          # e.g. the textbook series
  level: A1               # A1, A2, B1 (some series split A1.1 / A1.2)
  part: kursbuch          # kursbuch | arbeitsbuch | intensivtrainer | other
  edition: <year or ISBN>
  pages: <count>
  layer: <text|scanned|mixed>   # filled in by step 2
```

## 2. Triage each PDF

Tools: `poppler` (`pdfinfo`, `pdftotext`, `pdftoppm`, `pdffonts`), Python 3.

| Check | Command | Result |
| --- | --- | --- |
| Page count, metadata | `pdfinfo book.pdf` | pages, producer |
| Text layer present? | `pdffonts book.pdf` (fonts listed = text) and `pdftotext -f 10 -l 12 book.pdf - \| wc -c` | > ~500 characters per page = text layer |
| Text quality | read 2–3 pages of `pdftotext -layout` output | umlauts correct, columns not interleaved |
| Scanned pages | pages with ~0 characters | need OCR or visual reading |

Record `layer` in the manifest. Many beginner books are image-heavy with text boxes; expect "mixed".

## 3. Find the structure pages

Every series has the same landmarks. Locate their page ranges first (a subagent can read pages directly with the Read tool,
up to 20 pages per call):

| Landmark | Typical place | What we take |
| --- | --- | --- |
| Inhaltsverzeichnis (table of contents) | first 2–8 pages | chapter numbers, titles, page ranges, per-chapter columns (Kommunikation / Sprachhandlungen, Grammatik, Wortschatz, Aussprache, Landeskunde, Prüfungstraining) |
| Chapter opener (Lektion/Kapitel start) | first page of each chapter | learning goals ("Lernziele", can-do statements), topic |
| Grammar boxes / "Grammatik" summary page per chapter | end of each chapter | names of grammar points (not the explanations) |
| Grammatikübersicht (appendix) | end of book | grammar point names and order, cross-check |
| Redemittel / "Kommunikation" summary | end of chapters or appendix | communicative functions (e.g. "nach dem Weg fragen") |
| Alphabetische Wortliste / Wortschatz per chapter | appendix | words with chapter numbers → coverage check only |
| Prüfungstraining / Modelltest pages | between chapters or appendix | exam task types per chapter |
| Transkriptionen, Lösungen | appendix | **skip** |

Write the page ranges into `books/extracted/<file>.landmarks.json`.

## 4. Extract

Choose per landmark, in this order of preference:

1. **Visual reading by a subagent** (best for tables of contents and chapter openers, which have complex layouts):
   the subagent reads the PDF pages (Read tool with a page range) and writes the structured fields directly.
   Fast and accurate for the 20–40 structure pages of a book.
2. **Text layer**: `pdftotext -layout -f <first> -l <last> book.pdf books/extracted/<file>-p<first>-<last>.txt`
   for appendices like the grammar overview and word list.
3. **OCR for scanned pages** (only where 1 and 2 don't work, e.g. long scanned word lists):
   - render: `pdftoppm -r 300 -png -f <first> -l <last> book.pdf books/extracted/img/p`
   - macOS: `ocrmac` (Apple Vision; worked on this machine in version 1; install in a Python venv: `python3 -m venv .venv && .venv/bin/pip install ocrmac`)
   - otherwise Tesseract with German data: `tesseract p-012.png - -l deu --psm 4`
     (on this Mac Homebrew failed to install Tesseract earlier; use `ocrmac` here, Tesseract in Linux CI if needed)
   - check umlauts and ß in the output; fix systematic OCR errors with a small replacement list.

## 5. Structure per chapter

For every chapter, fill this shape (short phrases, our own wording where the book uses full sentences):

```yaml
# content/levels/a1/syllabus.yaml  (committed)
series: <name>              # optional, can stay generic in the public repo
level: A1
chapters:
  - n: 3
    title: "Essen und Trinken"          # short chapter title or our own short title
    themes: [Lebensmittel, Einkaufen, Mahlzeiten]
    goals:                               # communicative goals, rephrased as can-do statements
      - über Essgewohnheiten sprechen
      - im Geschäft nach Preisen fragen
    grammar: [akkusativ-unbestimmt, verb-moegen, ja-nein-doch]   # topic ids from progression.yaml
    vocab_fields: [Lebensmittel, Mengenangaben, Preise]
    text_types: [Einkaufszettel, Speisekarte, kurzer Dialog]
    pronunciation: [Umlaut ü]
    exam: [Start Deutsch 1 Lesen Teil 2]
    landeskunde: [Einkaufen in Deutschland]
    book_pages: "34-45"                  # for traceability only
```

Rules: grammar points become **topic ids** (map to existing ids where possible; new ids go into `progression.yaml`);
can-do goals are rephrased; vocabulary fields are category names, not word lists.

## 6. Map and analyse

1. **Grammar progression**: merge all levels into `content/levels/progression.yaml` (topic id, level, first chapter,
   prerequisite topics, existing generator id or "new").
2. **Gap analysis**: list grammar points with no generator yet (→ WS-08 lane 8e), themes with no scenario (→ 8b–8d, WS-04),
   exam task types without practice (→ WS-10).
3. **Vocabulary coverage** (local only): extract the book's chapter word list into `books/extracted/<series>-words.json`
   (git-ignored). After WS-08 writes our chapter vocabulary, run `pnpm content:coverage <level>`: it reports how many of the
   book's chapter words our chapter covers (target ≥ 80 %) and which frequent words are missing. Missing words are added with
   our own definitions and examples; the book list itself is never committed.
4. **Level check**: compare chapter grammar with CEFR descriptors and exam specifications for that level; flag anything
   unusually early or late.

## 7. Quality checks

- Chapter count and titles match the table of contents.
- Every chapter has themes, ≥ 2 goals, grammar ids, vocabulary fields.
- Every grammar id exists in `progression.yaml`.
- Spot check: for 3 random chapters, the subagent re-reads the chapter pages and confirms the syllabus entry (no missing grammar point).
- Owner review: one pass over `syllabus.yaml` per level (owner confirms or corrects; WS-08 content work starts after this).

## 8. Effort

| Step | Per book |
| --- | --- |
| Triage + landmarks | 10–20 minutes |
| TOC + chapter openers by visual reading | 20–40 minutes |
| OCR of appendices (if scanned) | 10–30 minutes on Apple Silicon |
| Structuring + mapping | 30–60 minutes |
| Owner review | 15 minutes per level |

## 9. Hand-off

When `syllabus.yaml` for a level is confirmed, WS-08 lanes 8b–8d start writing chapters for that level, WS-08e builds missing
generators, WS-04 adds scenarios for uncovered themes, and WS-06 picks YouTube channels matching the themes.
