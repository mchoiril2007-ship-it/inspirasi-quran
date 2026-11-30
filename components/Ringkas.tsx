import Link from 'next/link';
import { titikBenang, type PetaBagian, type Ringkas as TRingkas, type WarnaBenang } from '@/lib/ringkas';

const WARNA_BENANG: Record<WarnaBenang, string> = { ungu: '#7B5CC4', jingga: '#C9862A', merah: '#C0566B', hijau: '#2F8F6B' };
// Warna baris tangga: makin gelap ke bawah. Tiga yang terang selalu bertulisan navy, dua yang gelap bertulisan putih.
const TANGGA = ['#E6ECF8', '#CED9F1', '#A7BCE7', '#3F67BE', '#1C3F8F'];
const TEKS_GELAP = [true, true, true, false, false]; // true = tulisan navy

const Titik = ({ warna }: { warna: WarnaBenang }) => <span className="rk-dot" style={{ background: WARNA_BENANG[warna] }} aria-label={`Benang ${warna}`} role="img" />;
const Titiks = ({ list }: { list?: WarnaBenang[] }) => (list?.length ? <span className="rk-dots">{list.map((w) => <Titik key={w} warna={w} />)}</span> : null);

function warnaTangga(i: number, n: number) {
  const idx = n <= 1 ? 0 : Math.round((i * (TANGGA.length - 1)) / (n - 1));
  return { bg: TANGGA[idx], navy: TEKS_GELAP[idx] };
}

function Bagian({ b, i, titik, last }: { b: PetaBagian; i: number; titik: ReturnType<typeof titikBenang>; last: boolean }) {
  const baris = (r: PetaBagian['isi'][number], ri: number) => (
    <>
      <span className="rk-ayat">{r.ayat}</span>
      <span className="rk-teks">{r.teks}</span>
      <Titiks list={titik.baris[`${i}:${ri}`]} />
    </>
  );
  let isi;
  if (b.gaya === 'tangga') {
    isi = (
      <ol className="rk-tangga">
        {b.isi.map((r, ri) => {
          const w = warnaTangga(ri, b.isi.length);
          return (
            <li key={ri} className={w.navy ? 'rk-navy' : 'rk-putih'} style={{ background: w.bg }}>
              {baris(r, ri)}
            </li>
          );
        })}
      </ol>
    );
  } else if (b.gaya === 'pasangan-akhir' && b.isi.length > 1) {
    const depan = b.isi.slice(0, -1);
    const akhir = b.isi[b.isi.length - 1];
    isi = (
      <div>
        <ul className="rk-pasang">
          {depan.map((r, ri) => (
            <li key={ri} className="rk-sel">
              {baris(r, ri)}
            </li>
          ))}
        </ul>
        <div className="rk-akhir">{baris(akhir, b.isi.length - 1)}</div>
      </div>
    );
  } else {
    isi = (
      <ul className={b.gaya === 'puncak' ? 'rk-puncak-isi' : 'rk-daftar'}>
        {b.isi.map((r, ri) => (
          <li key={ri}>{baris(r, ri)}</li>
        ))}
      </ul>
    );
  }
  return (
    <>
      <section className={`rk-bagian rk-${b.gaya}`}>
        <header className="rk-bagian-head">
          <span className="rk-label">
            {b.judul}
            <Titiks list={titik.bagian[i]} />
          </span>
          <span className="rk-rentang">Ayat {b.ayat}</span>
        </header>
        {isi}
      </section>
      {!last ? (
        <div className="rk-panah" aria-hidden="true">
          ↓
        </div>
      ) : null}
    </>
  );
}

export default function Ringkas({ r, slug, nama }: { r: TRingkas; slug: string; nama: string }) {
  const data = r.peta?.tipe === 'data' ? r.peta.data : null;
  const titik = data ? titikBenang(data) : null;
  return (
    <div className="read rk">
      <h2 className="rk-h2">Inti pesannya</h2>
      <div className="rk-kartu rk-inti">
        {r.inti.map((p, i) => (
          <p key={i}>{p}</p>
        ))}
        {r.ayatKunci ? (
          <figure className="rk-kunci">
            <p className="rk-kunci-ar" lang="ar" dir="rtl">
              {r.ayatKunci.arab}
            </p>
            <p className="rk-kunci-ref">
              (QS. {nama}: {r.ayatKunci.ayat})
            </p>
            {r.ayatKunci.terjemahan ? <p className="rk-kunci-tr">{r.ayatKunci.terjemahan}</p> : null}
          </figure>
        ) : null}
      </div>

      {r.peta ? (
        <>
          <h2 className="rk-h2">Peta suratnya</h2>
          {data && titik ? (
            <>
              <p className="rk-kecil">Baca dari atas ke bawah. Titik berwarna menandai ayat yang saling menjawab.</p>
              <div className="rk-peta">
                {data.bagian.map((b, i) => (
                  <Bagian key={i} b={b} i={i} titik={titik} last={i === data.bagian.length - 1} />
                ))}
              </div>
              {data.benang.length ? (
                <ul className="rk-benang">
                  {data.benang.map((x, i) => (
                    <li key={i} className="rk-kartu">
                      <Titik warna={x.warna} />
                      <div>
                        <strong>{x.teks}</strong>
                        <small>
                          Ayat {x.dari} dan ayat {x.ke}
                        </small>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : null}
            </>
          ) : r.peta.tipe === 'gambar' ? (
            <figure className="rk-gambar">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={r.peta.gambar.src} alt={r.peta.gambar.alt} width={r.peta.gambar.width || undefined} height={r.peta.gambar.height || undefined} loading="lazy" decoding="async" />
              {r.peta.keterangan ? <figcaption>{r.peta.keterangan}</figcaption> : null}
            </figure>
          ) : null}
        </>
      ) : null}

      {r.hubungan ? (
        <>
          <h2 className="rk-h2">Sebelum dan sesudahnya</h2>
          {r.hubungan.tipe === 'satu' ? (
            <div className="rk-kartu">
              <p className="rk-hub-teks">{r.hubungan.teks}</p>
            </div>
          ) : (
            <div className="rk-hub">
              {[
                { k: r.hubungan.sebelum, label: '‹ SEBELUMNYA', cls: 'sebelum' },
                { k: r.hubungan.sesudah, label: 'SESUDAHNYA ›', cls: 'sesudah' },
              ].map(({ k, label, cls }) =>
                k ? (
                  k.slug ? (
                    <Link key={cls} href={`/surat/${k.slug}`} className={`rk-kartu rk-hub-kartu ${cls}`}>
                      <span className="rk-label">{label}</span>
                      <b>{k.nama}</b>
                      <span className="rk-hub-teks">{k.teks}</span>
                    </Link>
                  ) : (
                    <div key={cls} className={`rk-kartu rk-hub-kartu ${cls}`}>
                      <span className="rk-label">{label}</span>
                      <b>{k.nama}</b>
                      <span className="rk-hub-teks">{k.teks}</span>
                    </div>
                  )
                ) : null,
              )}
            </div>
          )}
        </>
      ) : null}

      <h2 className="rk-h2">Penutup</h2>
      <div className="rk-penutup">
        {r.penutup.map((p, i) => (
          <p key={i}>{p}</p>
        ))}
      </div>
      {r.kalimatEmas ? <p className="rk-emas">{r.kalimatEmas}</p> : null}

      <p className="rk-cta">
        <Link href={`/surat/${slug}/baca`} className="rk-tombol">
          Baca naskah lengkap ›
        </Link>
      </p>
    </div>
  );
}
