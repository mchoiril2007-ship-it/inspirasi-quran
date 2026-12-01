import type { Doc } from './content';

// "1 Menit Memahami": layar-layar Story tiap surat. Isi DIAMBIL dari naskah (tidak ditulis ulang);
// bagian yang tak ada ditandai di `perlu` (dibaca halaman admin: "Story perlu dicek").
export type StoryLayar =
  | { tipe: 'pembuka' }
  | { tipe: 'esensi'; teks: string }
  | { tipe: 'ayat'; ayat: string; judul: string; arab: string; terjemahan: string; ref: string; penjelasan: string }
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

function bagian(B: Doc['blocks'], nama: string) {
  const i = B.findIndex((b) => b.type === 'h2' && b.text.toLowerCase().includes(nama));
  if (i < 0) return [];
  let j = i + 1;
  while (j < B.length && B[j].type !== 'h2') j++;
  return B.slice(i + 1, j);
}

export function buatStory(doc: Doc, info: { arab: string; arti: string; ayat: number; nama: string }, berikut: Story['berikut']): Story | null {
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
    const p = g.blok.find((b) => b.type === 'p') as any;
    const arab = ayahs.map((a) => a.arabic).join(' ');
    const terj = ayahs.map((a) => a.translation).filter(Boolean).join(' ');
    const nomor = ayahs.flatMap((a) => a.ayahs || []);
    const ref = nomor.length ? `QS. ${info.nama}: ${nomor.length > 1 ? `${nomor[0]}–${nomor[nomor.length - 1]}` : nomor[0]}` : '';
    const penjelasan = p ? KALIMAT(p.text)[0] || '' : '';
    if (!arab) perlu.push(`Ayat ${g.ayat}: kutipan ayat tidak ditemukan`);
    if (!terj) perlu.push(`Ayat ${g.ayat}: terjemahan tidak ditemukan`);
    if (!penjelasan) perlu.push(`Ayat ${g.ayat}: kalimat penjelasan tidak ditemukan`);
    layar.push({ tipe: 'ayat', ayat: g.ayat, judul: g.judul, arab, terjemahan: terj, ref, penjelasan });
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
