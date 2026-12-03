'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { IconBook, IconHeadphones, IconPlayCircle, IconRingkas, IconSearch } from './Icons';
import { SuratStats, trackStat } from './Stats';

export function Tabs({ slug, ringkas = false }: { slug: string; ringkas?: boolean }) {
  const p = usePathname();
  const base = `/surat/${slug}`;
  const items = [
    ...(ringkas ? [{ href: base, label: 'Ringkas', icon: <IconRingkas /> }] : []),
    { href: ringkas ? `${base}/baca` : base, label: 'Baca', icon: <IconBook /> },
    { href: `${base}/tonton`, label: 'Tonton', icon: <IconPlayCircle /> },
    { href: `${base}/dengarkan`, label: 'Dengarkan', icon: <IconHeadphones /> },
  ];
  return (
    <nav className="tabs-bar" aria-label="Pilih cara menikmati">
      <div className="wrap">
        <div className="tabs">
          {items.map((it) => (
            <Link
              key={it.href}
              href={it.href}
              aria-current={p === it.href ? 'page' : undefined}
              scroll={false}
              onClick={() => {
                // Ketuk tab Dengarkan = langsung putar (dibuka lewat tautan langsung tetap diam)
                if (it.href.endsWith('/dengarkan'))
                  try {
                    sessionStorage.setItem('qi-putar', slug);
                  } catch {}
              }}
            >
              {it.icon}
              {it.label}
            </Link>
          ))}
        </div>
      </div>
    </nav>
  );
}

export function ReadingProgress() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const on = () => {
      const h = document.documentElement;
      const max = h.scrollHeight - h.clientHeight;
      if (ref.current) ref.current.style.transform = `scaleX(${max > 0 ? h.scrollTop / max : 0})`;
    };
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);
  return <div ref={ref} className="progress" aria-hidden="true" />;
}

type CardItem = { slug: string; number: number; juz: number; name: string; arabic: string; meaning: string; ayat: number; place: string; tagline: string; aliases: string[]; hasVideo: boolean; hasAudio: boolean; addedAt: string; baru: boolean };

