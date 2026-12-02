'use client';
import { useEffect } from 'react';
import { hapusLanjut, simpanLanjut } from '@/lib/lanjut';

/** Di tab Baca: catat bagian yang sedang dibaca; ?lanjut=N menggulir ke blok N saat dibuka dari halaman depan. */
export default function LanjutCatat({ slug, nama }: { slug: string; nama: string }) {
  useEffect(() => {
    if (slug.startsWith('pratinjau--')) return;
    const lanjut = new URLSearchParams(location.search).get('lanjut');
    if (lanjut) {
      const el = document.querySelector(`.article [data-b="${CSS.escape(lanjut)}"]`) as HTMLElement | null;
      if (el) setTimeout(() => el.scrollIntoView({ block: 'start' }), 80);
    }
    let tunda = 0;
    const catat = () => {
      const semua = Array.from(document.querySelectorAll('.article [data-b]')) as HTMLElement[];
      if (!semua.length) return;
      const batas = 120;
      let kini = semua[0];
      for (const el of semua) {
        if (el.getBoundingClientRect().top <= batas) kini = el;
        else break;
      }
      const b = Number(kini.dataset.b);
      const akhir = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 200;
      if (akhir) return hapusLanjut(); // sudah selesai dibaca: tidak perlu "lanjutkan"
      if (window.scrollY < 300) return; // baru mulai, belum perlu dicatat
      let bagian = '';
      for (let i = semua.indexOf(kini); i >= 0; i--) {
        const tag = semua[i].tagName;
        if (tag === 'H2' || tag === 'H3') {
          bagian = (semua[i].textContent || '').split(':')[0].replace(/^\d+\s*/, '').trim();
          break;
        }
      }
      simpanLanjut({ slug, nama, b, bagian, t: Date.now() });
    };
    const onScroll = () => {
      clearTimeout(tunda);
      tunda = window.setTimeout(catat, 400);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      clearTimeout(tunda);
      window.removeEventListener('scroll', onScroll);
    };
  }, [slug, nama]);
  return null;
}
