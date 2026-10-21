// Token names for code that needs them as data (the /dev/ui gallery). test/tokens.test.ts keeps this list equal to
// the colour tokens in tokens.css.

export const COLOR_TOKENS = [
  "bg",
  "surface",
  "surface-2",
  "surface-3",
  "ink",
  "ink-2",
  "ink-3",
  "on-ink",
  "line",
  "line-strong",
  "hl",
  "hl-ink",
  "hl-soft",
  "ok",
  "ok-soft",
  "on-ok",
  "bad",
  "bad-soft",
  "on-bad",
  "der",
  "der-ink",
  "die",
  "die-ink",
  "das",
  "das-ink",
  "focus",
  "scrim",
  "shadow",
] as const;

export type ColorToken = (typeof COLOR_TOKENS)[number];

export const TEXT_STYLES = [
  "type-display",
  "type-title",
  "type-heading",
  "type-subheading",
  "type-body",
  "type-small",
  "type-label",
  "type-meta",
  "type-figure",
  "type-figure-sm",
  "type-sentence",
  "type-reading",
] as const;
