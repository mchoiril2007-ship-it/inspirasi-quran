import type { Doc } from './content';

export type KartuPeta = { slug: string; number: number; inti: string; src: string; alt: string };

/** Kartu blok "Peta Surat" di beranda: hanya naskah ber-Peta Surat format baru
 *  (kalimat "Inti surat ini:" + sub-judul "Bagian-Bagian Surat" berisi gambar peta). Diambil apa adanya dari naskah. */
export function kartuPeta(docs: Doc[]): KartuPeta[] {
  const hasil: KartuPeta[] = [];
  for (const d of docs) {
    const B = d.blocks || [];
    const i = B.findIndex((b: any) => b.type === 'h2' && /^peta surat$/i.test(b.text || ''));
    if (i < 0) continue;
    let j = i + 1;
    while (j < B.length && (B[j] as any).type !== 'h2') j++;
    const bagian = B.slice(i + 1, j) as any[];
    const p = bagian.find((b) => b.type === 'p' && /^inti surat ini\s*:/i.test(b.text || ''));
    const h = bagian.findIndex((b) => b.type === 'h3' && /bagian-bagian surat/i.test(b.text || ''));
    const g = h >= 0 ? bagian.slice(h + 1).find((b) => b.type === 'image') : null;
    if (!p || !g?.src) continue;
    let inti = String(p.text).replace(/^inti surat ini\s*:\s*/i, '').trim();
    inti = inti.charAt(0).toUpperCase() + inti.slice(1);
    hasil.push({ slug: d.slug, number: d.number, inti, src: g.src, alt: `Peta Surat ${d.name}` });
  }
  return hasil.sort((a, b) => a.number - b.number);
}
