'use client';
import Link from 'next/link';

/** Tombol kapsul di blok halaman depan. aksi "gulir": gulir halus ke daftar surat (opsional dengan penyaring juz). */
export function TombolGulir({ juz = null, className, children }: { juz?: number | null; className: string; children: React.ReactNode }) {
  return (
    <button
      type="button"
      className={className}
      onClick={() => {
        window.dispatchEvent(new CustomEvent('qi-juz', { detail: juz }));
        const el = document.getElementById('daftar-surat');
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }}
    >
      {children}
    </button>
  );
}

export function TombolLink({ href, className, children }: { href: string; className: string; children: React.ReactNode }) {
  return (
    <Link href={href} className={className}>
      {children}
    </Link>
  );
}
