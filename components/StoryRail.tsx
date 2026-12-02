'use client';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { bacaDilihat, simpanUrutan, urutkanStory } from '@/lib/storySeen';

export type StoryItem = { slug: string; name: string; arabic: string; hash: string };

/** Baris "1 Menit Memahami" (paling atas, ringkas): cincin biru = belum dilihat sampai habis, abu = sudah. Urutan seperti Instagram. */
export default function StoryRail({ items }: { items: StoryItem[] }) {
  const [dilihat, setDilihat] = useState<Record<string, string> | null>(null);
  const rail = useRef<HTMLDivElement>(null);
  const [kilau, setKilau] = useState(false);
  useEffect(() => {
    const baca = () => setDilihat(bacaDilihat());
    baca();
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
  const urut = urutkanStory(items, dilihat);
  return (
    <section className="sr" aria-label="1 Menit Memahami">
      <p className="sr-judul">1 Menit Memahami</p>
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
      </div>
    </section>
  );
}
