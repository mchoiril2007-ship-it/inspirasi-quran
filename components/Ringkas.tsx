import Link from 'next/link';
import type { Ringkas as TRingkas } from '@/lib/ringkas';

type Peta = NonNullable<TRingkas['petaSurat']>;

// Kolom samping peta mendatar: surat sebelumnya / sesudahnya (titik kosong, abu, bisa diketuk bila suratnya tersedia)
function Samping({ s, label, pos }: { s: Peta['sebelum']; label: string; pos: string }) {
  if (!s) return null;
  const isi = (
    <>
      <span className="pm-nama">{s.nama}</span>
      {s.kalimat ? <span className="pm-kal">{s.kalimat}</span> : null}
    </>
  );
  return (
    <div className={`pm-kol pm-samping ${pos}`}>
      <span className="pm-titik">
        <span className="pm-dot pm-dot-kosong" aria-hidden="true" />
      </span>
      <span className="pm-label">{label}</span>
      {s.slug ? (
        <Link href={`/surat/${s.slug}`} className="pm-isi pm-link">
          {isi}
        </Link>
      ) : (
        <div className="pm-isi">{isi}</div>
      )}
    </div>
  );
}

export default function Ringkas({ r, slug, nama }: { r: TRingkas; slug: string; nama: string }) {
  const p = r.petaSurat;
  return (
    <div className="read rk">
      {/* 1. ESENSI SURAT */}
      <section className="rk-esensi" aria-labelledby="rk-esensi-l">
        <span className="rk-esensi-label" id="rk-esensi-l">
          Esensi surat
        </span>
        {r.inti.map((t, i) => (
          <p key={i}>{t}</p>
        ))}
      </section>

      {/* 2. ISI SURAT */}
      {p ? (
        <>
          {p.kelompok.length ? (
            <>
              <span className="pm-isi-label">Isi surat</span>
              <ol className="pk">
                {p.kelompok.map((k, i) => (
                  <li key={i} className="pk-g">
                    <span className="pk-dot" aria-hidden="true" />
                    <span className="pk-ayat">Ayat {k.ayat}</span>
                    <span className="pk-teks">{k.kalimat}</span>
                  </li>
                ))}
              </ol>
            </>
          ) : null}
        </>
      ) : null}

      <p className="rk-cta">
        <Link href={`/surat/${slug}/baca`} className="rk-tombol">
          Baca naskah lengkap ›
        </Link>
      </p>
    </div>
  );
}
