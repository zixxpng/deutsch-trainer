// Mocked daily sources for the e2e tests (CLAUDE.md §9: no live network in CI). The texts are written for these
// tests and only imitate the shape of the MediaWiki and Wikimedia APIs; they are not taken from the real wikis.

import type { Page, Route } from "@playwright/test";

const HOSTS = ["api.wikimedia.org", "de.wikipedia.org", "de.wikivoyage.org", "klexikon.zum.de", "miniklexikon.zum.de"];

/** True for the hosts of the daily reading sources (allowed external requests, CLAUDE.md §2). */
export const isDailySource = (url: URL): boolean => HOSTS.includes(url.hostname);

const p = (...paras: string[]) => `<div class="mw-parser-output">${paras.map((x) => `<p>${x}</p>`).join("\n")}</div>`;

const PAGES: Record<string, Record<string, { text: string; categories?: string[] }[]>> = {
  "miniklexikon.zum.de": {
    Igel: [
      {
        text: p(
          "Der Igel ist ein kleines Tier. Er hat viele Stacheln auf dem Rücken. Die Stacheln schützen ihn. Wenn er Angst hat, rollt er sich zu einer Kugel zusammen.",
          "Am Tag schläft der Igel. In der Nacht sucht er Futter. Er frisst Käfer, Würmer und Schnecken. Im Garten findet er oft genug zu fressen. Im Winter schläft der Igel lange. Im Frühling wacht er wieder auf.",
        ),
        categories: ["Tiere"],
      },
    ],
    Apfel: [
      {
        text: p(
          "Der Apfel ist eine Frucht. Er wächst an einem Baum. Ein Apfel kann rot, gelb oder grün sein. Viele Menschen essen jeden Tag einen Apfel.",
          "Die Blüte des Baumes ist weiß oder rosa. Aus der Blüte wird später der Apfel. Im Herbst ist die Ernte. Dann pflücken die Menschen die Äpfel. Man kann aus Äpfeln Saft oder Kuchen machen.",
        ),
        categories: ["Pflanzen"],
      },
    ],
  },
  "klexikon.zum.de": {
    Bahnhof: [
      {
        text: p(
          "Ein Bahnhof ist ein Ort, an dem Züge halten. Dort steigen die Menschen ein und aus. Große Bahnhöfe haben viele Gleise. Zu jedem Gleis führt eine Treppe oder ein Aufzug. Am Bahnsteig warten die Reisenden auf ihren Zug.",
          "In einem Bahnhof gibt es meistens eine Halle. Dort findet man Geschäfte, eine Bäckerei und manchmal eine Buchhandlung. Auf einer großen Tafel steht, wann welcher Zug fährt. Wenn ein Zug Verspätung hat, sieht man das auf der Tafel. Die Durchsage im Lautsprecher sagt es auch.",
          "Früher waren Bahnhöfe oft prächtige Gebäude. Die Stadt wollte damit zeigen, wie wichtig sie ist. Heute sind viele Bahnhöfe modern und aus Glas. Der Bahnhof ist für viele Menschen der erste Ort, den sie in einer Stadt sehen.",
        ),
        categories: ["Verkehr", "Stadt"],
      },
    ],
    Wochenmarkt: [
      {
        text: p(
          "Ein Wochenmarkt ist ein Markt, der an bestimmten Tagen in der Woche stattfindet. Meistens steht er auf einem Platz in der Mitte der Stadt. Die Händler bauen am frühen Morgen ihre Stände auf.",
          "Auf dem Wochenmarkt kauft man vor allem Lebensmittel. Es gibt Obst, Gemüse, Käse, Fleisch und Brot. Viele Waren kommen von Bauernhöfen aus der Umgebung. Eine Händlerin verkauft Eier von ihren eigenen Hühnern. Die Kundschaft schätzt die frische Ware.",
          "Der Markt ist auch ein Ort, an dem sich Menschen treffen. Man unterhält sich mit den Nachbarn oder trinkt einen Kaffee. In vielen Städten gibt es den Wochenmarkt schon seit Hunderten von Jahren.",
        ),
        categories: ["Stadt", "Handel"],
      },
    ],
  },
  "de.wikipedia.org": {
    Stadtbibliothek: [
      {
        text: p(
          "Eine Stadtbibliothek ist eine öffentliche Bibliothek, die von einer Gemeinde getragen wird und der gesamten Bevölkerung offensteht. Im Unterschied zu wissenschaftlichen Bibliotheken, deren Bestände vorrangig der Forschung dienen, richtet sich ihr Angebot an Leserinnen und Leser jeden Alters und jeder Vorbildung. Die Ausleihe ist in der Regel gegen eine geringe Jahresgebühr möglich, für Kinder und Jugendliche häufig kostenlos.",
          "Neben Büchern umfasst der Bestand heute Zeitschriften, Tonträger, Filme und Spiele sowie den Zugang zu digitalen Medien. Viele Einrichtungen verstehen sich inzwischen weniger als bloßer Aufbewahrungsort für Medien denn als sogenannter dritter Ort, an dem sich Menschen unabhängig von Einkommen und Herkunft aufhalten, lernen und begegnen können.",
        ),
      },
      {
        text: p(
          "Die Wurzeln der kommunalen Bibliotheken reichen bis in die Lesegesellschaften des späten achtzehnten Jahrhunderts zurück, in denen sich wohlhabende Bürger zusammenschlossen, um gemeinsam Zeitungen und Bücher anzuschaffen. Im neunzehnten Jahrhundert entstanden vielerorts sogenannte Volksbibliotheken, deren Gründer die Bildung der Arbeiterschaft fördern wollten, wobei erzieherische Absichten und die Sorge um die öffentliche Ordnung häufig eng miteinander verbunden waren.",
          "Nach dem Vorbild der angelsächsischen Public Library setzte sich zu Beginn des zwanzigsten Jahrhunderts die Auffassung durch, dass eine Bibliothek allen Schichten gleichermaßen dienen solle. Die Freihandaufstellung, bei der die Besucher die Regale selbst durchstöbern dürfen, löste allmählich die Thekenbücherei ab, in der man Bücher nur über einen Katalog bestellen konnte.",
        ),
      },
      {
        text: p(
          "In der Gegenwart stehen Stadtbibliotheken vor der Aufgabe, ihre Rolle in einer weitgehend digitalisierten Informationsgesellschaft neu zu bestimmen. Während die Zahl der klassischen Ausleihen in manchen Regionen zurückgeht, steigt die Nachfrage nach Veranstaltungen, Lernräumen und Beratung zur Medienkompetenz. Kritikerinnen und Kritiker bemängeln jedoch, dass die Finanzierung vielerorts unzureichend bleibt, weil die Bibliothek zu den freiwilligen Aufgaben der Kommunen gehört und in Haushaltskrisen als Erstes von Kürzungen betroffen ist.",
          "Befürworter einer gesetzlichen Absicherung verweisen darauf, dass der freie Zugang zu Wissen eine Voraussetzung demokratischer Teilhabe sei. Einige Bundesländer haben daher Bibliotheksgesetze erlassen, die allerdings überwiegend allgemeine Grundsätze formulieren und keine verbindliche Grundausstattung vorschreiben.",
        ),
      },
    ],
  },
};

