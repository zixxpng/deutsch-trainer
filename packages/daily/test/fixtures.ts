// Test texts written for these tests (no external content). Fictional, plain German at roughly A2 and C1.

export const EASY = `Lina wohnt in einer kleinen Stadt am Fluss. Jeden Morgen fährt sie mit dem Fahrrad zur Arbeit. Die Fahrt dauert zehn Minuten. Am Wochenende geht sie auf den Markt. Dort kauft sie Obst und Brot.

Der Markt ist auf dem Platz vor dem Rathaus. Die Händler kommen aus der Umgebung. Eine Händlerin verkauft Käse. Ein Händler verkauft Blumen. Die Zeitung schreibt über den Markt. Lina liest die Zeitung im Café.`;

export const HARD = `Die Auseinandersetzung um die Finanzierung der kommunalen Infrastruktur, insbesondere der Wasserversorgung und der Abwasserentsorgung, hat in den vergangenen Jahrzehnten erheblich an Schärfe gewonnen, weil die Verantwortung zwischen Bund, Ländern und Gemeinden nicht eindeutig geregelt ist. Während Befürworterinnen einer stärkeren Zentralisierung auf die Effizienzgewinne verweisen, betonen Kritiker die Bedeutung der kommunalen Selbstverwaltung als Grundlage demokratischer Beteiligung.

Die wissenschaftliche Untersuchung dieser Entwicklung zeigt, dass die Privatisierung öffentlicher Dienstleistungen keineswegs zwangsläufig zu niedrigeren Kosten führt, sofern die Regulierung unzureichend bleibt und die Kontrolle durch die Öffentlichkeit erschwert wird.`;

/** Rendered MediaWiki HTML as the parse API returns it, with the clutter a page has. */
export const PAGE_HTML = `<div class="mw-parser-output"><div class="hatnote">Dieser Artikel handelt vom Tier.</div>
<table class="infobox"><tr><td><p>Infobox text that must go away completely here.</p></td></tr></table>
<p>Der <b>Igel</b> ist ein kleines Tier mit Stacheln.<sup class="reference">[1]</sup> Er lebt in Gärten, Hecken und am Rand von Wäldern in ganz Europa.</p>
<figure><figcaption><p>Ein Igel im Garten mit vielen Stacheln auf dem Rücken.</p></figcaption></figure>
<p>Am Tag schläft der Igel. In der Nacht sucht er Futter: Käfer, Würmer und Schnecken. Im Winter hält der Igel einen langen Winterschlaf &amp; wacht erst im Frühling auf.</p>
<p>Koordinaten: 52° N</p>
<ul><li>Liste ohne Absatz</li></ul></div>`;
