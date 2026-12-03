import Link from 'next/link';
import type { KartuPeta } from '@/lib/petaBeranda';

/** Satu kartu Peta Surat: gambar peta, nama surat, inti surat. Dipakai di beranda dan halaman /peta. */
export default function KartuPetaItem({ k, nama, arab }: { k: KartuPeta; nama: string; arab?: string }) {
  return (
    <Link href={`/surat/${k.slug}/baca#peta-surat`} className="peta-kartu">
      <span className="peta-gambar">
        <img src={k.src} alt={k.alt} loading="lazy" decoding="async" />
      </span>
      <span className="peta-teks">
        <span className="peta-nama">
          <span>{nama.replace(/-/g, '‑')}</span>
          {arab ? (
            <span className="peta-arab" lang="ar" aria-hidden="true">
              {arab}
            </span>
          ) : null}
        </span>
        <span className="peta-inti">{k.inti}</span>
        {k.sebelum || k.sesudah ? (
          <span className="peta-hub">
            {k.sebelum ? (
              <span className="peta-hub-baris">
                <span className="peta-hub-label">← {k.sebelum.nama.replace(/-/g, '\u2011')}</span>
                <span className="peta-hub-kal">{k.sebelum.kalimat}</span>
              </span>
            ) : null}
            {k.sesudah ? (
              <span className="peta-hub-baris">
                <span className="peta-hub-label">{k.sesudah.nama.replace(/-/g, '\u2011')} →</span>
                <span className="peta-hub-kal">{k.sesudah.kalimat}</span>
              </span>
            ) : null}
          </span>
        ) : null}
        <span className="peta-lihat">Lihat peta ›</span>
      </span>
    </Link>
  );
}
