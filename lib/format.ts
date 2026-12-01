/** Angka singkat ala Indonesia: 950, 1,2 rb, 15 rb, 1,1 jt. */
export function angkaSingkat(n: number): string {
  n = Math.max(0, Math.round(n || 0));
  const satu = (x: number) => (Math.round(x * 10) / 10).toString().replace('.', ',');
  if (n < 1000) return String(n);
  if (n < 10000) return `${satu(n / 1000)} rb`;
  if (n < 1000000) return `${Math.round(n / 1000)} rb`;
  return `${satu(n / 1000000)} jt`;
}
