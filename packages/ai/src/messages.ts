import type { AIErrorCode } from "@dt/core";

/**
 * German texts for AI errors (du, short, no jargon). Features show them as is and offer the no-AI path.
 * Helper-language versions come from WS-01's translation files later.
 */
export const AI_MESSAGES: Record<AIErrorCode, string> = {
  not_configured:
    "Kein KI-Anbieter eingerichtet. Du kannst ohne KI weitermachen oder ihn unter Profil → KI einrichten verbinden.",
  rate_limited: "Das kostenlose Limit ist gerade erreicht. Versuch es später noch einmal oder mach ohne KI weiter.",
  auth: "Der Schlüssel wurde abgelehnt. Prüfe ihn unter Profil → KI einrichten.",
  network: "Keine Verbindung zum KI-Anbieter. Prüfe deine Internetverbindung.",
  bad_output: "Die KI-Antwort hatte nicht das erwartete Format. Du kannst ohne KI weitermachen.",
  unavailable: "Der KI-Anbieter ist gerade nicht verfügbar. Versuch es später noch einmal.",
};

export const LOCAL_NETWORK_MESSAGE =
  "Das KI-Programm auf deinem Computer antwortet nicht. Läuft es, und hast du die Adresse dieser Seite dort erlaubt?";
export const MODEL_NOT_FOUND_MESSAGE =
  "Dieses Modell gibt es beim Anbieter nicht (mehr). Wähle unter Profil → KI einrichten ein anderes.";
export const REGION_MESSAGE = "Der Anbieter ist in deiner Region nicht verfügbar. Wähle einen anderen Anbieter.";
export const BLOCKED_MESSAGE =
  "Die KI hat diese Antwort blockiert. Formuliere die Anfrage anders oder mach ohne KI weiter.";
export const ABORTED_MESSAGE = "Die Anfrage wurde abgebrochen.";
export const TRANSLATE_ONLY_MESSAGE = "Dieser Anbieter kann nur übersetzen.";

/** "in etwa 40 Sekunden", "in etwa 3 Minuten"; long waits (daily caps) say "morgen". */
export function rateLimitMessage(retryAfterMs: number | undefined, daily = false): string {
  if (daily || (retryAfterMs !== undefined && retryAfterMs >= 3 * 3_600_000)) {
    return "Das Tageslimit des kostenlosen Tarifs ist erreicht. Morgen geht es weiter, bis dahin klappt alles auch ohne KI.";
  }
  if (retryAfterMs === undefined) return AI_MESSAGES.rate_limited;
  const s = Math.max(1, Math.ceil(retryAfterMs / 1000));
  const when =
    s < 90 ? `in etwa ${s} Sekunden` : s < 5400 ? `in etwa ${Math.round(s / 60)} Minuten` : "in ein paar Stunden";
  return `Das kostenlose Limit ist gerade erreicht. Versuch es ${when} noch einmal oder mach ohne KI weiter.`;
}
