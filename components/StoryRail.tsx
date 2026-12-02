'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { bacaDilihat, simpanUrutan, urutkanStory } from '@/lib/storySeen';

export type StoryItem = { slug: string; name: string; arabic: string; hash: string };

/** Baris "1 Menit Memahami" (paling atas, ringkas): cincin biru = belum dilihat sampai habis, abu = sudah. Urutan seperti Instagram. */
export default function StoryRail({ items }: { items: StoryItem[] }) {
  const [dilihat, setDilihat] = useState<Record<string, string> | null>(null);
  useEffect(() => {
    const baca = () => setDilihat(bacaDilihat());
    baca();
    window.addEventListener('pageshow', baca);
    return () => window.removeEventListener('pageshow', baca);
  }, []);
  if (!items.length) return null;
  const urut = urutkanStory(items, dilihat);
  return (
    <section className="sr" aria-label="1 Menit Memahami">
      <div className="sr-rail">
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
