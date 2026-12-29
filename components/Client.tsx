'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import TitikGeser from './TitikGeser';
import { juzSpan, juzAyat } from '@/lib/juz';
import { usePathname } from 'next/navigation';
import { IconBook, IconHeadphones, IconPlayCircle, IconRingkas, IconSearch } from './Icons';
import { SuratStats, trackStat } from './Stats';

export function Tabs({ slug, ringkas = false }: { slug: string; ringkas?: boolean }) {
  const p = usePathname();
  const base = `/surat/${slug}`;
  // Pindah tab saat sudah menggulir jauh: halaman tujuan (Dengarkan/Tonton) lebih pendek, jadi tanpa ini
  // layar mendarat di bagian Langganan paling bawah. Kembalikan ke awal isi tab (bilah tab tetap di atas).
  const patok = useRef<HTMLDivElement>(null);
  const pindah = useRef(false);
  useEffect(() => {
    if (!pindah.current) return;
    pindah.current = false;
    const el = patok.current;
    if (!el) return;
    const kepala = parseFloat(getComputedStyle(el.nextElementSibling as Element).top) || 0;
    const y = el.getBoundingClientRect().top + window.scrollY - kepala;
    if (window.scrollY > y) window.scrollTo({ top: y, behavior: 'instant' as ScrollBehavior });
  }, [p]);
  const items = [
    ...(ringkas ? [{ href: base, label: 'Ringkas', icon: <IconRingkas /> }] : []),
    { href: ringkas ? `${base}/baca` : base, label: 'Baca', icon: <IconBook /> },
    { href: `${base}/tonton`, label: 'Tonton', icon: <IconPlayCircle /> },
    { href: `${base}/dengarkan`, label: 'Dengarkan', icon: <IconHeadphones /> },
  ];
  return (
    <>
    <div ref={patok} aria-hidden="true" />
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
                pindah.current = true;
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
    </>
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

const BULAN_ID = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
/** Kapan surat tayang (WIB): "Hari ini" / "Kemarin" / "n hari lalu" / "12 Des". Sebelum terpasang di perangkat: tanggal saja. */
function kapanTayang(iso: string, now: number | null): string {
  const t = Date.parse(iso);
  if (!Number.isFinite(t)) return '';
  const WIB = 7 * 3600000;
  const d = new Date(t + WIB);
  const tgl = `${d.getUTCDate()} ${BULAN_ID[d.getUTCMonth()]}`;
  if (now == null) return tgl;
  const sel = Math.floor((now + WIB) / 86400000) - Math.floor((t + WIB) / 86400000);
  if (sel <= 0) return 'Hari ini';
  if (sel === 1) return 'Kemarin';
  if (sel < 7) return `${sel} hari lalu`;
  return tgl;
}

export function SuratSearch({ items }: { items: CardItem[] }) {
  const rail = useRef<HTMLDivElement>(null);
  const [edge, setEdge] = useState({ start: true, end: false });
  const [juz, setJuz] = useState<number | null>(null);
  const [menu, setMenu] = useState(false);
  // "Terbaru" (bawaan): surat terakhir tayang paling depan, menggantikan bagian Baru Terbit (pilihan pemilik, Des 2026, mockup Opsi E)
  const [terbaru, setTerbaru] = useState(true);
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => setNow(Date.now()), []);
  // Juz dihitung dari semua juz yang dilewati tiap surat (Al-Baqarah = juz 1, 2, 3), bukan hanya juz awalnya.
  const juzList = useMemo(() => [...new Set(items.flatMap((i) => juzSpan(i.number)))].sort((a, b) => a - b), [items]);
  // Kelengkapan tiap juz: surat yang sudah tayang dibanding semua surat yang ada di juz itu (seluruhnya atau sebagian).
  const juzIsi = useMemo(() => {
    const total = new Map<number, number>();
    for (let n = 1; n <= 114; n++) for (const j of juzSpan(n)) total.set(j, (total.get(j) || 0) + 1);
    const ada = new Map<number, number>();
    for (const it of items) for (const j of juzSpan(it.number)) ada.set(j, (ada.get(j) || 0) + 1);
    return new Map(juzList.map((j) => [j, { ada: ada.get(j) || 0, total: total.get(j) || 0 }]));
  }, [items, juzList]);
  const juzLengkap = juzList.filter((j) => { const x = juzIsi.get(j); return !!x && x.total > 0 && x.ada >= x.total; });
  // Surat berlabel BARU di paling kiri (terbaru dulu); sisanya urut nomor surat. Berlaku juga di dalam juz.
  const urut = useMemo(
    () => [...items].sort((a, b) => a.number - b.number), // urut nomor surat; surat baru dikenali dari pita BARU (pilihan pemilik)
    [items],
  );
  const urutBaru = useMemo(
    () => [...items].sort((a, b) => (b.addedAt || '').localeCompare(a.addedAt || '') || a.number - b.number),
    [items],
  );
  const list = useMemo(
    () => (juz !== null ? urut.filter((i) => juzSpan(i.number).includes(juz)) : terbaru ? urutBaru : urut),
    [urut, urutBaru, juz, terbaru],
  );
  const filterRef = useRef<HTMLDivElement>(null);

  // Penyaring juz dari tombol di blok halaman depan ("Selengkapnya")
  useEffect(() => {
    const on = (e: Event) => {
      const j = (e as CustomEvent).detail;
      setJuz(typeof j === 'number' && juzList.includes(j) ? j : null);
      if (typeof j === 'number') setTerbaru(false);
      setMenu(false);
    };
    const buka = () => setMenu(true);
    window.addEventListener('qi-juz', on);
    window.addEventListener('qi-buka-juz', buka);
    return () => {
      window.removeEventListener('qi-juz', on);
      window.removeEventListener('qi-buka-juz', buka);
    };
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

  // Efek geser ala kartu "aplikasi terbaru" di HP (pilihan pemilik Des 2026): kartu tengah utuh,
  // tetangganya mengecil, meredup, dan terselip di belakang. Hanya di layar HP, mati bila "kurangi gerakan".
  useEffect(() => {
    const el = rail.current;
    if (!el) return;
    const hp = window.matchMedia('(max-width: 759px)');
    const tenang = window.matchMedia('(prefers-reduced-motion: reduce)');
    let t = 0;
    const atur = () => {
      const aktif = hp.matches && !tenang.matches;
      el.classList.toggle('shelf-geser', aktif);
      const ks = Array.from(el.querySelectorAll<HTMLElement>('.shelf-card'));
      if (!aktif) {
        ks.forEach((k) => { k.style.transform = ''; k.style.opacity = ''; k.style.zIndex = ''; });
        return;
      }
      const tengah = el.scrollLeft + el.clientWidth / 2;
      ks.forEach((k) => {
        const d = (k.offsetLeft + k.offsetWidth / 2 - tengah) / k.offsetWidth;
        const a = Math.min(1, Math.abs(d));
        k.style.transform = `translateX(${(-d * 14).toFixed(2)}%) scale(${(1 - 0.12 * a).toFixed(3)})`;
        k.style.opacity = String(1 - 0.4 * a);
        k.style.zIndex = String(100 - Math.round(a * 50));
      });
    };
    const onScroll = () => { cancelAnimationFrame(t); t = requestAnimationFrame(atur); };
    el.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    hp.addEventListener?.('change', onScroll);
    atur();
    return () => {
      cancelAnimationFrame(t);
      el.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      hp.removeEventListener?.('change', onScroll);
    };
  }, [list]);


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
          <button
            type="button"
            className={`urut-btn${terbaru && juz === null ? ' aktif' : ''}`}
            aria-pressed={terbaru && juz === null}
            onClick={() => {
              setJuz(null);
              setTerbaru(true);
              setMenu(false);
              rail.current?.scrollTo({ left: 0, behavior: 'smooth' });
            }}
          >
            Terbaru
          </button>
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
                      setTerbaru(false);
                      setMenu(false);
                    }}
                  >
                    <span>{j === null ? 'Semua Juz' : `Juz ${j}`}</span>
                    {j !== null && juzIsi.get(j) ? (
                      juzLengkap.includes(j) ? (
                        <span className="juz-tanda">✓ Lengkap</span>
                      ) : (
                        <span className="juz-tanda blm">{juzIsi.get(j)!.ada} dari {juzIsi.get(j)!.total}</span>
                      )
                    ) : null}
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
                // Saat satu juz dipilih dan surat ini hanya sebagian masuk juz itu (mis. Al-Baqarah di juz 2),
                // kartu menunjukkan rentang ayatnya dan membuka naskah tepat di ayat awal juz.
                const bag = juz !== null ? juzAyat(it.number, juz, it.ayat) : null;
                const href = bag && bag.dari > 1 ? `/surat/${it.slug}/baca#ayat-${bag.dari}` : `/surat/${it.slug}`;
                return (
                  <Link key={it.slug} href={href} className="shelf-card">
                    <div className="shelf-upper">
                      <span className="shelf-eyebrow">Surat ke-{it.number}</span>
                      {i === 0 && terbaru && juz === null && it.addedAt ? (
                        <span className={`shelf-terbaru${it.baru ? ' baru' : ''}`}>
                          {it.baru ? 'BARU' : 'TERBARU'} · {kapanTayang(it.addedAt, now)}
                        </span>
                      ) : bag ? (
                        <span className="shelf-terbaru">
                          Juz {juz} · Ayat {bag.dari}–{bag.sampai}
                        </span>
                      ) : it.baru ? (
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
            <TitikGeser rel={rail} ulang={list} />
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
