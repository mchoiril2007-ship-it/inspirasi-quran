import Link from 'next/link';
import type { KartuPeta } from '@/lib/petaBeranda';

const tanpaPotong = (s: string) => s.replace(/-/g, '‑');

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
        {k.gambarHub ? (
          /* diagram hubungan ASLI dari naskah: isinya persis sama dengan naskah */
          <span className="peta-gambar hub-img">
            <img src={k.gambarHub} alt={`Hubungan ${nama} dengan surat sebelum dan sesudahnya`} loading="lazy" decoding="async" />
          </span>
        ) : (
        <span className="hub-gambar">
          {/* label di atas kotak; kalimat penghubung di samping panah (seperti diagram di naskah) */}
          {k.sebelum ? (
            <>
              <span className="hub-atas">SEBELUMNYA</span>
              <span className="hub-kotak hub-sisi">{tanpaPotong(k.sebelum.nama)}</span>
              <span className="hub-sambung">
                <span className="hub-panah" aria-hidden="true">↓</span>
                <span className="hub-ket">{k.sebelum.kalimat}</span>
              </span>
            </>
          ) : null}
          <span className="hub-atas">SURAT INI</span>
          <span className="hub-kotak hub-ini">
            <span className="hub-ini-nama">{tanpaPotong(nama)}</span>
            {k.ini ? <span className="hub-kal">{k.ini}</span> : null}
          </span>
          {k.sesudah ? (
            <>
              <span className="hub-sambung">
                <span className="hub-panah" aria-hidden="true">↓</span>
                <span className="hub-ket">{k.sesudah.kalimat}</span>
              </span>
              <span className="hub-atas">SESUDAHNYA</span>
              <span className="hub-kotak hub-sisi">{tanpaPotong(k.sesudah.nama)}</span>
            </>
          ) : null}
        </span>
        )}
        <span className="peta-teks">
          <span className="peta-nama">
            <span>{tanpaPotong(nama)}</span>
          </span>
          {k.ketHub.length ? (
            <span className="peta-inti hub-ket-naskah">
              {k.ketHub.map((t, n) => (
                <span key={n} className="hub-par">{t}</span>
              ))}
            </span>
          ) : (
            <span className="peta-inti">{kalimat}</span>
          )}
          <span className="peta-lihat">Lihat hubungannya ›</span>
        </span>
      </Link>
    </div>
  );
}
