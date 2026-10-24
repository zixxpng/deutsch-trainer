// Who the learner talks to (design v5): the scene as a 3D emoji in a round well (a croissant at the bakery, a key
// at the flat viewing) and the register as a written tag ("Sie-Form"), so the form of address is never shown by
// colour or a symbol alone.

import type { Scenario } from "@dt/core";
import { Emoji, type EmojiName, cx } from "@dt/ui";
import { t } from "../strings.js";

/** Words in a scene's title, situation or partner role and the picture they stand for; the first match wins. */
const SCENE_EMOJI: readonly [RegExp, EmojiName][] = [
  [/bäcker|brötchen|brot\b/, "croissant"],
  [/café|kaffee|kellner|bestell/, "coffee"],
  [/supermarkt|einkauf|lebensmittel|markt/, "cart"],
  [/restaurant|essen gehen|speisekarte/, "fork"],
  [/bahnhof|fahrkarte|zug|bahn|weg\b|wegbeschreibung/, "train"],
  [/arzt|ärztin|praxis|apotheke|krank|gesundheit/, "stethoscope"],
  [/hotel|zimmer|übernacht/, "bed"],
  [/wohnung|miete|vermiet|wg\b|umzug/, "key"],
  [/bewerbung|vorstellungsgespräch|stelle\b|gehalt/, "briefcase"],
  [/projekt|meeting|besprechung|präsentation|team/, "barchart"],
  [/telefon|anruf|hotline/, "phonecall"],
  [/reise|urlaub|flug|ausland/, "luggage"],
  [/kino|film|serie/, "film"],
  [/buch|bücher|lesen|bibliothek/, "books"],
  [/universität|uni\b|seminar|studium|vorlesung|professor/, "gradcap"],
  [/büro|kolleg|chef/, "office"],
  [/sport|verein|fitness/, "soccer"],
  [/party|feier|geburtstag|fest\b/, "party"],
  [/musik|konzert/, "music"],
  [/kunst|museum|ausstellung/, "museum"],
];

const GROUP_EMOJI: Record<Scenario["group"], EmojiName> = {
  alltag: "speech",
  beruf: "briefcase",
  studium: "gradcap",
  pruefung: "memo",
  kapitel: "books",
  frei: "speech",
};

export function sceneEmoji(scenario: Pick<Scenario, "title" | "situation" | "group" | "persona">): EmojiName {
  const text = `${scenario.title} ${scenario.persona?.role ?? ""} ${scenario.situation}`.toLowerCase();
  return SCENE_EMOJI.find(([re]) => re.test(text))?.[1] ?? GROUP_EMOJI[scenario.group];
}

export function PartnerAvatar({
  scenario,
  size = "md",
  className,
}: {
  scenario: Pick<Scenario, "title" | "situation" | "group" | "persona">;
  size?: "md" | "lg";
  className?: string;
}) {
  return (
    <span
      aria-hidden="true"
      className={cx(
        "grid shrink-0 place-items-center rounded-full bg-surface shadow-xs",
        size === "lg" ? "size-14" : "size-11",
        className,
      )}
    >
      <Emoji name={sceneEmoji(scenario)} size={size === "lg" ? "md" : "sm"} />
    </span>
  );
}

export function RegisterTag({ register, className }: { register: "du" | "Sie"; className?: string }) {
  return (
    <span
      className={cx(
        "inline-flex items-center rounded-xs bg-surface-2 px-1.5 py-0.5 font-semibold text-ink-2 text-xs leading-none",
        className,
      )}
    >
      <span aria-hidden="true">{t.registerTag(register)}</span>
      <span className="sr-only">{t.registerTagSr(register)}</span>
    </span>
  );
}
