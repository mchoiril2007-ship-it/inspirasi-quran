// Peringkas otomatis: membuat ringkasan satu halaman dari naskah yang sudah ada (content/surat/<slug>.json).
// Isi TIDAK ditulis ulang; hanya diambil dari blok naskah. Data tambahan satu-satunya: content/peta/<slug>.json (ditulis tangan).
// File ini sengaja mandiri (tanpa alias '@/') supaya bisa dipakai juga oleh scripts/cek-ringkas.mjs.
import fs from 'node:fs';
import path from 'node:path';
// @ts-ignore - modul JS bersama dengan skrip sinkron
import SURAH from './surah-data.mjs';
// @ts-ignore - modul JS bersama dengan skrip sinkron
import { surahByNumber, surahByName, normalize } from './match.mjs';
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
  petaSurat: PetaSurat | null;
  perluDicek: string[];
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
  const perlu: string[] = [];
  {
    type Grup = { ayat: string; judul: string; golden: string | null; cadangan: string | null };
    const grup: Grup[] = [];
    let g: Grup | null = null;
    const akhirKalimat = (t: string) => {
      const ks = t.split(/(?<=[.!?]["”’)]?)\s+(?=[A-Z“"(‘])/).map((x) => x.trim()).filter(Boolean);
      return ks[ks.length - 1] || '';
    };
    for (const b of bagianH2(B, 'Bedah Surat')) {
      if (b.type === 'h3') {
        const m = b.text.match(HEAD_AYAT);
        if (m) {
          g = { ayat: m[2] && +m[2] !== +m[1] ? `${m[1]}–${m[2]}` : m[1], judul: m[3].trim(), golden: null, cadangan: null };
          grup.push(g);
        }
      } else if (g && b.type === 'callout' && (b as any).text?.trim()) {
        const t = (b as any).text.trim();
        if ((b as any).variant === 'golden') { if (!g.golden) g.golden = t; }
        else if ((b as any).variant === 'reflection') g.cadangan = t;
      } else if (g && b.type === 'p' && !g.cadangan) {
        // cadangan terakhir: kalimat penutup paragraf terakhir di ayat itu (dipakai bila tak ada callout refleksi)
      }
    }
    // cadangan dari paragraf bila tak ada callout refleksi: kalimat terakhir paragraf terakhir
    let gi = -1;
    const lastP: Record<number, string> = {};
    for (const b of bagianH2(B, 'Bedah Surat')) {
      if (b.type === 'h3' && b.text.match(HEAD_AYAT)) gi++;
      else if (gi >= 0 && b.type === 'p') lastP[gi] = (b as any).text;
    }
    const ada = grup.some((x) => x.golden);
    grup.forEach((x, i) => {
      if (x.golden) emasAyat.push({ ayat: x.ayat, judul: x.judul, teks: x.golden });
      else {
        const t = x.cadangan || akhirKalimat(lastP[i] || '');
        if (t) {
          emasAyat.push({ ayat: x.ayat, judul: x.judul, teks: t });
          perlu.push(`kalimat kunci perlu dicek: Ayat ${x.ayat} tidak punya kalimat kunci di naskah (diambil dari ${x.cadangan ? 'kalimat refleksi' : 'kalimat terakhir uraian ayat'})`);
        } else perlu.push(`kalimat kunci perlu dicek: Ayat ${x.ayat} tidak punya kalimat kunci di naskah`);
      }
    });
    if (!grup.length) perlu.push('kalimat kunci per ayat belum ada di naskah');
    void ada;
  }

  // Kalimat penutup: golden sentence di Penutup; bila tidak ada, kalimat terakhir paragraf penutup (ditandai perlu dicek)
  let kalimatPenutup = emas ? String(emas.text).trim() : null;
  if (!kalimatPenutup) {
    const terakhir = penutup[penutup.length - 1] || '';
    const ks = terakhir.split(/(?<=[.!?]["”’)]?)\s+(?=[A-Z“"(‘])/).map((x) => x.trim()).filter(Boolean);
    kalimatPenutup = ks[ks.length - 1] || null;
    if (kalimatPenutup) perlu.push('kalimat penutup tidak ada di naskah; dipakai kalimat terakhir paragraf penutup');
  }
  const petaS = buatPetaSurat(doc);

  const k = data?.ayatKunci;
  return {
    inti,
    ayatKunci: k ? { ayat: String(k.ayat), arab: k.arab, terjemahan: k.terjemahan } : null,
    peta,
    emasAyat,
    petaSurat: petaS,
    perluDicek: [...(petaS?.perluDicek || []), ...perlu],
    penutup,
    kalimatEmas: kalimatPenutup,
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


// ======================= Peta Surat (model sederhana ala Az-Zalzalah) =======================
// Urutan: surat sebelumnya → kelompok ayat surat ini (disambung garis) → surat sesudahnya.
// Isi diambil dari naskah (judul ayat di Bedah Surat / peta tulisan tangan, dan bagian "Hubungan dengan Surat Sebelum dan Sesudah"),
// hanya diringkas menjadi kalimat pendek. Surat yang disusun dari judul ayat ditandai "perlu dicek".
export type Sisi = { nama: string; slug: string | null; kalimat: string };
export type PetaSurat = { nama: string; nomor: number; ini: string; sebelum: Sisi | null; sesudah: Sisi | null; kelompok: { ayat: string; kalimat: string }[]; perluDicek: string[] };

const adaNaskah = (slug: string) => fs.existsSync(path.join(ROOT, 'content', 'surat', `${slug}.json`));

function kalimatKalimat(teks: string): string[] {
  return teks.split(/(?<=[.!?]["”’)]?)\s+(?=[A-Z“"(‘])/).map((x) => x.trim()).filter(Boolean);
}

function rapikan(k: string): string {
  let t = k
    .replace(/\(\s*(?:surat\s+)?\d+\s*(?::\s*\d+(?:\s*[-–]\s*\d+)?)?\s*\)/gi, ' ') // (surat 63), (63:9-10)
    .replace(/\s+/g, ' ')
    .replace(/^[\s,;:.-]+/, '')
    .replace(/^surat\s+(?:sebelumnya|sesudahnya)[\s,;:]*/i, '')
    .replace(/^(?:yang|dan|lalu|kemudian)\s+/i, '')
    .trim();
  // Potong di batas klausa bila terlalu panjang
  if (t.length > 90) {
    const cut = [...t.slice(0, 90).matchAll(/[,;]\s|\s(?:dan|sementara|sedangkan|lalu|tetapi|tapi|sehingga|padahal|sambil|karena)\s/g)].map((m) => m.index || 0).filter((i) => i > 40).pop();
    t = cut ? t.slice(0, cut) : t.slice(0, 90).replace(/\s+\S*$/, '');
  }
  t = t.replace(/[\s,;:]+$/, '');
  if (!t) return '';
  t = t[0].toUpperCase() + t.slice(1);
  return /[.!?]$/.test(t) ? t : t + '.';
}

/** Satu kalimat pendek tentang hubungan dengan surat bernomor `target`, dari paragraf hubungan di naskah. */
function ringkasSisi(teks: string, target: number): string {
  const ks = kalimatKalimat(teks);
  for (const k of ks) {
    const words = [...k.matchAll(/[\p{L}][\p{L}'’‑-]*/gu)].map((m) => ({ s: m.index || 0, e: (m.index || 0) + m[0].length }));
    for (let i = 0; i < words.length; i++) {
      for (let n = Math.min(3, words.length - i); n >= 1; n--) {
        const sp = k.slice(words[i].s, words[i + n - 1].e);
        const sr = surahByName(sp);
        if (sr && sr.number === target) {
          const r = rapikan(k.slice(words[i + n - 1].e));
          if (r.length >= 14) return r;
        }
      }
    }
  }
  return rapikan(ks[0] || '');
}

function bacaOverride(slug: string): any | null {
  try {
    return JSON.parse(fs.readFileSync(path.join(ROOT, 'content', 'peta-ringkas', `${slug}.json`), 'utf8'));
  } catch {
    return null;
  }
}

export function buatPetaSurat(doc: Doc): PetaSurat | null {
  const B = doc.blocks || [];
  const ov = bacaOverride(doc.slug);
  const perlu: string[] = [];

  // Kelompok ayat: peta tulisan tangan bila ada; kalau tidak, judul ayat di Bedah Surat
  let kelompok: PetaSurat['kelompok'] = [];
  const data = bacaPeta(doc.slug);
  if (ov?.kelompok?.length) kelompok = ov.kelompok.map((x: any) => ({ ayat: String(x.ayat), kalimat: String(x.kalimat) }));
  else if (data) kelompok = data.bagian.map((b) => ({ ayat: b.ayat, kalimat: b.judul }));
  else {
    const seen = new Set<number>();
    for (const b of bagianH2(B, 'Bedah Surat')) {
      if (b.type !== 'h3') continue;
      const m = b.text.match(HEAD_AYAT);
      if (!m || seen.has(+m[1])) continue;
      seen.add(+m[1]);
      kelompok.push({ ayat: m[2] && +m[2] !== +m[1] ? `${m[1]}–${m[2]}` : m[1], kalimat: m[3].trim().replace(/[.:]+$/, '') });
    }
    if (kelompok.length) perlu.push('kelompok ayat disusun dari judul ayat di Bedah Surat (peta di naskah berbentuk gambar)');
  }
  if (!kelompok.length) perlu.push('kelompok ayat tidak ditemukan di naskah');

  // Sebelum dan sesudah: dari paragraf "Hubungan dengan Surat Sebelum dan Sesudah"
  const hi = B.findIndex((b) => b.type === 'h3' && norm(b.text).startsWith('hubungan dengan surat sebelum dan sesudah'));
  const ps: string[] = [];
  if (hi >= 0) for (let j = hi + 1; j < B.length && B[j].type !== 'h2' && B[j].type !== 'h3'; j++) if (B[j].type === 'p') ps.push((B[j] as any).text);
  const semua = ps.join(' ').replace(/\s+/g, ' ').trim();
  const ks = kalimatKalimat(semua);
  let idx = ks.findIndex((k, n) => n > 0 && /^(surat\s+)?sesudahnya\b/i.test(k));
  if (idx < 0) idx = ks.findIndex((k, n) => n > 0 && /sesudahnya/i.test(k));
  const awalSesudah = ks.length > 0 && /^(surat\s+)?sesudahnya\b/i.test(ks[0]);
  let teksSebelum = '', teksSesudah = '';
  if (awalSesudah) teksSesudah = semua;
  else if (idx > 0) {
    teksSebelum = ks.slice(0, idx).join(' ');
    teksSesudah = ks.slice(idx).join(' ');
  } else if (doc.number >= 114) teksSebelum = semua;
  else if (doc.number <= 1) teksSesudah = semua;
  else teksSebelum = semua;

  const sisi = (n: number, teks: string, override: any): Sisi | null => {
    const sr = surahByNumber(n);
    if (!sr) return null;
    const kal = override?.kalimat || (teks ? ringkasSisi(teks, n) : '');
    if (!kal) perlu.push(`hubungan dengan ${sr.name} tidak terbaca dari naskah`);
    return { nama: sr.name, slug: adaNaskah(sr.slug) ? sr.slug : null, kalimat: kal };
  };
  const sebelum = doc.number > 1 ? sisi(doc.number - 1, teksSebelum, ov?.sebelum) : null;
  const sesudah = doc.number < 114 ? sisi(doc.number + 1, teksSesudah, ov?.sesudah) : null;

  // Penjelasan surat ini: kalimat di materi hubungan yang membicarakan surat ini sendiri
  const ini = ov?.ini?.kalimat || (semua ? ringkasSisi(semua, doc.number) : '');
  if (!ini) perlu.push('penjelasan surat ini tidak terbaca dari materi hubungan');

  return { nama: doc.name, nomor: doc.number, ini, sebelum, sesudah, kelompok, perluDicek: ov?.dicek ? [] : perlu };
}
