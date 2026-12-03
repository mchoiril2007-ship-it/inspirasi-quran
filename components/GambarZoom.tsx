'use client';
// Gambar yang bisa diketuk untuk dibesarkan (layar penuh, bisa digeser & dicubit). Dipakai di kartu Peta Hubungan,
// yang ada di dalam tautan: ketukan pada gambar tidak membuka tautan.
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

export default function GambarZoom({ src, alt, className }: { src: string; alt: string; className?: string }) {
  const [buka, setBuka] = useState(false);
  const [besar, setBesar] = useState(true);
  const [tegak, setTegak] = useState(false);

  useEffect(() => {
    if (!buka) return;
    // tombol Kembali di HP menutup gambar, bukan meninggalkan halaman
    history.pushState({ qiZoom: 1 }, '');
    const onPop = () => setBuka(false);
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && history.back();
    window.addEventListener('popstate', onPop);
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('popstate', onPop);
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [buka]);

  const tahan = (e: React.SyntheticEvent) => {
    e.preventDefault();
    e.stopPropagation();
  };

  return (
    <>
      <span
        role="button"
        tabIndex={0}
        className={`${className || ''} gz-pemicu`}
        aria-label={`Perbesar gambar: ${alt}`}
        onClick={(e) => {
          tahan(e);
          setBesar(true);
          setBuka(true);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            tahan(e);
            setBuka(true);
          }
        }}
      >
        <img src={src} alt={alt} loading="lazy" decoding="async" />
        <span className="gz-tanda" aria-hidden="true">
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><circle cx="11" cy="11" r="7" /><path d="M21 21l-4.3-4.3M11 8v6M8 11h6" /></svg>
        </span>
      </span>
      {buka
        ? createPortal(
            <div className="gz-layar" role="dialog" aria-modal="true" aria-label={alt}>
              <div className="gz-gulir">
                <img src={src} alt={alt} className={(besar ? 'gz-besar' : 'gz-pas') + (tegak ? ' gz-tegak' : '')} onLoad={(e) => setTegak(e.currentTarget.naturalHeight > e.currentTarget.naturalWidth)} onClick={() => setBesar((b) => !b)} />
              </div>
              <p className="gz-petunjuk">{besar ? 'Geser untuk melihat semua · ketuk gambar untuk melihat utuh' : 'Ketuk gambar untuk memperbesar'}</p>
              <button type="button" className="gz-tutup" onClick={() => history.back()} aria-label="Tutup">
                ✕
              </button>
            </div>,
            document.body,
          )
        : null}
    </>
  );
}
