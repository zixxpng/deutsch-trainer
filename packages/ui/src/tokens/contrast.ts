// WCAG 2.x contrast math (https://www.w3.org/TR/WCAG22/#dfn-contrast-ratio). Pure functions, no DOM.

export type Rgb = readonly [number, number, number];

const HEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;

export function isHexColor(value: string): boolean {
  return HEX.test(value.trim());
}

/** "#16181d" or "#fff" to 0–255 channels; throws on anything else (tokens must be opaque hex to be checked). */
export function parseHex(hex: string): Rgb {
  const value = hex.trim();
  if (!HEX.test(value)) throw new Error(`Not an opaque hex colour: "${hex}"`);
  const digits =
    value.length === 4
      ? value
          .slice(1)
          .split("")
          .map((c) => c + c)
          .join("")
      : value.slice(1);
  const byte = (i: number) => Number.parseInt(digits.slice(i, i + 2), 16);
  return [byte(0), byte(2), byte(4)];
}

function channel(c255: number): number {
  const c = c255 / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

export function relativeLuminance([r, g, b]: Rgb): number {
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

/** Contrast ratio between two opaque hex colours, from 1 (same) to 21 (black on white). Order does not matter. */
export function contrastRatio(a: string, b: string): number {
  const la = relativeLuminance(parseHex(a));
  const lb = relativeLuminance(parseHex(b));
  const [hi, lo] = la >= lb ? [la, lb] : [lb, la];
  return (hi + 0.05) / (lo + 0.05);
}
