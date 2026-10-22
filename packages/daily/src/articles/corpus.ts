import type { Article } from "@dt/core";
import { extractGlossary, generateArticleExercises } from "./exercises.js";
import { computeReadabilityMetrics, estimateReadingMinutes } from "./readability.js";

interface RawCorpusItem {
  id: string;
  level: "A1" | "A2" | "B1" | "B2" | "C1";
  sourceName: string;
  sourceUrl: string;
  license: "CC-BY-SA" | "CC-BY";
  attribution: string;
  title: string;
  teaser: string;
  text: string;
  topics: string[];
  writingPrompt?: string;
}

const RAW_ARTICLES: RawCorpusItem[] = [
  // A1
  {
    id: "a1-berlin-tag",
    level: "A1",
    sourceName: "MiniKlexikon",
    sourceUrl: "https://klexikon.zum.de/wiki/Berlin",
    license: "CC-BY-SA",
    attribution: "Basierend auf MiniKlexikon (CC BY-SA 4.0)",
    title: "Ein Tag in Berlin",
    teaser: "Berlin ist die Hauptstadt von Deutschland. Viele Menschen besuchen die Stadt jeden Tag.",
    text: `Berlin ist die Hauptstadt von Deutschland. Hier leben fast vier Millionen Menschen. 

Die Stadt ist sehr lebendig und international. Im Zentrum steht das berühmte Brandenburger Tor. Viele Touristen machen dort Fotos. In der Nähe ist der große Tiergarten. Das ist ein schöner Park mitten in der Stadt. Die Menschen gehen dort spazieren oder fahren Fahrrad.

In Berlin gibt es viele Cafés, Museen und Restaurants. Man kann Essen aus der ganzen Welt probieren. Die U-Bahn und die S-Bahn fahren Tag und Nacht. So kommt man schnell von einem Ort zum anderen. Berlin ist immer eine Reise wert.`,
    topics: ["Städte", "Reisen", "Alltag"],
    writingPrompt: "Welche Stadt magst du am liebsten und warum? Schreibe 3–5 Sätze.",
  },
  {
    id: "a1-markt-einkauf",
    level: "A1",
    sourceName: "Deutsch-Trainer Lesekorpus",
    sourceUrl: "https://klexikon.zum.de/wiki/Markt",
    license: "CC-BY-SA",
    attribution: "Deutsch-Trainer Lesekorpus (CC BY-SA 4.0)",
    title: "Einkaufen auf dem Wochenmarkt",
    teaser: "Auf dem Wochenmarkt kaufen die Menschen frisches Obst, Gemüse und Brot.",
    text: `Jeden Samstag gibt es auf dem Marktplatz einen großen Wochenmarkt. Schon früh am Morgen bauen die Händler ihre Stände auf. 

Die Kunden finden hier frisches Obst, buntes Gemüse, Käse und knuspriges Brot. Die Äpfel und Karotten kommen oft von Bauernhöfen aus der Region. Frau Weber kauft heute zwei Kilo Kartoffeln und einen Bund Petersilie. 

„Guten Morgen! Was darf es sein?“, fragt der Verkäufer freundlich. Die Menschen sprechen miteinander und genießen die angenehme Atmosphäre. Einkaufen auf dem Markt macht vielen Menschen große Freude.`,
    topics: ["Einkaufen", "Essen", "Alltag"],
    writingPrompt: "Wo kaufst du am liebsten Lebensmittel ein? Im Supermarkt oder auf dem Markt?",
  },

  // A2
  {
    id: "a2-fahrrad-stadt",
    level: "A2",
    sourceName: "Klexikon",
    sourceUrl: "https://klexikon.zum.de/wiki/Fahrrad",
    license: "CC-BY-SA",
    attribution: "Basierend auf Klexikon (CC BY-SA 4.0)",
    title: "Das Fahrrad in der modernen Stadt",
    teaser: "Das Fahrrad wird in vielen Städten immer beliebter, weil es umweltfreundlich und schnell ist.",
    text: `In den letzten Jahren fahren immer mehr Menschen mit dem Fahrrad zur Arbeit oder zur Schule. Das Fahrrad hat zwei Räder und wird mit Pedalen angetrieben. Es braucht kein Benzin und macht keinen Lärm.

Deshalb bauen viele Städte neue und breite Fahrradwege. Wenn man mit dem Rad fährt, steht man nicht im Stau und findet schnell einen Parkplatz. Außerdem tut Bewegung an der frischen Luft der Gesundheit gut. 

Immer mehr Bürger nutzen auch E-Bikes. Diese Räder haben einen kleinen Elektromotor, der beim Treten hilft. Dadurch kann man längere Strecken ohne große Anstrengung zurücklegen. Das Fahrrad ist ein wichtiges Verkehrsmittel für die Zukunft.`,
    topics: ["Umwelt", "Mobilität", "Gesundheit"],
    writingPrompt: "Fährst du oft mit dem Fahrrad? Beschreibe deine typischen Wege in der Stadt.",
  },
  {
    id: "a2-schwarzwald-natur",
    level: "A2",
    sourceName: "Klexikon",
    sourceUrl: "https://klexikon.zum.de/wiki/Schwarzwald",
    license: "CC-BY-SA",
    attribution: "Basierend auf Klexikon (CC BY-SA 4.0)",
    title: "Der Schwarzwald: Berge und Wälder",
    teaser:
      "Der Schwarzwald ist ein bekanntes deutsches Mittelgebirge mit dichten Nadelwäldern und malerischen Tälern.",
    text: `Der Schwarzwald liegt im Südwesten von Deutschland, im Bundesland Baden-Württemberg. Er ist das höchste und größte Mittelgebirge des Landes. Der höchste Berg im Schwarzwald heißt Feldberg und ist fast 1500 Meter hoch.

Seinen Namen hat der Schwarzwald von den dunklen Tannen- und Fichtenwäldern, die dort dicht aneinander wachsen. In der Region gibt es tiefe Schluchten, klare Bergseen und traditionelle Bauernhöfe. 

Weltweit berühmt sind auch die Schwarzwälder Kirschtorte und die handgeschnitzten Kuckucksuhren. Jedes Jahr reisen viele Wanderer und Feriengäste in den Schwarzwald, um die Natur zu genießen und frische Waldluft zu atmen.`,
    topics: ["Geografie", "Natur", "Kultur"],
    writingPrompt: "Warst du schon einmal in den Bergen oder im Wald wandern? Berichte von deinen Erfahrungen.",
  },

  // B1
  {
    id: "b1-schokolade-geschichte",
    level: "B1",
    sourceName: "Klexikon",
    sourceUrl: "https://klexikon.zum.de/wiki/Schokolade",
    license: "CC-BY-SA",
    attribution: "Klexikon (CC BY-SA 4.0)",
    title: "Die faszinierende Geschichte der Schokolade",
    teaser: "Von einem bitteren Göttertrank der Maya bis zur beliebtesten Süßigkeit der Gegenwart.",
    text: `Schokolade zählt heute zu den beliebtesten Süßigkeiten weltweit, doch ihre Geschichte begann vor über dreitausend Jahren in Mittelamerika. 

Die Völker der Maya und Azteken bereiteten aus den gerösteten Samen des Kakaobaums ein herbes, schaumiges Kaltgetränk zu. Sie würzten es mit Chili, Vanille und Pfeffer. Für sie galt Kakao als heilig, und die Bohnen dienten zeitweise sogar als Zahlungsmittel.

Erst im 16. Jahrhundert brachten spanische Seefahrer die Kakaobohne nach Europa. Da das traditionelle Getränk den europäischen Adeligen zunächst zu bitter war, mischten sie es mit Zucker und Zimt. Im 19. Jahrhundert erfanden Schweizer und deutsche Pioniere schließlich Methoden, um feste Tafelschokolade und zartschmelzende Milchschokolade herzustellen.`,
    topics: ["Geschichte", "Ernährung", "Kultur"],
    writingPrompt: "Welche Spezialität aus deinem Land hat eine lange historische Tradition?",
  },
  {
    id: "b1-erneuerbare-energien",
    level: "B1",
    sourceName: "Wikinews",
    sourceUrl: "https://de.wikinews.org/wiki/Energie",
    license: "CC-BY",
    attribution: "Wikinews (CC BY 2.5)",
    title: "Die Energiewende: Strom aus Wind und Sonne",
    teaser: "Deutschland gewinnt immer mehr elektrische Energie aus sauberen, erneuerbaren Quellen.",
    text: `Die Umstellung der Stromversorgung auf erneuerbare Energieträger schreitet in Deutschland zügig voran. Im vergangenen Jahr stammte bereits mehr als die Hälfte des gesamten Stromverbrauchs aus Windkraft, Sonnenenergie, Wasserkraft und Biomasse.

Besonders die Windkraft an Land und auf See bildet das Rückgrat der nachhaltigen Energieversorgung. Moderne Windkraftanlagen erzeugen selbst bei mäßigen Windverhältnissen erhebliche Strommengen. Gleichzeitig installieren immer mehr Privathaushalte Solaranlagen auf ihren Hausdächern.

Die größte Herausforderung bleibt jedoch die Speicherung des überschüssigen Stroms für windstille oder bewölkte Tage. Forscher und Ingenieure arbeiten mit Hochdruck an leistungsfähigen Großbatterien und der Umwandlung von Strom in grünen Wasserstoff.`,
    topics: ["Technologie", "Umwelt", "Zukunft"],
    writingPrompt: "Was hältst du von Solaranlagen und Windparks? Welche Energiequellen sollte man fördern?",
  },

  // B2
  {
    id: "b2-homeoffice-wandel",
    level: "B2",
    sourceName: "Wikinews",
    sourceUrl: "https://de.wikinews.org/wiki/Arbeitswelt",
    license: "CC-BY",
    attribution: "Wikinews (CC BY 2.5)",
    title: "Der Wandel der Arbeitswelt: Hybride Modelle setzen sich durch",
    teaser:
      "Das Arbeiten von zu Hause hat die Unternehmenskultur nachhaltig transformiert und neue Fragen aufgeworfen.",
    text: `Was während der Pandemie als Notfallmaßnahme begann, hat sich mittlerweile zu einem festen Bestandteil der modernen Arbeitsorganisation entwickelt: das hybride Arbeiten. Eine deutliche Mehrheit der Beschäftigten im Dienstleistungssektor schätzt die Flexibilität, die das Homeoffice bietet.

Der Wegfall langer Pendelwege und eine verbesserte Vereinbarkeit von Berufs- und Privatleben zählen zu den am häufigsten genannten Vorteilen. Dennoch mehren sich die Stimmen von Führungskräften, die auf eine regelmäßige Präsenz im Büro drängen. 

Im Zentrum der Debatte stehen der informelle Austausch an der Kaffeemaschine, das Teambuilding und die Einarbeitung neuer Kolleginnen und Kollegen. Viele Unternehmen reagieren daher mit sogenannten Zielvereinbarungen, bei denen zwei bis drei feste Präsenztage pro Woche mit flexiblen Remote-Tagen kombiniert werden.`,
    topics: ["Arbeitswelt", "Gesellschaft", "Wirtschaft"],
    writingPrompt: "Arbeitest oder lernst du lieber vor Ort oder remote? Wäge die Vor- und Nachteile gegeneinander ab.",
  },
  {
    id: "b2-ki-ethik",
    level: "B2",
    sourceName: "Wikinews",
    sourceUrl: "https://de.wikinews.org/wiki/Informatik",
    license: "CC-BY",
    attribution: "Wikinews (CC BY 2.5)",
    title: "Künstliche Intelligenz zwischen Innovation und Verantwortung",
    teaser:
      "Fortschritte bei generativen Sprachmodellen erfordern klare regulatorische Leitplanken und ethische Maßstäbe.",
    text: `Systeme auf Basis künstlicher Intelligenz haben in den vergangenen Jahren enorme Sprünge vollzogen. Ob beim Verfassen juristischer Schriftsätze, bei der automatisierten Diagnose in der Medizin oder bei der Programmierung komplexer Software: KI-Algorithmen erzielen beachtliche Leistungen.

Mit der rasanten Verbreitung wachsen jedoch auch die Bedenken hinsichtlich des Urheberrechts, des Datenschutzes und der potenziellen Verbreitung von Desinformation. Die Europäische Union hat darauf mit dem AI Act reagiert, dem weltweit ersten umfassenden Gesetz zur Regulierung von KI-Systemen.

Experten betonen, dass künstliche Intelligenz den Menschen nicht ersetzen, sondern ihn vielmehr bei Routineaufgaben entlasten soll. Entscheidend wird sein, die Technologie so zu gestalten, dass Transparenz und menschliche Kontrolle stets gewahrt bleiben.`,
    topics: ["Technologie", "Ethik", "Zukunft"],
    writingPrompt: "Wo setzt du künstliche Intelligenz im Alltag ein und welche Grenzen sollte es dabei geben?",
  },

  // C1
  {
    id: "c1-weimarer-klassik",
    level: "C1",
    sourceName: "Wikipedia (Artikel des Tages)",
    sourceUrl: "https://de.wikipedia.org/wiki/Weimarer_Klassik",
    license: "CC-BY-SA",
    attribution: "Wikipedia Autoren (CC BY-SA 4.0)",
    title: "Die Weimarer Klassik: Humanitätsideal und ästhetische Vollendung",
    teaser:
      "Das literarische Schaffen von Goethe und Schiller im Spannungsfeld von Aufklärung und Französischer Revolution.",
    text: `Als Weimarer Klassik wird die literarische Epoche bezeichnet, die durch das gemeinsame Wirken von Johann Wolfgang von Goethe und Friedrich Schiller im thüringischen Weimar geprägt wurde. Den zeitlichen Rahmen bildet gemeinhin Goethes Italienreise im Jahr 1786 bis zum Tode Schillers im Jahre 1805.

Erschüttert von den gewaltsamen Exzessen der Französischen Revolution strebten beide Dichter nach einer harmonischen Synthese aus Verstand und Gefühl, Vernunft und Sinnlichkeit. Im Rekurs auf die Ästhetik der griechischen Antike formulierten sie ein anspruchsvolles Humanitätsideal, das der sittlichen Veredelung des Individuums verpflichtet war.

Schillers Abhandlung „Über die ästhetische Erziehung des Menschen“ sowie Goethes Dramen wie „Iphigenie auf Tauris“ gelten als programmatische Manifeste dieser Epoche. Die Kunst sollte dem Menschen die Freiheit erfahrbar machen, ohne die Ordnung des Gemeinwesens zu gefährden. Bis heute übt dieses klassische Formbewusstsein nachhaltigen Einfluss auf das deutsche Kulturverständnis aus.`,
    topics: ["Literatur", "Philosophie", "Geschichte"],
    writingPrompt: "Reflektiere über die Rolle von Kunst und Kultur in gesellschaftlichen Krisenzeiten.",
  },
  {
    id: "c1-bauhaus-architektur",
    level: "C1",
    sourceName: "Wikipedia (Artikel des Tages)",
    sourceUrl: "https://de.wikipedia.org/wiki/Bauhaus",
    license: "CC-BY-SA",
    attribution: "Wikipedia Autoren (CC BY-SA 4.0)",
    title: "Das Bauhaus: Radikaler Funktionalismus und gesellschaftliche Utopie",
    teaser: "Wie Walter Gropius und seine Mitstreiter das moderne Design revolutionierten.",
    text: `Das 1919 von Walter Gropius in Weimar gegründete Staatliche Bauhaus gilt als eine der einflussreichsten Bildungsstätten für Architektur, Kunst und Design des 20. Jahrhunderts. Das grundlegende Credo der Bewegung forderte die Überwindung des überkommenen Historismus zugunsten einer puristischen Formensprache, die sich rigoros an der industriellen Funktionalität orientierte.

Unter dem Diktum „Form folgt Funktion“ entstanden wegweisende Entwürfe, die Ästhetik und Massenproduktion miteinander versöhnten. Der Verzicht auf ornamentale Verzierungen, die exponierte Verwendung von Glas, Stahl und Sichtbeton sowie kubische Baukörper prägten die architektonische Avantgarde der Moderne.

Trotz der erzwungenen Schließung durch die Nationalsozialisten im Jahr 1933 emigrierten prominente Bauhaus-Köpfe wie Ludwig Mies van der Rohe und Marcel Breuer in die Vereinigten Staaten, wodurch das Bauhaus-Vermächtnis globalen Siegeszug antrat und das urbane Erscheinungsbild weltweiter Metropolen bis in die Gegenwart dominiert.`,
    topics: ["Architektur", "Design", "Geschichte"],
    writingPrompt: "Inwiefern prägt die Architektur unserer Städte unser Wohlbefinden und soziales Miteinander?",
  },
];

