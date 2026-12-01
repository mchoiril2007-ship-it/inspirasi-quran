import type { Doc } from './content';

// "1 Menit Memahami": layar-layar Story tiap surat. Isi DIAMBIL dari naskah (tidak ditulis ulang);
// bagian yang tak ada ditandai di `perlu` (dibaca halaman admin: "Story perlu dicek").
export type StoryLayar =
  | { tipe: 'pembuka' }
  | { tipe: 'esensi'; teks: string }
  | { tipe: 'ayat'; ayat: string; judul: string; arab: string; terjemahan: string; ref: string; penjelasan: string; sumber?: 'kunci' | 'uraian' }
  | { tipe: 'pesan'; teks: string }
  | { tipe: 'penutup' };

export type Story = {
  slug: string;
  nama: string;
  nomor: number;
  arab: string;
  arti: string;
  jumlahAyat: number;
  layar: StoryLayar[];
  berikut: { slug: string; nama: string } | null;
  perlu: string[];
};

const KALIMAT = (t: string) =>
  t
    .replace(/\s+/g, ' ')
    .trim()
    .split(/(?<=[.!?]["”’)]?)\s+(?=[A-Z“"(‘])/)
    .map((x) => x.trim())
    .filter(Boolean);

const HEAD = /^Ayat\s+(\d+)(?:\s*(?:-|–|sampai|dan)\s*(\d+))?(?:\s*\([^)]*\))?\s*:\s*(.+)$/i;
const MAKS_AYAH = 3;

// Kalimat penjelasan layar ayat: (a) kalimat kunci (golden) ayat/kelompok itu; (b) kalimat dari bagian ayat yang paling langsung
// menjelaskan maknanya. Tidak boleh menyebut ayat lain atau menjadi kalimat penyambung. Maks. 1–2 kalimat, ±25 kata.
const PENYAMBUNG = /^(tapi|tetapi|namun|dan|jadi|maka|sebab|padahal|sedangkan|sementara|karena itu|oleh karena itu|dengan demikian|itu sebabnya|setelah|sesudah|sesudahnya|sebelum|sebelumnya|lalu|kemudian|selanjutnya|berikutnya|selepas|pada ayat sebelumnya|di ayat sebelumnya|dari ayat sebelumnya|ayat (?:yang )?(?:sebelum|tadi|barusan|berikut)|ayat ini (?:menyambung|melanjutkan|kelanjutan)|ini menyambung|menyambung|melanjutkan|masih (?:dalam|bagian) )/i;
const KATA = (t: string) => t.split(/\s+/).filter(Boolean).length;

function sebutAyatLain(t: string, awal: number, akhir: number) {
  if (/\b(ayat|ayat-ayat)\s+(sebelum|sebelumnya|berikut|berikutnya|sesudah|sesudahnya|tadi|barusan|lalu)\b/i.test(t)) return true;
  if (/\bayat\s+(pertama|kedua|ketiga|keempat|kelima|keenam|ketujuh|kedelapan|kesembilan|kesepuluh|terakhir|lain|yang lain)\b/i.test(t)) return true;
  if (/\b(surat|surah)\s+(sebelum|sebelumnya|sesudah|sesudahnya)\b/i.test(t)) return true;
  const re = /\b(?:ayat|ayat-ayat|QS\.?[^:\d]{0,30}:)\s*(\d+)(?:\s*(?:-|–|dan|sampai)\s*(\d+))?/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(t))) {
    const a = +m[1];
    const b = m[2] ? +m[2] : a;
    if (a < awal || b > akhir) return true;
  }
  return false;
}
const layak = (k: string, awal: number, akhir: number) => KATA(k) >= 5 && !PENYAMBUNG.test(k.trim()) && !/\bmenyambung\b/i.test(k) && !sebutAyatLain(k, awal, akhir);

