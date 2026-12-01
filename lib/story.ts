import crypto from 'node:crypto';
import type { Doc } from './content';

// "1 Menit Memahami": Story tiap surat. Isi HANYA dari materi yang sudah tampil di web (tab Baca):
// "Inti Pesan Surat", Golden Sentence tiap ayat, dan Golden Sentence penutup. Dikutip apa adanya.
// Sebelum tayang, tiap kalimat dicocokkan lagi dengan materi di web (`verifikasi`); bila ada yang tak persis sama
// atau ada bagian yang tak ditemukan, Story berstatus draf dan baru tayang setelah pemilik menyetujui.

export type Golden = { ayat: string; teks: string; anchor: string };
export type StoryLayar =
  | { tipe: 'esensi' }
  | { tipe: 'inspirasi'; ayat: string; teks: string; anchor: string }
  | { tipe: 'penutup'; teks: string };
export type Masalah = { bagian: string; pesan: string; story: string; sumber: string };

export type Story = {
  slug: string;
  nama: string;
  nomor: number;
  arab: string;
  esensi: string[]; // paragraf Inti Pesan Surat, persis seperti di web
  layar: StoryLayar[];
  berikut: { slug: string; nama: string } | null;
  bersih: boolean; // semua kalimat cocok persis dan tak ada bagian yang hilang
  masalah: Masalah[];
  hash: string; // sidik materi sumber; persetujuan pemilik berlaku untuk hash ini
  sumber: { inti: string; golden: Golden[]; penutup: string };
};

export const MAKS_INSPIRASI = 6;
const HEAD = /^Ayat\s+(\d+)(?:\s*(?:-|–|sampai|dan)\s*(\d+))?(?:\s*\([^)]*\))?\s*:\s*(.+)$/i;

function bagian(B: Doc['blocks'], nama: string) {
  const i = B.findIndex((b) => b.type === 'h2' && b.text.toLowerCase().includes(nama));
  if (i < 0) return [];
  let j = i + 1;
  while (j < B.length && B[j].type !== 'h2') j++;
  return B.slice(i + 1, j);
}

/** Materi sumber di web: Inti Pesan, Golden Sentence per ayat (urut ayat), Golden Sentence penutup. */
export function bacaSumber(doc: Doc): Story['sumber'] {
  const B = doc.blocks || [];
  const key = B.find((b) => b.type === 'callout' && b.variant === 'key') as any;
  const golden: Golden[] = [];
  let skrg: { ayat: string; anchor: string } | null = null;
  for (const b of bagian(B, 'bedah surat')) {
    if (b.type === 'h3') {
      const m = b.text.match(HEAD);
      if (m) skrg = { ayat: m[2] && +m[2] !== +m[1] ? `${m[1]}–${m[2]}` : m[1], anchor: (b as any).id || '' };
    } else if (b.type === 'callout' && b.variant === 'golden' && String(b.text).trim() && skrg) {
      golden.push({ ayat: skrg.ayat, teks: String(b.text).trim(), anchor: skrg.anchor });
    }
  }
  const pg = bagian(B, 'penutup').find((b) => b.type === 'callout' && b.variant === 'golden') as any;
  return { inti: key ? String(key.text).trim() : '', golden, penutup: pg ? String(pg.text).trim() : '' };
}

/** Pilih paling banyak 6 Golden Sentence, tersebar merata sepanjang surat dan urut sesuai ayat. */
export function pilihGolden(g: Golden[], maks = MAKS_INSPIRASI): Golden[] {
  if (g.length <= maks) return g;
  const idx = new Set<number>();
  for (let i = 0; i < maks; i++) idx.add(Math.round((i * (g.length - 1)) / (maks - 1)));
  return g.filter((_, i) => idx.has(i));
}

export function hashSumber(s: Story['sumber']) {
  return crypto.createHash('sha1').update(JSON.stringify([s.inti, s.golden.map((x) => [x.ayat, x.teks]), s.penutup])).digest('hex').slice(0, 12);
}

export function buatStory(doc: Doc, info: { arab: string; nama: string }, berikut: Story['berikut']): Story {
  const sumber = bacaSumber(doc);
  const layar: StoryLayar[] = [{ tipe: 'esensi' }];
  for (const g of pilihGolden(sumber.golden)) layar.push({ tipe: 'inspirasi', ayat: g.ayat, teks: g.teks, anchor: g.anchor });
  layar.push({ tipe: 'penutup', teks: sumber.penutup });
  const st: Story = {
    slug: doc.slug,
    nama: info.nama,
    nomor: doc.number,
    arab: info.arab,
    esensi: sumber.inti ? sumber.inti.split(/\n+/).map((x) => x.trim()).filter(Boolean) : [],
    layar,
    berikut,
    bersih: false,
    masalah: [],
    hash: hashSumber(sumber),
    sumber,
  };
  st.masalah = verifikasi(st, doc);
  st.bersih = st.masalah.length === 0;
  return st;
}

/** Cocokkan tiap kalimat Story dengan materi di web (diambil ulang dari naskah); kembalikan daftar masalah. */
export function verifikasi(st: Story, doc: Doc): Masalah[] {
  const m: Masalah[] = [];
  const ref = bacaSumber(doc);
  if (!ref.inti) m.push({ bagian: 'Inti Pesan Surat', pesan: 'Inti Pesan Surat tidak ditemukan di web', story: '', sumber: '' });
  else if (st.esensi.join('\n') !== ref.inti.split(/\n+/).map((x) => x.trim()).filter(Boolean).join('\n')) m.push({ bagian: 'Inti Pesan Surat', pesan: 'Teks Story tidak persis sama dengan web', story: st.esensi.join('\n'), sumber: ref.inti });
  if (!ref.golden.length) m.push({ bagian: 'Golden Sentence ayat', pesan: 'Tidak ada Golden Sentence ayat di web', story: '', sumber: '' });
  for (const l of st.layar) {
    if (l.tipe !== 'inspirasi') continue;
    const cocok = ref.golden.find((g) => g.ayat === l.ayat && g.teks === l.teks);
    if (!cocok) {
      const asal = ref.golden.find((g) => g.ayat === l.ayat);
      m.push({ bagian: `Ayat ${l.ayat}`, pesan: asal ? 'Kalimat tidak persis sama dengan web' : 'Kalimat tidak ditemukan di web', story: l.teks, sumber: asal?.teks || '' });
    }
  }
  const pen = st.layar.find((l) => l.tipe === 'penutup') as any;
  if (!ref.penutup) m.push({ bagian: 'Golden Sentence penutup', pesan: 'Golden Sentence penutup tidak ditemukan di web', story: '', sumber: '' });
  else if (!pen || pen.teks !== ref.penutup) m.push({ bagian: 'Golden Sentence penutup', pesan: 'Kalimat tidak persis sama dengan web', story: pen?.teks || '', sumber: ref.penutup });
  return m;
}
