'use client';
import { useEffect, useRef, useState } from 'react';

const rapikan = (t: string) => t.toLowerCase().replace(/[^a-z0-9؀-ۿ]/g, '');

/**
 * Deretan kartu Peta Surat yang bisa digeser, dengan titik geser di bawahnya (pengganti tombol panah, pilihan pemilik).
 * Dengan `juzList`: kolom cari (nama/nomor surat) + tombol penyaring juz di atas deretan.
 * Tiap kartu dibungkus elemen ber-atribut data-cari (nama, nomor, nama Arab) dan data-juz (lihat Beranda).
 */
export default function PetaGeser({ children, semua, juzList }: { children: React.ReactNode; semua?: React.ReactNode; juzList?: number[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const [cari, setCari] = useState('');
  const [juz, setJuz] = useState<number | null>(null);
  const [jumlah, setJumlah] = useState<number | null>(null);
  // titik geser ala apple.com: maks. 5 titik, yang aktif memanjang, ujung mengecil bila masih ada kartu lain
  const [aktif, setAktif] = useState(0);
  const [total, setTotal] = useState(0);
  // .peta-item memakai display: contents, jadi ukur kartu di dalamnya
  const kartu = () =>
    Array.from(ref.current?.querySelectorAll<HTMLElement>('.peta-rel > *:not([hidden])') || []).map((k) =>
      getComputedStyle(k).display === 'contents' && k.firstElementChild ? (k.firstElementChild as HTMLElement) : k,
    );
  const hitung = () => {
    const el = ref.current;
    if (!el) return;
    const ks = kartu();
    setTotal(ks.length);
    if (!ks.length) return;
    const kiri = el.getBoundingClientRect().left;
    let terbaik = 0;
    let jarak = Infinity;
    ks.forEach((k, i) => {
      const d = Math.abs(k.getBoundingClientRect().left - kiri - parseFloat(getComputedStyle(el).scrollPaddingLeft || '0'));
      if (d < jarak) {
        jarak = d;
        terbaik = i;
      }
    });
    if (el.scrollLeft + el.clientWidth >= el.scrollWidth - 4) terbaik = ks.length - 1;
    setAktif(terbaik);
  };
  const keKartu = (i: number) => {
    const el = ref.current;
    const k = kartu()[i];
    if (el && k) el.scrollTo({ left: el.scrollLeft + k.getBoundingClientRect().left - el.getBoundingClientRect().left - parseFloat(getComputedStyle(el).scrollPaddingLeft || '0'), behavior: 'smooth' });
  };
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let t = 0;
    const onScroll = () => {
      cancelAnimationFrame(t);
      t = requestAnimationFrame(hitung);
    };
    el.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    hitung();
    return () => {
      el.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);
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
    requestAnimationFrame(hitung);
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
      {total > 1 ? (
        <div className="peta-titik" role="group" aria-label={`Kartu ${aktif + 1} dari ${total}`}>
          {(() => {
            const n = Math.min(5, total);
            const awal = Math.max(0, Math.min(aktif - 2, total - n));
            return Array.from({ length: n }, (_, j) => {
              const i = awal + j;
              const kecil = (j === 0 && awal > 0) || (j === n - 1 && awal + n < total);
              const kecil2 = (j === 1 && awal > 1) || (j === n - 2 && awal + n < total - 1);
              return (
                <button
                  key={i}
                  type="button"
                  className={i === aktif ? 'on' : kecil ? 'xs' : kecil2 && n === 5 ? 's' : ''}
                  aria-label={`Ke kartu ${i + 1}`}
                  aria-current={i === aktif ? 'true' : undefined}
                  onClick={() => keKartu(i)}
                />
              );
            });
          })()}
        </div>
      ) : null}
      <div className="peta-bawah">
        {semua}
      </div>
    </>
  );
}
