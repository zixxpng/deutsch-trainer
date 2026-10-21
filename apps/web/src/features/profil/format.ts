/** "20. Oktober 2026" */
export function formatDate(ms: number): string {
  return new Intl.DateTimeFormat("de-DE", { day: "numeric", month: "long", year: "numeric" }).format(ms);
}
