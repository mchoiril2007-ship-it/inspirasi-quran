// Golden sentence yang di naskah tidak ditulis tebal-di-tengah terbaca sebagai kotak renungan.
// Aturan: kotak renungan tanpa judul, satu kalimat/paragraf, tidak diakhiri tanda tanya,
// dan tepat sesudah kotak lain atau paragraf (bukan sesudah judul/label) = golden sentence.
// Dipakai parser sinkron (naskah baru) dan skrip perbaikan sekali jalan (scripts/perbaiki-golden.mjs).
export function tandaiGolden(blocks) {
  return blocks.map((b, i) => {
    if (b.type !== 'callout' || b.variant !== 'reflection' || b.label) return b;
    const t = (b.text || '').trim();
    if (!t || t.includes('\n') || t.endsWith('?')) return b;
    const prev = blocks[i - 1];
    if (!prev || !(prev.type === 'callout' || prev.type === 'p')) return b;
    return { ...b, variant: 'golden' };
  });
}
