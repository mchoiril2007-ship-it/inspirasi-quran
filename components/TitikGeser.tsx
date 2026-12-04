'use client';
// Titik geser ala apple.com di bawah deretan kartu: maks. 5 titik, yang aktif memanjang,
// titik di ujung mengecil bila masih ada kartu lain, bisa diketuk. Menggantikan tombol panah kiri/kanan (pilihan pemilik).
import { useEffect, useState, type RefObject } from 'react';

export default function TitikGeser({ rel, ulang, atas }: { rel: RefObject<HTMLDivElement | null>; ulang?: unknown; atas?: boolean }) {
  const [aktif, setAktif] = useState(0);
  const [total, setTotal] = useState(0);

  // kartu yang tampil; pembungkus ber-display: contents diukur lewat kartu di dalamnya
  const kartu = () =>
    Array.from(rel.current?.querySelectorAll<HTMLElement>(':scope > *:not([hidden])') || []).map((k) =>
      getComputedStyle(k).display === 'contents' && k.firstElementChild ? (k.firstElementChild as HTMLElement) : k,
    );
  const pad = (el: HTMLElement) => parseFloat(getComputedStyle(el).scrollPaddingLeft) || 0;
  const hitung = () => {
    const el = rel.current;
    if (!el) return;
    const ks = kartu();
    setTotal(ks.length);
    if (!ks.length) return;
    const kiri = el.getBoundingClientRect().left + pad(el);
    let terbaik = 0;
    let jarak = Infinity;
    ks.forEach((k, i) => {
      const d = Math.abs(k.getBoundingClientRect().left - kiri);
      if (d < jarak) {
        jarak = d;
        terbaik = i;
      }
    });
    if (el.scrollLeft + el.clientWidth >= el.scrollWidth - 4) terbaik = ks.length - 1;
    setAktif(terbaik);
  };
  const keKartu = (i: number) => {
    const el = rel.current;
    const k = kartu()[i];
    if (el && k) el.scrollTo({ left: el.scrollLeft + k.getBoundingClientRect().left - el.getBoundingClientRect().left - pad(el), behavior: 'smooth' });
  };

  useEffect(() => {
    const el = rel.current;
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    requestAnimationFrame(hitung);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ulang]);

  if (total < 2) return null;
  const n = Math.min(5, total);
  const awal = Math.max(0, Math.min(aktif - 2, total - n));
  return (
    <div className={atas ? 'peta-titik peta-titik-atas' : 'peta-titik'} role="group" aria-label={`Kartu ${aktif + 1} dari ${total}`}>
      {Array.from({ length: n }, (_, j) => {
        const i = awal + j;
        const kecil = (j === 0 && awal > 0) || (j === n - 1 && awal + n < total);
        const kecil2 = n === 5 && ((j === 1 && awal > 1) || (j === n - 2 && awal + n < total - 1));
        return (
          <button
            key={i}
            type="button"
            className={i === aktif ? 'on' : kecil ? 'xs' : kecil2 ? 's' : ''}
            aria-label={`Ke kartu ${i + 1}`}
            aria-current={i === aktif ? 'true' : undefined}
            onClick={() => keKartu(i)}
          />
        );
      })}
    </div>
  );
}
