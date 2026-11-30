// Peringkas otomatis: membuat ringkasan satu halaman dari naskah yang sudah ada (content/surat/<slug>.json).
// Isi TIDAK ditulis ulang; hanya diambil dari blok naskah. Data tambahan satu-satunya: content/peta/<slug>.json (ditulis tangan).
// File ini sengaja mandiri (tanpa alias '@/') supaya bisa dipakai juga oleh scripts/cek-ringkas.mjs.
import fs from 'node:fs';
import path from 'node:path';
// @ts-ignore - modul JS bersama dengan skrip sinkron
import SURAH from './surah-data.mjs';
import type { Doc } from './content';

export type Gaya = 'tangga' | 'puncak' | 'pasangan-akhir' | 'daftar';
export type WarnaBenang = 'ungu' | 'jingga' | 'merah' | 'hijau';
export type PetaBagian = { judul: string; ayat: string; gaya: Gaya; isi: { ayat: string; teks: string }[] };
export type PetaBenang = { warna: WarnaBenang; dari: string; ke: string; teks: string };
export type PetaData = { ayatKunci?: { ayat: number | string; arab: string; terjemahan: string }; bagian: PetaBagian[]; benang: PetaBenang[] };
export type EmasAyat = { ayat: string; judul: string; teks: string };
export type Ringkas = {
  inti: string[];
  ayatKunci: { ayat: string; arab: string; terjemahan: string } | null;
  peta: { tipe: 'data'; data: PetaData } | { tipe: 'gambar'; gambar: { src: string; alt: string; width: number; height: number }; keterangan: string } | null;
  emasAyat: EmasAyat[];
  penutup: string[];
  kalimatEmas: string | null;
};

const ROOT = process.cwd();
const norm = (s: string) => s.toLowerCase().replace(/\s+/g, ' ').trim();
const WARNA: WarnaBenang[] = ['ungu', 'jingga', 'merah', 'hijau'];

function bacaPeta(slug: string): PetaData | null {
  try {
    const raw = JSON.parse(fs.readFileSync(path.join(ROOT, 'content', 'peta', `${slug}.json`), 'utf8'));
    if (!raw || !Array.isArray(raw.bagian) || !raw.bagian.length) return null;
    const bagian: PetaBagian[] = raw.bagian.map((b: any) => ({
      judul: String(b.judul ?? ''),
      ayat: String(b.ayat ?? ''),
      gaya: ['tangga', 'puncak', 'pasangan-akhir', 'daftar'].includes(b.gaya) ? b.gaya : 'daftar',
      isi: (Array.isArray(b.isi) ? b.isi : []).map((r: any) => ({ ayat: String(r.ayat ?? ''), teks: String(r.teks ?? '') })),
    }));
    const benang: PetaBenang[] = (Array.isArray(raw.benang) ? raw.benang : [])
      .filter((x: any) => WARNA.includes(x?.warna))
      .map((x: any) => ({ warna: x.warna, dari: String(x.dari ?? ''), ke: String(x.ke ?? ''), teks: String(x.teks ?? '') }));
    const k = raw.ayatKunci;
    return { ayatKunci: k && k.arab ? { ayat: k.ayat, arab: String(k.arab), terjemahan: String(k.terjemahan ?? '') } : undefined, bagian, benang };
  } catch {
    return null;
  }
}

const HEAD_AYAT = /^Ayat\s+(\d+)(?:\s*(?:-|–|sampai|dan)\s*(\d+))?(?:\s*\([^)]*\))?\s*:\s*(.+)$/i;

/** Bagian-bagian naskah menurut judul h2: kembalikan blok di antara h2 dengan judul tertentu dan h2 berikutnya. */
function bagianH2(blocks: Doc['blocks'], judul: string) {
  const i = blocks.findIndex((b) => b.type === 'h2' && norm(b.text) === norm(judul));
  if (i < 0) return [];
  let j = i + 1;
  while (j < blocks.length && blocks[j].type !== 'h2') j++;
  return blocks.slice(i + 1, j);
}

