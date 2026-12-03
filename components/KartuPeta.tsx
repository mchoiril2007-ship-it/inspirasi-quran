import Link from 'next/link';
import type { KartuPeta, Sisi } from '@/lib/petaBeranda';

const tanpaPotong = (s: string) => s.replace(/-/g, '‑');

/** Kotak surat sebelum/sesudah, bergaya sama dengan kotak di gambar peta. */
function KotakSisi({ label, s }: { label: string; s: Sisi }) {
  return (
    <span className="hub-kotak">
      <span className="hub-label">
        {label} • {tanpaPotong(s.nama).toUpperCase()}
      </span>
      <span className="hub-kal">{s.kalimat}</span>
    </span>
  );
}

/**
 * Satu kartu Peta Surat: gambar peta, nama surat, inti surat, lalu diagram hubungan dengan surat sebelum & sesudah.
 * Ketuk gambar/nama → langsung ke gambar "Bagian-Bagian Surat"; ketuk diagram hubungan → langsung ke "Hubungan dengan Surat Sebelum dan Sesudah".
 * Dipakai di beranda dan halaman /peta.
 */
export default function KartuPetaItem({ k, nama, arab }: { k: KartuPeta; nama: string; arab?: string }) {
  const baca = `/surat/${k.slug}/baca`;
  return (
    <div className="peta-kartu">
      <Link href={`${baca}#bagian-bagian-surat`} className="peta-atas">
        <span className="peta-gambar">
          <img src={k.src} alt={k.alt} loading="lazy" decoding="async" />
        </span>
        <span className="peta-teks">
          <span className="peta-nama">
            <span>{tanpaPotong(nama)}</span>
            {arab ? (
              <span className="peta-arab" lang="ar" aria-hidden="true">
                {arab}
              </span>
            ) : null}
          </span>
          <span className="peta-inti">{k.inti}</span>
          <span className="peta-lihat">Lihat peta ›</span>
        </span>
      </Link>
    </div>
  );
}

/** Kartu "Peta Hubungan": diagram surat sebelum → surat ini → surat sesudah, lalu nama dan kalimat kecil. Blok terpisah di beranda. */
export function KartuHubungan({ k, nama }: { k: KartuPeta; nama: string }) {
  if (!k.sebelum && !k.sesudah) return null;
  const baca = `/surat/${k.slug}/baca`;
  const sb = k.sebelum ? tanpaPotong(k.sebelum.nama) : '';
  const ss = k.sesudah ? tanpaPotong(k.sesudah.nama) : '';
  const kalimat = sb && ss ? `Tersambung dengan ${sb} sebelumnya dan ${ss} sesudahnya.` : sb ? `Tersambung dengan ${sb} sebelumnya.` : `Tersambung dengan ${ss} sesudahnya.`;
  return (
    <div className="peta-kartu">
      <Link href={`${baca}#hubungan-dengan-surat-sebelum-dan-sesudah`} className="peta-hub" aria-label={`Hubungan ${nama} dengan surat sebelum dan sesudahnya`}>
        {/* komposisi sama dengan blok peta: diagram besar di atas, judul + kalimat kecil di bawah */}
        <span className="hub-gambar">
          {k.sebelum ? (
            <>
              <KotakSisi label="SEBELUMNYA" s={k.sebelum} />
              <span className="hub-panah" aria-hidden="true">↓</span>
            </>
          ) : null}
          <span className="hub-kotak hub-ini">{tanpaPotong(nama)}</span>
          {k.sesudah ? (
            <>
              <span className="hub-panah" aria-hidden="true">↓</span>
              <KotakSisi label="SESUDAHNYA" s={k.sesudah} />
            </>
          ) : null}
        </span>
        <span className="peta-teks">
          <span className="peta-nama">
            <span>{tanpaPotong(nama)}</span>
          </span>
          <span className="peta-inti">{kalimat}</span>
          <span className="peta-lihat">Lihat hubungannya ›</span>
        </span>
      </Link>
    </div>
  );
}
