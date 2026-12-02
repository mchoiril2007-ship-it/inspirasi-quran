import { getDoc, getDocs, getSurah, isPratinjau, slugAsli } from './content';
import { buatStory, type Story } from './story';
import { bridgeConfig } from './bridge';
import { ditambahkan } from './baru';

/** Persetujuan pemilik untuk Story draf: { slug: hash materi yang disetujui }, dari jembatan Google (diperbarui tiap ±1 menit). */
export async function getStorySetuju(segar = false): Promise<Record<string, string>> {
  const cfg = bridgeConfig();
  if (!cfg) return {};
  try {
    const res = await fetch(cfg.url + '?' + new URLSearchParams({ key: cfg.key, action: 'storyList' }), segar ? { redirect: 'follow', cache: 'no-store' } : { redirect: 'follow', next: { revalidate: 60 } });
    const j = JSON.parse(await res.text());
    if (j?.ok && j.disetujui && typeof j.disetujui === 'object') return j.disetujui;
  } catch {
    /* anggap belum ada persetujuan */
  }
  return {};
}

function infoOf(slug: string) {
  const s = getSurah(slug)!;
  return { arab: s.arabic, nama: s.name };
}

/** Semua Story (termasuk draf). `tayang` = lolos pencocokan, atau drafnya sudah disetujui untuk materi yang sama. */
export function semuaStory(setuju: Record<string, string>): (Story & { tayang: boolean })[] {
  const docs = getDocs();
  const base = docs.map((d) => buatStory(d, infoOf(d.slug), null));
  const tayang = (s: Story) => s.bersih || setuju[s.slug] === s.hash;
  return base.map((s, i) => {
    const sesudah = base.slice(i + 1).find((x) => tayang(x));
    return { ...s, tayang: tayang(s), berikut: sesudah ? { slug: sesudah.slug, nama: sesudah.nama } : null };
  });
}

/** Story yang tayang untuk satu surat, atau null bila belum tayang. */
export async function ambilStory(slug: string): Promise<Story | null> {
  if (isPratinjau(slug)) {
    // pratinjau: Story ditampilkan apa adanya (admin melihat persis seperti nanti); status lolos/draf ada di `bersih`
    const doc = getDoc(slug);
    const sr = getSurah(slug);
    return doc && sr ? buatStory(doc, { arab: sr.arabic, nama: sr.name }, null) : null;
  }
  const s = semuaStory(await getStorySetuju()).find((x) => x.slug === slug);
  return s && s.tayang ? s : null;
}

/** Urutan dasar Story yang tayang (surat terbaru di depan) + nama tiap surat, untuk perpindahan antarsurat. */
export async function urutanStory(slug = ''): Promise<{ urutan: string[]; nama: Record<string, string> }> {
  if (isPratinjau(slug)) return { urutan: [slug], nama: {} };
  const tayang = semuaStory(await getStorySetuju()).filter((x) => x.tayang);
  const tambah = new Map(getDocs().map((d) => [d.slug, ditambahkan(d.slug)]));
  const urut = [...tayang].sort((a, b) => (tambah.get(b.slug) || '').localeCompare(tambah.get(a.slug) || '') || b.nomor - a.nomor);
  return { urutan: urut.map((x) => x.slug), nama: Object.fromEntries(urut.map((x) => [x.slug, x.nama])) };
}
