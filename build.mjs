// Builds dist/Deutsch-Trainer.html: one self-contained file (works offline, on any device).
// Usage: node build.mjs
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";

const read = p => readFileSync(new URL(p, import.meta.url), "utf8");

// Order matters: every file shares one scope, later files use constants from earlier ones.
const JS = [
  "src/js/00-core.js",
  "src/js/10-tables.js",
  "src/data/kasus.js",
  "src/data/verben.js",
  "src/data/satzbau.js",
  "src/data/extra.js",
  "src/data/redemittel.js",
  "src/data/redemittel-buch.js",
  "src/data/decks-pronomen.js",
  "src/data/buch-b2.js",
  "src/data/buch-c1.js",
  "src/data/sprechen.js",
  "src/data/kd/b2-01.js",
  "src/data/kd/b2-02.js",
  "src/data/kd/b2-03.js",
  "src/data/kd/b2-04.js",
  "src/data/kd/b2-05.js",
  "src/data/kd/b2-06.js",
  "src/data/kd/b2-07.js",
  "src/data/kd/b2-08.js",
  "src/data/kd/b2-09.js",
  "src/data/kd/b2-10.js",
  "src/data/kd/c1-01.js",
  "src/data/kd/c1-02.js",
  "src/data/kd/c1-03.js",
  "src/data/kd/c1-04.js",
  "src/data/kd/c1-05.js",
  "src/data/kd/c1-06.js",
  "src/data/kd/c1-07.js",
  "src/data/kd/c1-08.js",
  "src/data/kd/c1-09.js",
  "src/data/kd/c1-10.js",
  "src/data/wortschatz.js",
  "src/data/topics.js",
  "src/data/kurs.js",
  "src/data/grammatik.js",
  "src/js/20-state.js",
  "src/js/30-kasus-engine.js",
  "src/js/40-generic.js",
  "src/js/42-adapt.js",
  "src/js/45-ui.js",
  "src/js/50-hub.js",
  "src/js/52-heute-view.js",
  "src/js/55-kurs-view.js",
  "src/js/57-sprechen-view.js",
  "src/js/60-redemittel-view.js",
  "src/js/65-grammatik-view.js",
  "src/js/70-exam.js",
  "src/js/80-stats-nav.js",
  "src/js/85-sync.js",
  "src/js/90-init.js",
];

const js = '(function(){\n"use strict";\n' + JS.map(f => `/* ==== ${f} ==== */\n` + read(f)).join("\n") + "\n})();";
const html = read("src/index.html")
  .replace("/*__CSS__*/", () => read("src/styles.css"))
  .replace("/*__JS__*/", () => js);

mkdirSync(new URL("dist/", import.meta.url), { recursive: true });
writeFileSync(new URL("dist/Deutsch-Trainer.html", import.meta.url), html);
console.log(`dist/Deutsch-Trainer.html  ${(html.length / 1024).toFixed(0)} KB  (eigenständig, offline)`);

// Fassung für die Veröffentlichung als Artifact: ohne <html>/<head>/<body>, die liefert die Plattform.
const head = html.slice(html.indexOf("<head>") + 6, html.indexOf("</head>"));
const keep = [head.match(/<title>[\s\S]*?<\/title>/)[0], ...head.match(/<link[^>]*fonts\.(googleapis|gstatic)[^>]*>/g), head.match(/<style>[\s\S]*<\/style>/)[0]];
const body = html.slice(html.indexOf("<body>") + 6, html.lastIndexOf("</body>"));
const fragment = keep.join("\n") + "\n" + body.trim() + "\n";
writeFileSync(new URL("dist/artifact.html", import.meta.url), fragment);
console.log(`dist/artifact.html         ${(fragment.length / 1024).toFixed(0)} KB  (zum Veröffentlichen)`);