export function buatRingkas(doc: Doc): Ringkas | null {
  const B = doc.blocks || [];

  // Inti pesan: callout 'key' pertama
  const key = B.find((b) => b.type === 'callout' && b.variant === 'key') as Extract<Doc['blocks'][number], { type: 'callout' }> | undefined;
  const inti = key ? key.text.split(/\n+/).map((s) => s.trim()).filter(Boolean) : [];

  // Penutup: semua p setelah h2 "Penutup"; kalimat emas = callout golden di bagian itu
  const blokPenutup = bagianH2(B, 'Penutup');
  const penutup = blokPenutup.filter((b) => b.type === 'p').map((b) => (b as any).text as string);
  const emas = blokPenutup.find((b) => b.type === 'callout' && b.variant === 'golden') as any;

  if (!inti.length || !penutup.length) return null;

  // Peta: data tulisan tangan, atau gambar + paragraf keterangan
  const data = bacaPeta(doc.slug);
  let peta: Ringkas['peta'] = null;
  if (data) peta = { tipe: 'data', data };
  else {
    const blokPeta = bagianH2(B, 'Peta Surat');
    const gi = blokPeta.findIndex((b) => b.type === 'image');
    if (gi >= 0) {
      const g = blokPeta[gi] as any;
      const p = blokPeta.slice(gi + 1).find((b) => b.type === 'p') as any;
      peta = { tipe: 'gambar', gambar: { src: g.src, alt: g.alt || `Peta Surat ${doc.name}`, width: g.width, height: g.height }, keterangan: p ? p.text : '' };
    }
  }

  // Kalimat emas tiap ayat/sekumpulan ayat: callout 'golden' di dalam Bedah Surat, diberi nomor ayat dari judul ayat di atasnya
  const emasAyat: EmasAyat[] = [];
  let ayatSkrg: { ayat: string; judul: string } | null = null;
  for (const b of bagianH2(B, 'Bedah Surat')) {
    if (b.type === 'h3') {
      const m = b.text.match(HEAD_AYAT);
      if (m) ayatSkrg = { ayat: m[2] && +m[2] !== +m[1] ? `${m[1]}–${m[2]}` : m[1], judul: m[3].trim() };
    } else if (b.type === 'callout' && b.variant === 'golden' && b.text.trim()) {
      emasAyat.push({ ayat: ayatSkrg?.ayat ?? '', judul: ayatSkrg?.judul ?? '', teks: b.text.trim() });
    }
  }

  const k = data?.ayatKunci;
  return {
    inti,
    ayatKunci: k ? { ayat: String(k.ayat), arab: k.arab, terjemahan: k.terjemahan } : null,
    peta,
    emasAyat,
    penutup,
    kalimatEmas: emas ? String(emas.text).trim() : null,
  };
}

/** Titik warna benang: di label bagian bila dari/ke sama dengan rentang ayat bagian itu, atau di baris ayat yang cocok. */
export function titikBenang(data: PetaData) {
  const rentang = (s: string) => s.replace(/\s+/g, '').replace(/–/g, '-');
  const bagian: Record<number, WarnaBenang[]> = {};
  const baris: Record<string, WarnaBenang[]> = {};
  const taruh = (ujung: string, warna: WarnaBenang) => {
    const u = rentang(ujung);
    const bi = data.bagian.findIndex((b) => rentang(b.ayat) === u);
    if (bi >= 0) {
      (bagian[bi] ||= []).includes(warna) || bagian[bi].push(warna);
      return;
    }
    for (let i = 0; i < data.bagian.length; i++) {
      const ri = data.bagian[i].isi.findIndex((r) => rentang(r.ayat) === u);
      if (ri >= 0) {
        const key = `${i}:${ri}`;
        (baris[key] ||= []).includes(warna) || baris[key].push(warna);
        return;
      }
    }
  };
  for (const b of data.benang) {
    taruh(b.dari, b.warna);
    taruh(b.ke, b.warna);
  }
  return { bagian, baris };
}
