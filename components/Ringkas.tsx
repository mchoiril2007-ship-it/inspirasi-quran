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

function SisiView({ s, label, cls }: { s: NonNullable<TRingkas['petaSurat']>['sebelum']; label: string; cls: string }) {
  if (!s) return null;
  const isi = (
    <>
      <span className="ps-label">{label}</span>
      <span className="ps-nama">{s.nama}</span>
      {s.kalimat ? <span className="ps-kal">{s.kalimat}</span> : null}
    </>
  );
  return (
    <li className={`ps-item ps-sisi ${cls}`}>
      <span className="ps-dot ps-dot-kosong" aria-hidden="true" />
      {s.slug ? (
        <Link href={`/surat/${s.slug}`} className="ps-isi ps-link">
          {isi}
        </Link>
      ) : (
        <div className="ps-isi">{isi}</div>
      )}
    </li>
  );
}

// Peta Surat: surat sebelumnya → kelompok ayat surat ini (disambung garis) → surat sesudahnya
function PetaSuratView({ p }: { p: NonNullable<TRingkas['petaSurat']> }) {
  return (
    <ol className="ps">
      <SisiView s={p.sebelum} label="Sebelumnya" cls="sebelum" />
      <li className="ps-item ps-ini">
        <span className="ps-dot" aria-hidden="true" />
        <div className="ps-isi">
          <span className="ps-label ps-label-ini">Surat ini</span>
          <span className="ps-nama-ini">{p.nama}</span>
          <span className="ps-ke">Surat ke-{p.nomor}</span>
        </div>
        <ol className="ps-grup">
          {p.kelompok.map((k, i) => (
            <li key={i} className="ps-g">
              <span className="ps-dot ps-dot-kecil" aria-hidden="true" />
              <span className="ps-ayat">Ayat {k.ayat}</span>
              <span className="ps-teks">{k.kalimat}</span>
            </li>
          ))}
        </ol>
      </li>
      <SisiView s={p.sesudah} label="Sesudahnya" cls="sesudah" />
    </ol>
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

      {r.petaSurat ? (
        <>
          <h2 className="rk-h2">Peta suratnya</h2>
          <PetaSuratView p={r.petaSurat} />
        </>
      ) : null}

      {r.emasAyat.length ? (
        <>
          <h2 className="rk-h2">Kalimat Kunci tiap Ayat</h2>
          <ul className="rk-emas-list">
            {r.emasAyat.map((e, i) => (
              <li key={i} className="rk-emas-ayat">
                <span className="rk-emas-label">{e.ayat ? `Ayat ${e.ayat}` : 'Kalimat kunci'}</span>
                <p>{e.teks}</p>
                {e.judul ? <span className="rk-emas-judul">{e.judul}</span> : null}
              </li>
            ))}
          </ul>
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
