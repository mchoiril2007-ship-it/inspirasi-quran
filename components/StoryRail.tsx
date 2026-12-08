'use client';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { bacaDilihat, simpanUrutan, urutkanStory } from '@/lib/storySeen';

export type StoryItem = { slug: string; name: string; arabic: string; hash: string };

const PER_HARI = 7;

/** "Story Hari Ini" (pilihan pemilik Des 2026): surat terbaru selalu ada, sisanya bergilir tiap hari (WIB). */
function pilihanHariIni(items: StoryItem[], hari: number): StoryItem[] {
  if (items.length <= PER_HARI) return items;
  const [terbaru, ...sisa] = items;
  const n = PER_HARI - 1;
  const mulai = ((hari * n) % sisa.length + sisa.length) % sisa.length;
  return [terbaru, ...Array.from({ length: n }, (_, i) => sisa[(mulai + i) % sisa.length])];
}

/** Baris "1 Menit Memahami" (paling atas, ringkas): cincin biru = belum dilihat sampai habis, abu = sudah. Urutan seperti Instagram. */
export default function StoryRail({ items }: { items: StoryItem[] }) {
  const [dilihat, setDilihat] = useState<Record<string, string> | null>(null);
  const [hari, setHari] = useState<number | null>(null);
  const [semua, setSemua] = useState(false);
  const rail = useRef<HTMLDivElement>(null);
  const [kilau, setKilau] = useState(false);
  useEffect(() => {
    const baca = () => setDilihat(bacaDilihat());
    baca();
    setHari(Math.floor((Date.now() + 7 * 3600e3) / 86400e3)); // hari ke-n menurut jam WIB
    // kilau cincin satu kali, dimulai setelah urutan final terpasang (supaya tidak berulang saat disusun ulang)
    const t = window.setTimeout(() => setKilau(true), 60);
    window.addEventListener('pageshow', baca);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener('pageshow', baca);
    };
  }, []);
  // baris selalu mulai dari kiri (Story belum dilihat paling depan), tidak ikut terseret ke Story yang baru dipindah ke kanan
  useLayoutEffect(() => {
    rail.current?.scrollTo({ left: 0 });
  }, [dilihat]);
  if (!items.length) return null;
  const tampil = semua ? items : pilihanHariIni(items, hari ?? 0);
  const urut = urutkanStory(tampil, dilihat);
  const lebih = !semua && items.length > PER_HARI;
  return (
    <section className="sr" aria-label="1 Menit Memahami">
      <p className="sr-judul">{semua ? '1 Menit Memahami' : '1 Menit Memahami · Hari ini'}</p>
      <div className={`sr-rail${kilau ? ' sr-kilau' : ''}`} ref={rail}>
        {urut.map((it) => (
          <Link
            key={it.slug}
            href={`/story/${it.slug}`}
            className="sr-item"
            aria-label={`1 Menit Memahami Surat ${it.name}`}
            onClick={() => simpanUrutan(urut.map((x) => x.slug))}
          >
            <span className={`sr-ring${dilihat && dilihat[it.slug] === it.hash ? ' sr-lihat' : ''}`}>
              <span className="sr-dalam" lang="ar">
                {it.arabic}
              </span>
            </span>
            <span className="sr-nama">{it.name.replace(/-/g, '‑')}</span>
          </Link>
        ))}
        {lebih ? (
          <button type="button" className="sr-item sr-semua" onClick={() => setSemua(true)} aria-label={`Lihat semua ${items.length} Story`}>
            <span className="sr-ring sr-lihat">
              <span className="sr-dalam sr-plus">+{items.length - PER_HARI}</span>
            </span>
            <span className="sr-nama">Lihat semua</span>
          </button>
        ) : null}
      </div>
    </section>
  );
}
