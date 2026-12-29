'use client';
import { useEffect, useRef, useState } from 'react';
import TitikGeser from './TitikGeser';

const rapikan = (t: string) => t.toLowerCase().replace(/[^a-z0-9؀-ۿ]/g, '');

/**
 * Deretan kartu Peta Surat yang bisa digeser, dengan titik geser di bawahnya (pengganti tombol panah, pilihan pemilik).
 * Dengan `juzList`: kolom cari (nama/nomor surat) + tombol penyaring juz di atas deretan.
 * Tiap kartu dibungkus elemen ber-atribut data-cari (nama, nomor, nama Arab) dan data-juz (lihat Beranda).
 */
export default function PetaGeser({ children, semua, juzList, geser }: { children: React.ReactNode; semua?: React.ReactNode; juzList?: number[]; geser?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const [cari, setCari] = useState('');
  const [juz, setJuz] = useState<number | null>(null);
  const [jumlah, setJumlah] = useState<number | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || !juzList) return;
    const q = rapikan(cari);
    let n = 0;
    el.querySelectorAll<HTMLElement>('[data-cari]').forEach((it) => {
      const cocokJuz = juz === null || (it.dataset.juz || '').split(' ').includes(String(juz));
      const cocokCari = !q || (it.dataset.cari || '').includes(q) || it.dataset.nomor === q;
      const tampil = cocokJuz && cocokCari;
      it.hidden = !tampil;
      if (tampil) n++;
    });
    setJumlah(n);
    el.scrollTo({ left: 0 });
  }, [cari, juz, juzList]);
  // Peta Surat (pilihan pemilik Des 2026): kartu lebih pendek + di HP bergeser ala kartu "aplikasi terbaru",
  // sama dengan "Surat tersedia": kartu tengah utuh, tetangga mengecil/meredup di belakang.
  useEffect(() => {
    const el = ref.current;
    if (!el || !geser) return;
    const hp = window.matchMedia('(max-width: 759px)');
    const tenang = window.matchMedia('(prefers-reduced-motion: reduce)');
    let t = 0;
    const atur = () => {
      const aktif = hp.matches && !tenang.matches;
      el.classList.toggle('peta-geser', aktif);
      const ks = Array.from(el.querySelectorAll<HTMLElement>('.peta-kartu'));
      if (!aktif) {
        ks.forEach((k) => { k.style.transform = ''; k.style.opacity = ''; k.style.zIndex = ''; });
        return;
      }
      const tengah = el.scrollLeft + el.clientWidth / 2;
      ks.forEach((k) => {
        if (!k.offsetWidth) return;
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
    atur();
    return () => {
      cancelAnimationFrame(t);
      el.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [geser, cari, juz]);
  return (
    <>
      {juzList ? (
        <div className="peta-saring">
          <div className="peta-saring-baris">
          <label className="peta-cari">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg>
            <input type="search" value={cari} onChange={(e) => setCari(e.target.value)} placeholder="Cari surat" aria-label="Cari surat" />
          </label>
          <label className="peta-juz">
            <span className="sr-only">Pilih juz</span>
            <select value={juz ?? ''} onChange={(e) => setJuz(e.target.value ? Number(e.target.value) : null)} aria-label="Pilih juz">
              <option value="">Semua juz</option>
              {juzList.map((j) => (
                <option key={j} value={j}>
                  Juz {j}
                </option>
              ))}
            </select>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
          </label>
          </div>
          {jumlah === 0 ? <p className="peta-kosong">Belum ada peta untuk surat itu.</p> : null}
        </div>
      ) : null}
      {/* titik geser di ATAS kartu (kartu peta panjang, titik di bawah tak terlihat; pilihan pemilik) */}
      <TitikGeser rel={ref} ulang={`${cari}|${juz}`} atas />
      <div className={`peta-rel${geser ? ' peta-pendek' : ''}`} ref={ref}>
        {children}
      </div>
      <div className="peta-bawah">
        {semua}
      </div>
    </>
  );
}
