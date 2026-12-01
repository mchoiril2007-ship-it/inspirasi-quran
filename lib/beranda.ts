import base from '../content/beranda.json';
import { bridgeConfig } from './bridge';

export type Beranda = {
  sorotan: { aktif: boolean; label: string; judul: string; kalimat: string; juz: number; tombolSelengkapnya: string; tombolDengarkan: string; slugDengarkan: string; daftarSurat: string };
  pilihan: { slug: string; tema: string };
  tampilkanPembaca: boolean;
};

export const BERANDA_BAWAAN: Beranda = { sorotan: base.sorotan as Beranda['sorotan'], pilihan: base.pilihan as Beranda['pilihan'], tampilkanPembaca: true };

const teks = (v: unknown, d: string, maks = 200) => (typeof v === 'string' ? v.trim().slice(0, maks) : d);

/** Gabungkan isi tersimpan dengan bawaan; nilai tak valid diabaikan. */
export function rapikanBeranda(x: any): Beranda {
  const s = x?.sorotan || {};
  const p = x?.pilihan || {};
  const b = BERANDA_BAWAAN;
  const juz = Number(s.juz);
  return {
    sorotan: {
      aktif: typeof s.aktif === 'boolean' ? s.aktif : b.sorotan.aktif,
      label: teks(s.label, b.sorotan.label, 30),
      judul: teks(s.judul, b.sorotan.judul, 60) || b.sorotan.judul,
      kalimat: teks(s.kalimat, b.sorotan.kalimat, 200) || b.sorotan.kalimat,
      juz: Number.isInteger(juz) && juz >= 1 && juz <= 30 ? juz : s.juz === '' || s.juz === 0 ? 0 : b.sorotan.juz,
      tombolSelengkapnya: teks(s.tombolSelengkapnya, b.sorotan.tombolSelengkapnya, 30) || b.sorotan.tombolSelengkapnya,
      tombolDengarkan: teks(s.tombolDengarkan, b.sorotan.tombolDengarkan, 30) || b.sorotan.tombolDengarkan,
      slugDengarkan: teks(s.slugDengarkan, '', 80),
      daftarSurat: teks(s.daftarSurat, '', 400),
    },
    tampilkanPembaca: typeof x?.tampilkanPembaca === 'boolean' ? x.tampilkanPembaca : true,
    pilihan: { slug: teks(p.slug, b.pilihan.slug, 80) || b.pilihan.slug, tema: teks(p.tema, '', 160) },
  };
}

/** Isi blok halaman depan: dari jembatan Google (diperbarui tiap ±1 menit), cadangannya berkas bawaan. */
export async function getBeranda(segar = false): Promise<Beranda> {
  const cfg = bridgeConfig();
  if (!cfg) return BERANDA_BAWAAN;
  try {
    const res = await fetch(cfg.url + '?' + new URLSearchParams({ key: cfg.key, action: 'berandaGet' }), segar ? { redirect: 'follow', cache: 'no-store' } : { redirect: 'follow', next: { revalidate: 60 } });
    const j = JSON.parse(await res.text());
    if (j?.ok && j.data) return rapikanBeranda(j.data);
  } catch {
    /* pakai bawaan */
  }
  return BERANDA_BAWAAN;
}
