'use client';
import { useEffect, useRef, useState } from 'react';

const rapikan = (t: string) => t.toLowerCase().replace(/[^a-z0-9؀-ۿ]/g, '');

/**
 * Deretan kartu Peta Surat yang bisa digeser, dengan tombol panah (layar lebar).
 * Dengan `juzList`: kolom cari (nama/nomor surat) + tombol penyaring juz di atas deretan.
 * Tiap kartu dibungkus elemen ber-atribut data-cari (nama, nomor, nama Arab) dan data-juz (lihat Beranda).
 */
export default function PetaGeser({ children, semua, juzList }: { children: React.ReactNode; semua?: React.ReactNode; juzList?: number[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const [cari, setCari] = useState('');
  const [juz, setJuz] = useState<number | null>(null);
  const [jumlah, setJumlah] = useState<number | null>(null);
  const geser = (arah: number) => {
    const el = ref.current;
    if (el) el.scrollBy({ left: arah * Math.max(320, el.clientWidth * 0.8), behavior: 'smooth' });
  };
  useEffect(() => {
    const el = ref.current;
    if (!el || !juzList) return;
    const q = rapikan(cari);
    let n = 0;
    el.querySelectorAll<HTMLElement>('[data-cari]').forEach((it) => {
      const cocokJuz = juz === null || it.dataset.juz === String(juz);
      const cocokCari = !q || (it.dataset.cari || '').includes(q) || it.dataset.nomor === q;
      const tampil = cocokJuz && cocokCari;
      it.hidden = !tampil;
      if (tampil) n++;
    });
    setJumlah(n);
    el.scrollTo({ left: 0 });
  }, [cari, juz, juzList]);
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