export function SuratSearch({ items }: { items: CardItem[] }) {
  const rail = useRef<HTMLDivElement>(null);
  const [edge, setEdge] = useState({ start: true, end: false });
  const [juz, setJuz] = useState<number | null>(null);
  const [menu, setMenu] = useState(false);
  const juzList = useMemo(() => [...new Set(items.map((i) => i.juz))].sort((a, b) => a - b), [items]);
  // Surat berlabel BARU di paling kiri (terbaru dulu); sisanya urut nomor surat. Berlaku juga di dalam juz.
  const urut = useMemo(
    () => [...items].sort((a, b) => a.number - b.number), // urut nomor surat; surat baru dikenali dari pita BARU (pilihan pemilik)
    [items],
  );
  const list = useMemo(() => (juz === null ? urut : urut.filter((i) => i.juz === juz)), [urut, juz]);
  const filterRef = useRef<HTMLDivElement>(null);

  // Penyaring juz dari tombol di blok halaman depan ("Selengkapnya")
  useEffect(() => {
    const on = (e: Event) => {
      const j = (e as CustomEvent).detail;
      setJuz(typeof j === 'number' && juzList.includes(j) ? j : null);
      setMenu(false);
    };
    window.addEventListener('qi-juz', on);
    return () => window.removeEventListener('qi-juz', on);
  }, [juzList]);

  // Tutup dropdown: ketuk di luar atau tekan Esc
  useEffect(() => {
    if (!menu) return;
    const out = (e: Event) => {
      if (!filterRef.current?.contains(e.target as Node)) setMenu(false);
    };
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setMenu(false);
    document.addEventListener('pointerdown', out);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('pointerdown', out);
      document.removeEventListener('keydown', esc);
    };
  }, [menu]);

  const updateEdge = () => {
    const r = rail.current;
    if (!r) return;
    setEdge({ start: r.scrollLeft < 8, end: r.scrollLeft + r.clientWidth > r.scrollWidth - 8 });
  };
  useEffect(() => {
    updateEdge();
    rail.current?.scrollTo({ left: 0, behavior: 'instant' as ScrollBehavior });
  }, [list]);
  const slide = (dir: number) => {
    const r = rail.current;
    if (!r) return;
    const card = r.querySelector('.shelf-card') as HTMLElement | null;
    const step = card ? card.offsetWidth + 16 : r.clientWidth * 0.8;
    r.scrollBy({ left: dir * step, behavior: 'smooth' });
  };

  return (
    <>
      <section id="daftar-surat" className="shelf" aria-labelledby="shelf-title">
        <div className="shelf-head wrap">
          <span className="blok-label blok-label-biru">SURAT TERSEDIA</span>
          <h2 id="shelf-title" className="shelf-head-judul">
            Pilih satu.
            <br />
            Pahami utuh.
          </h2>
          <p className="shelf-head-sub">Setiap surat dibahas dari awal sampai akhir: maknanya, susunannya, dan pesannya untuk hidup kita.</p>
        </div>
        <div className="juz-filter wrap" ref={filterRef}>
          <button type="button" className="juz-btn" onClick={() => setMenu((m) => !m)} aria-haspopup="listbox" aria-expanded={menu}>
            {juz === null ? 'Semua Juz' : `Juz ${juz}`}
            <svg className={`juz-chev${menu ? ' up' : ''}`} width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M5 9l7 7 7-7" />
            </svg>
          </button>
          {menu ? (
            <ul className="juz-menu" role="listbox" aria-label="Pilih juz">
              {[null, ...juzList].map((j) => (
                <li key={j ?? 'semua'} role="option" aria-selected={juz === j}>
                  <button
                    type="button"
                    className="juz-opt"
                    onClick={() => {
                      setJuz(j);
                      setMenu(false);
                    }}
                  >
                    <span>{j === null ? 'Semua Juz' : `Juz ${j}`}</span>
                    {juz === j ? (
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M5 12.5l4.5 4.5L19 7.5" />
                      </svg>
                    ) : null}
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
        {list.length ? (
          <>
            <div className="shelf-rail" ref={rail} onScroll={updateEdge}>
              {list.map((it, i) => {
                return (
                  <Link key={it.slug} href={`/surat/${it.slug}`} className="shelf-card">
                    <div className="shelf-upper">
                      <span className="shelf-eyebrow">Surat ke-{it.number}</span>
                      {it.baru ? (
                        <span className="pita" aria-label="Baru">
                          <span className="pita-isi">BARU</span>
                        </span>
                      ) : null}
                      <h3>{it.name.replace(/-/g, '\u2011')}</h3>
                      <p className="shelf-meaning">{it.meaning}</p>
                    </div>
                    {it.tagline ? <p className="shelf-tagline">{it.tagline}</p> : <span className="shelf-tagline" />}
                    <div className="shelf-lower">
                      <span className="shelf-ar" lang="ar">
                        {it.arabic}
                      </span>
                      <span className="shelf-facts">
                        {it.ayat} ayat · {it.place}
                        {it.hasVideo ? ' · Video' : ''}
                        {it.hasAudio ? ' · Audio' : ''}
                      </span>
                      <SuratStats slug={it.slug} compact />
                      <span className="shelf-go" aria-hidden="true">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M9 6l6 6-6 6" />
                        </svg>
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
            <div className="shelf-nav wrap">
              <button onClick={() => slide(-1)} disabled={edge.start} aria-label="Surat sebelumnya">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M15 6l-6 6 6 6" /></svg>
              </button>
              <button onClick={() => slide(1)} disabled={edge.end} aria-label="Surat berikutnya">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M9 6l6 6-6 6" /></svg>
              </button>
            </div>
          </>
        ) : (
          <p className="empty wrap">Belum ada surat.</p>
        )}
      </section>
    </>
  );
}

export function VideoEmbed({ id, title, slug }: { id: string; title: string; slug?: string }) {
  const [on, setOn] = useState(false);
  return (
    <div className="video-frame">
      {on ? (
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&playsinline=1`}
          title={title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
        />
      ) : (
        <button onClick={() => { setOn(true); if (slug) trackStat(slug, 'tonton'); }} style={{ backgroundImage: `url(https://i.ytimg.com/vi/${id}/hqdefault.jpg)` }} aria-label={`Putar video: ${title}`}>
          <span className="play">
            <svg width="30" height="30" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l11-6.5a1 1 0 0 0 0-1.72l-11-6.5A1 1 0 0 0 8 5.5z" /></svg>
          </span>
        </button>
      )}
    </div>
  );
}
