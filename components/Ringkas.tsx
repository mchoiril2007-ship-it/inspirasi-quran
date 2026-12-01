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

      {/* 2. PETA SURATNYA */}
      {p ? (
        <>
          <h2 className="rk-h2">Peta suratnya</h2>
          {/* Surat pertama/terakhir tidak punya sebelum/sesudah: peta diatur ulang jadi dua kolom setara */}
          <div className={`pm ${p.sebelum && p.sesudah ? 'pm-3' : 'pm-2'}`}>
            <Samping s={p.sebelum} label="Sebelumnya" pos="pm-awal" />
            <div className={`pm-kol pm-ini ${!p.sebelum ? 'pm-awal' : !p.sesudah ? 'pm-akhir' : ''}`}>
              <span className="pm-titik">
                <span className="pm-dot pm-dot-ini" aria-hidden="true" />
              </span>
              <span className="pm-label pm-label-ini">Surat ini</span>
              <span className="pm-nama-ini">{p.nama}</span>
              <span className="pm-ke">Surat ke-{p.nomor}</span>
              {p.ini ? <span className="pm-kal pm-kal-ini">{p.ini}</span> : null}
            </div>
            <Samping s={p.sesudah} label="Sesudahnya" pos="pm-akhir" />
          </div>
          {p.kelompok.length ? (
            <>
              <div className="pm-pisah" role="separator" />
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

      {/* 3. KALIMAT KUNCI TIAP AYAT */}
      {r.emasAyat.length ? (
        <>
          <h2 className="rk-h2">Kalimat Kunci tiap Ayat</h2>
          <ul className="rk-emas-list">
            {r.emasAyat.map((e, i) => (
              <li key={i} className="rk-emas-ayat">
                <span className="rk-emas-label">{e.ayat ? `Ayat ${e.ayat}` : 'Kalimat kunci'}</span>
                <p>{e.teks}</p>
              </li>
            ))}
          </ul>
        </>
      ) : null}

      {/* 4. PENUTUP */}
      {r.kalimatEmas ? <p className="rk-emas">{r.kalimatEmas}</p> : null}

      <p className="rk-cta">
        <Link href={`/surat/${slug}/baca`} className="rk-tombol">
          Baca naskah lengkap ›
        </Link>
      </p>
    </div>
  );
}
