/** 6281234567890 or 081234567890 → +62 812 3456 7890 */
export function formatWa(raw: string): string {
  const d = raw.replace(/\D/g, "").replace(/^0/, "62");
  if (!d.startsWith("62") || d.length < 10) return raw;
  const rest = d.slice(2);
  return `+62 ${rest.slice(0, 3)} ${rest.slice(3, 7)} ${rest.slice(7)}`.trim();
}
