'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { KUNCI_LIHAT } from './Story';
import { StoryHit } from './Stats';

export type StoryItem = { slug: string; name: string; arabic: string };

/** Deretan lingkaran "1 Menit Memahami": cincin biru untuk yang belum dilihat, abu untuk yang sudah (disimpan di perangkat). */
export default function StoryRail({ items }: { items: StoryItem[] }) {
  const [lihat, setLihat] = useState<string[]>([]);
  useEffect(() => {
    try {
      const a = JSON.parse(localStorage.getItem(KUNCI_LIHAT) || '[]');
      if (Array.isArray(a)) setLihat(a);
    } catch {}
  }, []);
  if (!items.length) return null;
  return (
    <section className="sr" aria-labelledby="sr-title">
      <h2 id="sr-title" className="shelf-title wrap">
        <b>1 Menit Memahami.</b> Ketuk, lalu geser.
      </h2>
      <div className="sr-rail">
        {items.map((it) => (
          <Link key={it.slug} href={`/story/${it.slug}`} className="sr-item" aria-label={`1 Menit Memahami Surat ${it.name}`}>
            <span className={`sr-ring${lihat.includes(it.slug) ? ' sr-lihat' : ''}`}>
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
