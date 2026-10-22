import fs from "node:fs";
import path from "node:path";

const SCENARIOS_DIR = path.resolve("content/scenarios");

function deriveLearnerRole(s) {
  const text = `${s.title} ${s.situation}`.toLowerCase();
  if (text.includes("arzt") || text.includes("beschwerden") || text.includes("praxis")) return "Patient/in";
  if (text.includes("vermieter") || text.includes("wohnung") || text.includes("heizung") || text.includes("miet"))
    return "Mieter/in";
  if (text.includes("bürgeramt") || text.includes("behörde") || text.includes("amt") || text.includes("melde"))
    return "Bürger/in";
  if (text.includes("restaurant") || text.includes("café") || text.includes("kellner") || text.includes("essen"))
    return "Gast";
  if (text.includes("nachbar")) return "Nachbar/in";
  if (text.includes("bewerbung") || text.includes("vorstellungsgespräch")) return "Bewerber/in";
  if (
    text.includes("diskussion") ||
    text.includes("kurskollege") ||
    text.includes("kursteilnehmer") ||
    text.includes("sprachkurs")
  )
    return "Kursteilnehmer/in";
  if (
    text.includes("chefin") ||
    text.includes("chef") ||
    text.includes("kollege") ||
    text.includes("kollegin") ||
    text.includes("büro") ||
    text.includes("aufzug")
  )
    return "Mitarbeiter/in";
  if (text.includes("wg") || text.includes("mitbewohner")) return "Mitbewohner/in";
  if (text.includes("kunde") || text.includes("geschäft") || text.includes("bäcker")) return "Kunde / Kundin";
  if (text.includes("universität") || text.includes("studium") || text.includes("professor") || text.includes("dozent"))
    return "Studierende/r";
  if (text.includes("prüfer") || text.includes("prüfung")) return "Prüfungskandidat/in";
  if (s.type === "monolog") return "Vortragende/r";
  if (s.type === "text") return "Verfasser/in";
  return "Gesprächspartner/in";
}

function derivePersona(s) {
  if (s.type !== "dialog") return undefined;
  const roleText = s.partnerRole || "";
  const opening = s.opening || "Guten Tag.";

  // Extract name & role
  let name = "Gesprächspartner";
  let role = "Gesprächspartner";

  if (roleText.includes("Hausärztin Dr. Ahrens")) {
    name = "Dr. Ahrens";
    role = "Hausärztin";
  } else if (roleText.includes("Vermieter Herr Schulz")) {
    name = "Herr Schulz";
    role = "Vermieter";
  } else if (roleText.includes("Sachbearbeiterin Frau Peters")) {
    name = "Frau Peters";
    role = "Sachbearbeiterin";
  } else if (roleText.includes("Chefin, Frau Sommer")) {
    name = "Frau Sommer";
    role = "Chefin";
  } else if (roleText.includes("Kollege Jan")) {
    name = "Jan";
    role = "Kollege";
  } else if (roleText.includes("Mitbewohner Luca")) {
    name = "Luca";
    role = "Mitbewohner";
  } else if (roleText.includes("Nachbarin Frau Meyer")) {
    name = "Frau Meyer";
    role = "Nachbarin";
  } else if (roleText.includes("Kellner")) {
    name = "Marco";
    role = "Kellner";
  } else if (roleText.includes("Personalverantwortliche") || roleText.includes("Personal")) {
    name = "Frau Weber";
    role = "Personalverantwortliche";
  } else if (roleText.includes("Prüfer") || roleText.includes("Prüferin")) {
    name = "Dr. Müller";
    role = "Prüfer/in";
  } else if (roleText.includes("Kursteilnehmerin") || roleText.includes("Kollegin")) {
    name = "Sara";
    role = "Kursteilnehmerin";
  } else if (roleText.includes("Kurskollege") || roleText.includes("Kollege")) {
    name = "Florian";
    role = "Kurskollege";
  } else {
    // Try regex
    const m = roleText.match(/(?:Der|Die|Ein|Eine)\s+([A-ZÄÖÜ][a-zäöüß]+(?:\s+[A-ZÄÖÜ][a-zäöüß]+)*)/);
    if (m) {
      role = m[1];
      const nameMatch = roleText.match(/(?:Herr|Frau|Dr\.)\s+[A-ZÄÖÜ][a-zäöüß]+/);
      name = nameMatch ? nameMatch[0] : role;
    }
  }

  // Register
  const register =
    (opening.includes("du") ||
      opening.includes("dir") ||
      opening.includes("dein") ||
      opening.includes("Hallo") ||
      opening.includes("Hey") ||
      opening.includes("Hi") ||
      roleText.includes("du")) &&
    !opening.includes("Sie") &&
    !opening.includes("Ihnen") &&
    !opening.includes("Ihre")
      ? "du"
      : "Sie";

  // Traits
  const traits = [];
  const lowerRole = roleText.toLowerCase();
  if (lowerRole.includes("ruhig")) traits.push("ruhig");
  if (lowerRole.includes("gründlich")) traits.push("gründlich");
  if (lowerRole.includes("freundlich")) traits.push("freundlich");
  if (lowerRole.includes("hartnäckig")) traits.push("hartnäckig");
  if (lowerRole.includes("kompromissbereit")) traits.push("kompromissbereit");
  if (lowerRole.includes("zurückhaltend")) traits.push("zurückhaltend");
  if (lowerRole.includes("defensiv")) traits.push("defensiv");
  if (lowerRole.includes("direkt")) traits.push("direkt");
  if (lowerRole.includes("hilfsbereit")) traits.push("hilfsbereit");
  if (lowerRole.includes("streng")) traits.push("korrekt");
  if (lowerRole.includes("gesprächig")) traits.push("gesprächig");
  if (traits.length === 0) traits.push("aufmerksam", "sachlich");
  if (traits.length === 1) traits.push("realistisch");

  // Speaking style
  const speakingStyle = roleText.includes(":")
    ? `${roleText.split(":")[1].trim().replace(/\.$/, "")}.`
    : `${name} spricht klar, situationsbezogen und antwortet authentisch auf jede Äußerung.`;

  // Hidden agenda
  let hiddenAgenda = undefined;
  if (lowerRole.includes("versucht") || lowerRole.includes("hinauszuzögern")) {
    hiddenAgenda = "Versucht zunächst Zeit zu gewinnen oder den Aufwand gering zu halten.";
  } else if (lowerRole.includes("fehlt") || lowerRole.includes("verlangt")) {
    hiddenAgenda = "Besteht auf korrekte Unterlagen und offizielle Vorgaben.";
  } else if (lowerRole.includes("eigene ideen") || lowerRole.includes("gegensvorschläge")) {
    hiddenAgenda = "Möchte eigene Vorstellungen durchsetzen, lässt sich aber mit guten Argumenten überzeugen.";
  }

  return {
    name,
    role,
    register,
    traits,
    speakingStyle,
    hiddenAgenda,
    opening,
  };
}

