'use client';
// Penghitung pembaca per surat: tampil ke publik (bila sakelar admin menyala) + pencatat kejadian.
import { useEffect, useRef, useState } from 'react';
import { angkaSingkat } from '@/lib/format';
import { track, type Metrik } from '@/lib/tracker';

export type Kind = 'baca' | 'dengar' | 'tonton';
type Hitung = { baca: number; dengar: number; tonton: number; ringkas?: number; story?: number };
type Counts = Record<string, Hitung>;

let cache: { stats: Counts; tampil: boolean; satu: boolean } | null = null;
let loading: Promise<unknown> | null = null;
const listeners = new Set<() => void>();

function load() {
  if (!loading) {
    loading = fetch('/api/stats')
      .then((r) => r.json())
      .then((d) => (cache = d.ok ? { stats: d.stats || {}, tampil: d.tampil !== false, satu: !!d.satu } : null))
      .catch(() => null);
  }
  return loading;
}

const METRIK_LAMA: Record<Kind, Metrik> = { baca: 'b', dengar: 'd', tonton: 't' };

/** Catat satu kunjungan/putaran (penghitung lama + pelacak baru) dan naikkan angka di layar. */
export function trackStat(slug: string, kind: Kind) {
  // Setelah penghitung lama disatukan ke pelacak (`satu`), cukup satu kiriman lewat pelacak.
  if (!cache?.satu) {
    try {
      fetch('/api/stats', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ slug, kind }), keepalive: true }).catch(() => {});
    } catch {}
  }
  track(slug, METRIK_LAMA[kind]);
  if (cache) {
    cache.stats[slug] = Object.assign({ baca: 0, dengar: 0, tonton: 0 }, cache.stats[slug] || {});
    cache.stats[slug][kind]++;
    listeners.forEach((f) => f());
  }
}

export function useStats() {
  const [, force] = useState(0);
  useEffect(() => {
    const f = () => force((n) => n + 1);
    listeners.add(f);
    load().then(f);
    return () => {
      listeners.delete(f);
    };
  }, []);
  return cache && cache.tampil ? cache.stats : null;
}

const EyeIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
    <circle cx="12" cy="12" r="3" />
  </svg>
);

/** Kartu: "👁 1,2 rb kali dibaca"; halaman surat: "1,2 rb kali dibaca · 340 kali didengarkan". */
export function SuratStats({ slug, compact = false }: { slug: string; compact?: boolean }) {
  const stats = useStats();
  if (!stats) return null;
  const c = stats[slug] || { baca: 0, dengar: 0, tonton: 0 };
  const dibaca = (c.baca || 0) + (c.ringkas || 0) + (c.story || 0);
  if (!dibaca && !c.dengar && !c.tonton) return null;
  if (compact)
    return dibaca || c.tonton ? (
      <span className="hit-mini">
        <EyeIcon />
        <span>{[dibaca ? `${angkaSingkat(dibaca)} kali dibaca` : '', c.tonton ? `${angkaSingkat(c.tonton)} kali ditonton` : ''].filter(Boolean).join(' · ')}</span>
      </span>
    ) : null;
  return (
    <p className="hit-row" aria-label="Jumlah pembaca surat ini">
      {[dibaca ? `${angkaSingkat(dibaca)} kali dibaca` : '', c.dengar ? `${angkaSingkat(c.dengar)} kali didengarkan` : '', c.tonton ? `${angkaSingkat(c.tonton)} kali ditonton` : ''].filter(Boolean).join(' · ')}
    </p>
  );
}

/** Di bawah nama surat pada lingkaran "1 Menit Memahami": "560 kali dilihat". */
export function StoryHit({ slug }: { slug: string }) {
  const stats = useStats();
  const n = stats?.[slug]?.story || 0;
  if (!n) return null;
  return <span className="sr-hit">{angkaSingkat(n)} kali dilihat</span>;
}

/** Catat satu kali halaman dibuka (mis. Ringkas). */
export function TrackOpen({ slug, m }: { slug: string; m: Metrik }) {
  useEffect(() => {
    track(slug, m);
  }, [slug, m]);
  return null;
}

/** Dipasang di halaman Baca: hitung satu kali setiap halaman dibuka. */
export function TrackView({ slug, kind }: { slug: string; kind: Kind }) {
  useEffect(() => {
    trackStat(slug, kind);
  }, [slug, kind]);
  return null;
}

/** Penanda akhir naskah: tercatat "Baca sampai akhir" saat penanda ini terlihat. */
export function TrackAkhirBaca({ slug }: { slug: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    let done = false;
    const io = new IntersectionObserver((es) => {
      if (!done && es.some((e) => e.isIntersecting)) {
        done = true;
        track(slug, 'bs');
        io.disconnect();
      }
    });
    io.observe(el);
    return () => io.disconnect();
  }, [slug]);
  return <div ref={ref} aria-hidden="true" style={{ height: 1 }} />;
}
