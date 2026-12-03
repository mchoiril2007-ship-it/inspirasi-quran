import type { Doc } from './content';
import { buatPetaSurat } from './ringkas';

export type Sisi = { nama: string; slug: string | null; kalimat: string };
export type KartuPeta = { slug: string; number: number; inti: string; src: string; alt: string; sebelum: Sisi | null; sesudah: Sisi | null; ini: string; gambarHub: string | null; ketHub: string[] };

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
    // hubungan dengan surat sebelum dan sesudah: kalimat ringkas yang sama dengan tab Ringkas
    const ps = buatPetaSurat(d);
    const sisi = (x: any): Sisi | null => (x && x.kalimat ? { nama: x.nama, slug: x.slug || null, kalimat: x.kalimat } : null);
    // gambar diagram hubungan di naskah (sub-judul "Hubungan dengan Surat Sebelum dan Sesudah"), bila ada
    const hh = bagian.findIndex((b) => b.type === 'h3' && /hubungan dengan surat/i.test(b.text || ''));
    const gh = hh >= 0 ? bagian.slice(hh + 1).find((b, n, arr) => b.type === 'image' && !arr.slice(0, n).some((x) => x.type === 'h3')) : null;
    // paragraf penjelas hubungan di naskah (di bawah sub-judul itu, sampai sub-judul berikutnya), dikutip persis
    const ketHub: string[] = [];
    if (hh >= 0) for (const b of bagian.slice(hh + 1)) { if (b.type === 'h3') break; if (b.type === 'p' && b.text) ketHub.push(String(b.text).trim()); }
    hasil.push({ slug: d.slug, number: d.number, inti, src: g.src, alt: `Peta Surat ${d.name}`, sebelum: sisi(ps?.sebelum), sesudah: sisi(ps?.sesudah), ini: ps?.ini || '', gambarHub: gh?.src || null, ketHub });
  }
  return hasil.sort((a, b) => a.number - b.number);
}