function deriveLevelConstraints(level) {
  switch (level) {
    case "A1":
      return "Präsens und einfaches Perfekt, kurze Sätze (unter 10 Wörter), elementarer Alltagswortschatz.";
    case "A2":
      return "Einfache Haupt- und Nebensätze (weil, dass, wenn), Perfekt, geläufige Höflichkeitsformen.";
    case "B1":
      return "Zusammenhängende Rede, Nebensätze mit obwohl/damit, Begründungen und Vergleiche.";
    case "B2":
      return "Differenzierte Meinungsäußerung, Konjunktiv II, gehobener Alltagswortschatz, Redemittel.";
    case "C1":
      return "Nuancierte Argumentation, idiomatische Wendungen, Registerwechsel, komplexe Satzstrukturen.";
    default:
      return "Passende Satzstrukturen und Wortschatz für das jeweilige Sprachniveau.";
  }
}

function convertScenario(s) {
  const points = s.points || [];
  const goals = points.map((p, idx) => ({
    id: `g${idx + 1}`,
    text: p,
  }));

  // Ensure >= 3 goals
  if (goals.length < 3) {
    goals.push({ id: `g${goals.length + 1}`, text: "Gespräch zusammenfassen oder nächste Schritte klären" });
  }

  const learnerRole = deriveLearnerRole(s);
  const persona = derivePersona(s);

  let stages = undefined;
  if (s.type === "dialog") {
    const half = Math.ceil(goals.length / 2);
    const g1Ids = goals.slice(0, half).map((g) => g.id);
    const g2Ids = goals.slice(half).map((g) => g.id);
    stages = [
      {
        id: "einstieg",
        goalIds: g1Ids,
        complication: "Der Gesprächspartner hakt genau nach und bittet um detaillierte Informationen.",
      },
      {
        id: "vertiefung",
        goalIds: g2Ids,
        complication: "Es muss ein konkreter Kompromiss oder ein verbindliches Ergebnis vereinbart werden.",
      },
    ];
  }

  const v2 = {
    id: s.id,
    level: s.level,
    group: s.group,
    ...(s.chapterId ? { chapterId: s.chapterId } : {}),
    type: s.type,
    title: s.title,
    situation: s.situation,
    learnerRole,
    ...(persona ? { persona } : {}),
    goals,
    ...(stages ? { stages } : {}),
    levelConstraints: deriveLevelConstraints(s.level),
    redemittel: s.redemittel || [],
    ...(s.grammarFocus ? { grammarFocus: s.grammarFocus } : {}),
    ...(s.minWords !== undefined ? { minWords: s.minWords } : {}),
    ...(s.model ? { model: s.model } : {}),
    ...(s.example ? { example: s.example } : {}),
    source: s.source,
  };

  return v2;
}

function run() {
  const files = [];
  function scan(dir) {
    for (const f of fs.readdirSync(dir)) {
      const p = path.join(dir, f);
      if (fs.statSync(p).isDirectory()) scan(p);
      else if (f.endsWith(".json") && f !== "groups.json" && f !== "daily-questions.json") files.push(p);
    }
  }
  scan(SCENARIOS_DIR);

  let totalScenarios = 0;
  for (const file of files) {
    const raw = JSON.parse(fs.readFileSync(file, "utf8"));
    const updated = {
      scenarios: raw.scenarios.map(convertScenario),
    };
    totalScenarios += updated.scenarios.length;
    fs.writeFileSync(file, `${JSON.stringify(updated, null, 2)}\n`, "utf8");
    console.log(`Updated ${path.relative(process.cwd(), file)} (${updated.scenarios.length} scenarios)`);
  }

  console.log(`Successfully migrated ${totalScenarios} scenarios across ${files.length} files.`);
}

run();