/** Gabungkan kalimat pertama dengan kalimat kedua bila masih pendek (maks. ±28 kata). */
function ringkasKalimat(ks: string[], awal: number, akhir: number): string {
  const v = ks.filter((k) => layak(k, awal, akhir));
  if (!v.length) return '';
  const pertama = v.find((k) => KATA(k) <= 30) || v[0];
  const i = ks.indexOf(pertama);
  const kedua = ks[i + 1];
  return kedua && layak(kedua, awal, akhir) && KATA(pertama) < 14 && KATA(pertama) + KATA(kedua) <= 28 ? `${pertama} ${kedua}` : pertama;
}

export function pilihPenjelasan(blok: Doc['blocks'], awal: number, akhir: number): { teks: string; dari: 'kunci' | 'uraian' | '' } {
  const gold = blok.find((b) => b.type === 'callout' && b.variant === 'golden' && String((b as any).text).trim()) as any;
  if (gold) {
    const ks = KALIMAT(String(gold.text));
    const t = ks.slice(0, 2).join(' ');
    if (t && !PENYAMBUNG.test(t.trim()) && !sebutAyatLain(t, awal, akhir)) return { teks: ks.length > 2 && KATA(t) > 35 ? ks[0] : t, dari: 'kunci' };
  }
  // uraian: utamakan paragraf di bawah label "Konteks Ayat", lalu paragraf lain
  let label = '';
  const utama: string[][] = [];
  const lain: string[][] = [];
  for (const b of blok) {
    if (b.type === 'label') label = b.text.toLowerCase();
    else if (b.type === 'p') (label.includes('konteks') ? utama : lain).push(KALIMAT((b as any).text));
    else if (b.type === 'h3') label = b.text.toLowerCase();
  }
  const semua = [...utama, ...lain];
  const CUE = /\b(artinya|berarti|maksudnya|yaitu|bermakna|menunjukkan|mengajarkan|menegaskan|menjelaskan|mengingatkan|menggambarkan|mengajak|adalah|menyatakan)\b/i;
  for (const ks of semua) {
    const i = ks.findIndex((k) => layak(k, awal, akhir) && CUE.test(k) && KATA(k) <= 30);
    if (i >= 0) return { teks: ks[i], dari: 'uraian' };
  }
  for (const ks of semua) {
    const t = ringkasKalimat(ks, awal, akhir);
    if (t) return { teks: t, dari: 'uraian' };
  }
  return { teks: '', dari: '' };
}

function bagian(B: Doc['blocks'], nama: string) {
  const i = B.findIndex((b) => b.type === 'h2' && b.text.toLowerCase().includes(nama));
  if (i < 0) return [];
  let j = i + 1;
  while (j < B.length && B[j].type !== 'h2') j++;
  return B.slice(i + 1, j);
}

export type PilihanTangan = Record<string, string[]>; // ayat → kalimat kutipan dari naskah

