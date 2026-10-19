// Small pure helpers used by the input and media components.

/** Words in a text: runs of letters or digits, so "z. B." is two words and "–" or "…" is none. */
export function countWords(text: string): number {
  return text.match(/[\p{L}\p{N}]+(?:[-'’][\p{L}\p{N}]+)*/gu)?.length ?? 0;
}

/** "m:ss", or "h:mm:ss" from one hour; negative or non-finite values count as 0. */
export function formatTime(seconds: number): string {
  const s = Number.isFinite(seconds) && seconds > 0 ? Math.floor(seconds) : 0;
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = String(s % 60).padStart(2, "0");
  return h > 0 ? `${h}:${String(m).padStart(2, "0")}:${sec}` : `${m}:${sec}`;
}

type TextInput = HTMLInputElement | HTMLTextAreaElement;

/**
 * Inserts text at the caret (replacing a selection) and fires an `input` event, so React's onChange sees the new
 * value of a controlled field. Leaves the caret after the inserted text.
 */
export function insertAtCursor(el: TextInput, text: string): void {
  const start = el.selectionStart ?? el.value.length;
  const end = el.selectionEnd ?? start;
  const next = el.value.slice(0, start) + text + el.value.slice(end);
  // React tracks the value through the prototype setter; assigning el.value directly would be ignored.
  const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(proto, "value")?.set?.call(el, next);
  const caret = start + text.length;
  el.setSelectionRange(caret, caret);
  el.dispatchEvent(new Event("input", { bubbles: true }));
}