// Wikivoyage: a travel guide with sections, as on the wiki (lead, then "Hintergrund", "Anreise" and so on).
PAGES["de.wikivoyage.org"] = {
  Hafenstadt: [
    {
      text: p(
        "Die Hafenstadt liegt an einer breiten Flussmündung und ist mit rund 80.000 Einwohnern die größte Stadt der Region. Ihre Altstadt mit den schmalen Gassen und den alten Speicherhäusern wird jedes Jahr von vielen Reisenden besucht, die meisten kommen im Sommer.",
        "Wer nur einen Tag Zeit hat, sollte mit einem Spaziergang am Hafen beginnen. Von dort erreicht man zu Fuß den Marktplatz, das Rathaus und die Kirche, deren Turm man besteigen kann. Bei klarem Wetter sieht man von oben bis zum Meer.",
      ),
    },
    {
      text: p(
        "Die Stadt ist mit dem Zug gut zu erreichen. Vom Hauptbahnhof fahren stündlich Regionalzüge in die Landeshauptstadt, die Fahrt dauert etwas mehr als eine Stunde. Der Bahnhof liegt am Rand der Altstadt, sodass man die meisten Hotels in wenigen Minuten zu Fuß erreicht.",
        "Mit dem Auto sollte man nicht in die Altstadt fahren, denn dort gibt es kaum Parkplätze und viele Straßen sind für Autos gesperrt. Am Stadtrand gibt es große Parkplätze, von denen ein Bus ins Zentrum fährt. Das Ticket für den Bus ist im Parkpreis schon enthalten.",
      ),
    },
  ],
};

// Category members: Wikivoyage's "Ausgewählte Artikel"; Wikipedia's "Lesenswert" is empty here, so its featured
// article stays the only Wikipedia text.
const MEMBERS: Record<string, string[]> = {
  "de.wikivoyage.org": ["Hafenstadt"],
};

const RANDOM: Record<string, string[]> = {
  "miniklexikon.zum.de": ["Igel", "Apfel"],
  "klexikon.zum.de": ["Bahnhof", "Wochenmarkt"],
};

async function answer(route: Route): Promise<void> {
  const url = new URL(route.request().url());
  const json = (body: unknown) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      headers: { "access-control-allow-origin": "*" },
      body: JSON.stringify(body),
    });
  if (url.hostname === "api.wikimedia.org") return json({ tfa: { title: "Stadtbibliothek" } });
  const q = url.searchParams;
  if (q.get("list") === "random") {
    const titles = (RANDOM[url.hostname] ?? []).slice(0, Number(q.get("rnlimit") ?? 3));
    return json({ query: { random: titles.map((title) => ({ title, ns: 0 })) } });
  }
  if (q.get("list") === "categorymembers") {
    const titles = MEMBERS[url.hostname] ?? [];
    return json({ query: { categorymembers: titles.map((title) => ({ title, ns: 0 })) } });
  }
  const sections = PAGES[url.hostname]?.[q.get("page") ?? ""];
  const section = sections?.[Number(q.get("section") ?? 0)];
  if (q.get("action") === "parse" && section) {
    return json({
      parse: {
        title: q.get("page"),
        text: section.text,
        categories: (section.categories ?? []).map((category) => ({ category })),
      },
    });
  }
  return json({ error: { code: "missingtitle" } });
}

/** Answers every request to the daily sources from the fixtures above. */
export async function mockDailySources(page: Page): Promise<void> {
  for (const host of HOSTS) await page.route(`https://${host}/**`, answer);
}
