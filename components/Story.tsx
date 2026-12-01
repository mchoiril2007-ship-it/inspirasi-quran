'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ShareButton } from './Share';
import type { Story as TStory } from '@/lib/story';

export const KUNCI_LIHAT = 'qi-story-dilihat';

export function tandaiDilihat(slug: string) {
  try {
    const a = JSON.parse(localStorage.getItem(KUNCI_LIHAT) || '[]');
    const list: string[] = Array.isArray(a) ? a : [];
    if (!list.includes(slug)) localStorage.setItem(KUNCI_LIHAT, JSON.stringify([...list, slug]));
  } catch {}
}

export default function Story({ s }: { s: TStory }) {
  const router = useRouter();
  const [i, setI] = useState(0);
  const sx = useRef<number | null>(null);
  const n = s.layar.length;
  const ke = useCallback((d: number) => setI((c) => Math.min(n - 1, Math.max(0, c + d))), [n]);

  const tutup = useCallback(() => {
    if (typeof window !== 'undefined' && window.history.length > 1 && document.referrer.startsWith(window.location.origin)) router.back();
    else router.push('/');
  }, [router]);

  useEffect(() => {
    tandaiDilihat(s.slug);
    document.documentElement.classList.add('story-buka');
    const key = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') ke(1);
      else if (e.key === 'ArrowLeft') ke(-1);
      else if (e.key === 'Escape') tutup();
    };
    window.addEventListener('keydown', key);
    return () => {
      document.documentElement.classList.remove('story-buka');
      window.removeEventListener('keydown', key);
    };
  }, [s.slug, ke, tutup]);

  const L = s.layar[i];
  const nm = s.nama.replace(/-/g, '‑');

  return (
    <div className="story" role="dialog" aria-modal="true" aria-label={`1 Menit Memahami Surat ${s.nama}`}>
      <div className="story-top">
        <div className="story-bars" aria-hidden="true">
          {s.layar.map((_, k) => (
            <span key={k} className={k <= i ? 'on' : ''} />
          ))}
        </div>
        <div className="story-bar">
          <span className="story-q" aria-hidden="true">
            Q
          </span>
          <span className="story-nama">{nm}</span>
          <span className="story-no">
            {i + 1}/{n}
          </span>
          <button type="button" className="story-x" onClick={tutup} aria-label="Tutup">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>
      </div>

      <div
        className="story-stage"
        onClick={(e) => {
          if ((e.target as HTMLElement).closest('a,button')) return;
          const x = e.clientX / window.innerWidth;
          ke(x < 0.3 ? -1 : 1);
        }}
        onTouchStart={(e) => (sx.current = e.touches[0].clientX)}
        onTouchEnd={(e) => {
          if (sx.current === null) return;
          const dx = e.changedTouches[0].clientX - sx.current;
          sx.current = null;
          if (Math.abs(dx) > 50) ke(dx < 0 ? 1 : -1);
        }}
      >
        <div className="story-scr" key={i}>
          {L.tipe === 'pembuka' ? (
            <div className="story-tengah">
              <div className="story-arab-besar" lang="ar">
                {s.arab}
              </div>
              <h1 className="story-judul">{nm}</h1>
              <p className="story-arti">{s.arti}</p>
              <p className="story-meta">
                Surat ke-{s.nomor} · {s.jumlahAyat} ayat
              </p>
              <p className="story-petunjuk">Ketuk sisi kanan layar untuk lanjut</p>
            </div>
          ) : null}

          {L.tipe === 'esensi' ? (
            <div className="story-tengah story-kiri">
              <span className="story-label">Esensi surat</span>
              <p className="story-esensi">{L.teks}</p>
            </div>
          ) : null}

          {L.tipe === 'ayat' ? (
            <div className="story-tengah story-kiri">
              <span className="story-label">Ayat {L.ayat}</span>
              <h2 className="story-h2">{L.judul}</h2>
              <div className="story-kotak">
                {L.arab ? (
                  <p className="story-ayat" lang="ar" dir="rtl">
                    {L.arab}
                  </p>
                ) : null}
                {L.terjemahan ? <p className="story-terjemah">{L.terjemahan}</p> : null}
                {L.ref ? <p className="story-ref">({L.ref})</p> : null}
              </div>
              {L.penjelasan ? <p className="story-penjelasan">{L.penjelasan}</p> : null}
            </div>
          ) : null}

          {L.tipe === 'pesan' ? (
            <div className="story-tengah story-kiri">
              <span className="story-label">Pesan untuk hidup</span>
              <p className="story-pesan">{L.teks}</p>
            </div>
          ) : null}

          {L.tipe === 'penutup' ? (
            <div className="story-tengah">
              <h2 className="story-judul story-judul-kecil">Surat {nm}</h2>
              <p className="story-arti">Selesai. Lanjutkan sesuai kebutuhan hati.</p>
              <div className="story-aksi">
                <Link href={`/surat/${s.slug}/baca`} className="kapsul kapsul-isi story-kapsul">
                  Baca lengkap
                </Link>
                <Link href={`/surat/${s.slug}/dengarkan`} className="kapsul kapsul-garis story-kapsul">
                  Dengarkan
                </Link>
                <ShareButton className="kapsul kapsul-garis story-kapsul" label={`Bagikan Story Surat ${s.nama}`} data={{ title: `1 Menit Memahami Surat ${s.nama}`, text: `1 Menit Memahami Surat ${s.nama}`, path: `/story/${s.slug}` }}>
                  Bagikan
                </ShareButton>
              </div>
              {s.berikut ? (
                <Link href={`/story/${s.berikut.slug}`} className="story-lanjut" replace>
                  Berikutnya: {s.berikut.nama.replace(/-/g, '‑')} ›
                </Link>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
