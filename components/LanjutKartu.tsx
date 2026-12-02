'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { bacaLanjut, hapusLanjut, type Lanjut } from '@/lib/lanjut';

/** Kartu tipis di bawah baris Story: muncul hanya bagi pengunjung yang pernah membaca dan belum selesai. */
export default function LanjutKartu({ slugAda }: { slugAda: string[] }) {
  const [v, setV] = useState<Lanjut | null>(null);
  useEffect(() => {
    const x = bacaLanjut();
    if (x && slugAda.includes(x.slug) && Date.now() - x.t < 60 * 86400000) setV(x);
  }, [slugAda]);
  if (!v) return null;
  return (
    <div className="lanjut">
      <Link href={`/surat/${v.slug}/baca?lanjut=${v.b}`} className="lanjut-link">
        <span className="lanjut-teks">
          <span className="lanjut-label">Lanjutkan membaca</span>
          <span className="lanjut-judul">
            {v.nama.replace(/-/g, '‑')}
            {v.bagian ? <span className="lanjut-bagian"> · {v.bagian}</span> : null}
          </span>
        </span>
        <span className="lanjut-panah" aria-hidden="true">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14" /><path d="M13 6l6 6-6 6" /></svg>
        </span>
      </Link>
      <button
        type="button"
        className="lanjut-tutup"
        aria-label="Tutup"
        onClick={() => {
          hapusLanjut();
          setV(null);
        }}
      >
        ×
      </button>
    </div>
  );
}