export function buatStory(doc: Doc, info: { arab: string; arti: string; ayat: number; nama: string }, berikut: Story['berikut'], pilihan: PilihanTangan = {}): Story | null {
  const B = doc.blocks || [];
  const perlu: string[] = [];
  const key = B.find((b) => b.type === 'callout' && b.variant === 'key') as any;
  const esensi = key ? KALIMAT(String(key.text).replace(/\n+/g, ' ')).slice(0, 3).join(' ') : '';
  if (!esensi) return null;

  // Kelompok ayat: tiap judul "Ayat N–M: …" di Bedah Surat
  const bedah = bagian(B, 'bedah surat');
  const grup: { ayat: string; judul: string; blok: Doc['blocks'] }[] = [];
  for (const b of bedah) {
    if (b.type === 'h3') {
      const m = b.text.match(HEAD);
      if (m) grup.push({ ayat: m[2] && +m[2] !== +m[1] ? `${m[1]}–${m[2]}` : m[1], judul: m[3].trim().replace(/[.:]+$/, ''), blok: [] });
      else if (grup.length) grup[grup.length - 1].blok.push(b); // judul lain (mis. "Titik Terang") masih bagian kelompok
    } else if (grup.length) grup[grup.length - 1].blok.push(b);
  }
  if (!grup.length) return null;

  const layar: StoryLayar[] = [{ tipe: 'pembuka' }, { tipe: 'esensi', teks: esensi }];
  for (const g of grup) {
    const ayahs = g.blok.filter((b) => b.type === 'ayah').slice(0, MAKS_AYAH) as any[];
    const arab = ayahs.map((a) => a.arabic).join(' ');
    const terj = ayahs.map((a) => a.translation).filter(Boolean).join(' ');
    const nomor = ayahs.flatMap((a) => a.ayahs || []);
    const ref = nomor.length ? `QS. ${info.nama}: ${nomor.length > 1 ? `${nomor[0]}–${nomor[nomor.length - 1]}` : nomor[0]}` : '';
    const [a0, a1] = g.ayat.split('–').map(Number);
    let pj = pilihPenjelasan(g.blok, a0, a1 || a0);
    // pilihan tulisan tangan (kutipan persis dari naskah) dipakai bila tak ada kalimat kunci
    const tangan = pilihan[g.ayat];
    if (pj.dari !== 'kunci' && tangan?.length) {
      const teksNaskah = g.blok.filter((b) => b.type === 'p').map((b) => (b as any).text.replace(/\s+/g, ' ')).join(' ');
      if (tangan.every((k) => teksNaskah.includes(k))) pj = { teks: tangan.join(' '), dari: 'uraian' };
    }
    const penjelasan = pj.teks;
    if (!arab) perlu.push(`Ayat ${g.ayat}: kutipan ayat tidak ditemukan`);
    if (!terj) perlu.push(`Ayat ${g.ayat}: terjemahan tidak ditemukan`);
    if (!penjelasan) perlu.push(`Ayat ${g.ayat}: tidak menemukan kalimat penjelasan yang pas (tanpa penyambung/nomor ayat lain)`);
    if (penjelasan && KATA(penjelasan) > 40) perlu.push(`Ayat ${g.ayat}: kalimat penjelasan panjang (${KATA(penjelasan)} kata)`);
    layar.push({ tipe: 'ayat', ayat: g.ayat, judul: g.judul, arab, terjemahan: terj, ref, penjelasan, sumber: pj.dari || undefined });
  }

  // Pesan untuk hidup: kalimat emas penutup; bila tak ada, kalimat terakhir paragraf penutup
  const penutup = bagian(B, 'penutup');
  const emas = penutup.find((b) => b.type === 'callout' && b.variant === 'golden') as any;
  let pesan = emas ? String(emas.text).trim() : '';
  if (!pesan) {
    const last = [...penutup].reverse().find((b) => b.type === 'p') as any;
    pesan = last ? KALIMAT(last.text).slice(-1)[0] || '' : '';
    perlu.push(pesan ? 'pesan untuk hidup: tidak ada kalimat emas di Penutup, dipakai kalimat terakhir penutup' : 'pesan untuk hidup tidak ditemukan');
  }
  if (pesan) layar.push({ tipe: 'pesan', teks: pesan });
  layar.push({ tipe: 'penutup' });

  return { slug: doc.slug, nama: info.nama, nomor: doc.number, arab: info.arab, arti: info.arti, jumlahAyat: info.ayat, layar, berikut, perlu };
}

/** Untuk pemeriksaan manual: kalimat-kalimat layak dari uraian satu kelompok ayat. */
export function kandidatPenjelasan(doc: Doc, ayat: string): string[] {
  const B = doc.blocks || [];
  const bedah = bagian(B, 'bedah surat');
  const [a0, a1] = ayat.split('–').map(Number);
  const out: string[] = [];
  let on = false;
  let label = '';
  const utama: string[] = [];
  const lain: string[] = [];
  for (const b of bedah) {
    if (b.type === 'h3') {
      const m = b.text.match(HEAD);
      if (m) on = (m[2] && +m[2] !== +m[1] ? `${m[1]}–${m[2]}` : m[1]) === ayat;
      label = b.text.toLowerCase();
    } else if (on && b.type === 'label') label = b.text.toLowerCase();
    else if (on && b.type === 'p') for (const k of KALIMAT((b as any).text)) if (layak(k, a0, a1 || a0)) (label.includes('konteks') ? utama : lain).push(k);
  }
  return [...utama, ...lain, ...out];
}
