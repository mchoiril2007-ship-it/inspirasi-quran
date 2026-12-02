'use client';
import { Children, useEffect, useRef, useState } from 'react';

/** Tile sorotan yang bisa digeser: slide pertama sorotan juz, sesudahnya surat terbaru. Titik penanda di bawah. */
export default function SorotGeser({ children }: { children: React.ReactNode }) {
  const slides = Children.toArray(children);
  const ref = useRef<HTMLDivElement>(null);
  const [aktif, setAktif] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const f = () => setAktif(Math.round(el.scrollLeft / Math.max(1, el.clientWidth)));
    el.addEventListener('scroll', f, { passive: true });
    return () => el.removeEventListener('scroll', f);
  }, []);
  if (slides.length < 2) return <>{slides}</>;
  const ke = (i: number) => ref.current?.scrollTo({ left: i * ref.current.clientWidth, behavior: 'smooth' });
  return (
    <div className="sorot-geser">
      <div className="sorot-rel" ref={ref}>
        {slides.map((c, i) => (
          <div className="sorot-slide" key={i} aria-hidden={i !== aktif ? undefined : undefined}>
            {c}
          </div>
        ))}
      </div>
      {aktif > 0 ? (
        <button type="button" className="sorot-panah sorot-kiri" aria-label="Sorotan sebelumnya" onClick={() => ke(aktif - 1)}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M15 6l-6 6 6 6" /></svg>
        </button>
      ) : null}
      {aktif < slides.length - 1 ? (
        <button type="button" className="sorot-panah sorot-kanan" aria-label="Sorotan berikutnya" onClick={() => ke(aktif + 1)}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M9 6l6 6-6 6" /></svg>
        </button>
      ) : null}
      <div className="sorot-titik" role="tablist" aria-label="Pilih sorotan">
        {slides.map((_, i) => (
          <button key={i} type="button" role="tab" aria-selected={i === aktif} aria-label={`Sorotan ${i + 1}`} className={i === aktif ? 'on' : ''} onClick={() => ke(i)} />
        ))}
      </div>
    </div>
  );
}
