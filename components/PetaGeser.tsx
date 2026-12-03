'use client';
import { useRef } from 'react';

/** Deretan kartu Peta Surat yang bisa digeser, dengan tombol panah (layar lebar). */
export default function PetaGeser({ children, semua }: { children: React.ReactNode; semua?: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const geser = (arah: number) => {
    const el = ref.current;
    if (el) el.scrollBy({ left: arah * Math.max(320, el.clientWidth * 0.8), behavior: 'smooth' });
  };
  return (
    <>
      <div className="peta-rel" ref={ref}>
        {children}
      </div>
      <div className="peta-bawah">
        {semua}
        <div className="peta-panah">
        <button type="button" aria-label="Geser ke kiri" onClick={() => geser(-1)}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6" /></svg>
        </button>
        <button type="button" aria-label="Geser ke kanan" onClick={() => geser(1)}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>
        </button>
        </div>
      </div>
    </>
  );
}