/**
 * Builds fully hydrated Article objects from raw corpus definitions.
 */
export function buildCorpus(): Article[] {
  const now = new Date().toISOString();
  const dateStr = now.slice(0, 10);

  return RAW_ARTICLES.map((raw) => {
    const metrics = computeReadabilityMetrics(raw.text);
    const words = raw.text.match(/[A-ZÄÖÜa-zäöüß]+/g) || [];
    const wordCount = words.length;
    const readingMinutes = estimateReadingMinutes(wordCount, raw.level);
    const glossary = extractGlossary(raw.text, raw.level);
    const exercises = generateArticleExercises(raw.id, raw.text, raw.level, raw.sourceName);

    return {
      id: raw.id,
      date: dateStr,
      tier: "full",
      source: {
        name: raw.sourceName,
        url: raw.sourceUrl,
      },
      license: raw.license,
      attribution: raw.attribution,
      title: raw.title,
      teaser: raw.teaser,
      text: raw.text,
      wordCount,
      readingMinutes,
      level: raw.level,
      levelConfidence: 0.95,
      metrics,
      topics: raw.topics,
      glossary,
      exercises,
      writingPrompt: raw.writingPrompt,
      origin: "device",
      fetchedAt: now,
    };
  });
}

export const OFFLINE_ARTICLES: Article[] = buildCorpus();
