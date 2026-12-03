import type { Beranda } from '@/lib/beranda';
import Link from 'next/link';
import { TombolGulir, TombolLink } from './BerandaTombol';
import SorotGeser from './SorotGeser';
import PetaGeser from './PetaGeser';
import KartuPetaItem, { KartuHubungan } from './KartuPeta';
import type { KartuPeta } from '@/lib/petaBeranda';

export type SuratBlok = { slug: string; number: number; juz: number; name: string; arabic: string; tagline: string; hasVideo: boolean; addedAt: string };

/** Blok berwarna di halaman depan (pola apple.com): pembuka, Peta Surat, sorotan juz, surat pilihan. */
export default function BerandaBlok({ items, b, atas, peta = [] }: { items: SuratBlok[]; b: Beranda; atas?: React.ReactNode; peta?: KartuPeta[] }) {
  const s = b.sorotan;
  const dalamJuz = s.juz ? items.filter((i) => i.juz === s.juz) : items;
  const manual = s.daftarSurat
    .split(',')
    .map((x) => x.trim())
    .filter(Boolean);
  const sorot = manual.length ? manual.map((m) => items.find((i) => i.slug === m)).filter(Boolean) as SuratBlok[] : dalamJuz;
  const kalimat = s.kalimat.replace(/\{jumlah\}/g, String(dalamJuz.length));
  const dengarkan = items.find((i) => i.slug === s.slugDengarkan) || sorot[0] || dalamJuz[0] || items[0];
  const urutBaru = [...items].sort((x, y) => (y.addedAt || '').localeCompare(x.addedAt || '') || y.number - x.number);
  const terbaru = urutBaru[0];
  // surat terbaru (maks. 3) yang ikut ditampilkan sebagai slide setelah sorotan juz
  const slideBaru = urutBaru.filter((i) => i.addedAt).slice(0, 3);
  const tonton = items.find((i) => i.hasVideo) || items[0];
  const pilih = items.find((i) => i.slug === b.pilihan.slug) || items[0];
  const tema = b.pilihan.tema || pilih?.tagline || '';

  return (
    <div className="blok-susun">
      {atas}

      {/* 1. PEMBUKA (ringkas) */}
      <section className="blok blok-abu blok-hero" aria-labelledby="blok-pembuka">
        <div className="blok-isi">
          <h1 id="blok-pembuka" className="blok-judul blok-judul-grad">
            Quran Inspiration
          </h1>
          <p className="blok-kalimat">Untuk hati yang rindu memahami.</p>
          <div className="blok-tombol">
            <TombolGulir className="kapsul kapsul-isi">Mulai Memahami</TombolGulir>
            {tonton ? (
              <TombolLink href={`/surat/${tonton.slug}/tonton`} className="kapsul kapsul-garis">
                Tonton
              </TombolLink>
            ) : null}
          </div>
        </div>
        <div className="blok-visual blok-arab-besar" lang="ar" aria-hidden="true">
          القرآن
        </div>
      </section>

      {/* 2. PETA SURAT: kartu peta dari naskah format baru */}
      {peta.length ? (
        <section className="blok blok-abu blok-peta" aria-labelledby="blok-peta">
          <div className="blok-isi">
            <span className="blok-label blok-label-biru">PETA SURAT</span>
            <h2 id="blok-peta" className="blok-judul">
              Lihat bentuk suratnya dulu.
            </h2>
            <p className="blok-kalimat">Setiap surat punya susunan. Satu gambar menunjukkan bagian-bagiannya dan bagaimana bagian itu saling menjawab.</p>
            <Link href="/peta" className="blok-semua">
              Lihat semua peta ›
            </Link>
          </div>
          <PetaGeser>
            {peta.map((k) => {
              const s = items.find((i) => i.slug === k.slug);
              return <KartuPetaItem key={k.slug} k={k} nama={s?.name || k.slug} arab={s?.arabic} />;
            })}
          </PetaGeser>
        </section>
      ) : null}
      {/* 2b. PETA HUBUNGAN: tiap surat tersambung dengan surat sebelum & sesudahnya (blok terpisah, gaya sama dengan Peta Surat) */}
      {peta.some((k) => k.sebelum || k.sesudah) ? (
        <section className="blok blok-putih blok-peta blok-hub" aria-labelledby="blok-hub">
          <div className="blok-isi">
            <span className="blok-label blok-label-biru">PETA HUBUNGAN</span>
            <h2 id="blok-hub" className="blok-judul">
              Lihat sambungannya.
            </h2>
            <p className="blok-kalimat">Al-Qur&apos;an tidak tersusun acak. Setiap surat tersambung dengan surat sebelum dan sesudahnya.</p>
          </div>
          <PetaGeser>
            {peta.map((k) => {
              const s = items.find((i) => i.slug === k.slug);
              return <KartuHubungan key={k.slug} k={k} nama={s?.name || k.slug} />;
            })}
          </PetaGeser>
        </section>
      ) : null}
      {/* 3. SOROTAN: pengumuman aktif, atau surat terbaru otomatis */}
      {s.aktif || !terbaru ? (
        <SorotGeser>
        <section className="blok blok-navy" aria-labelledby="blok-sorotan">
          <div className="blok-isi">
            {s.label ? <span className="blok-label">{s.label}</span> : null}
            <h2 id="blok-sorotan" className="blok-judul">
              {s.judul}
            </h2>
            <p className="blok-kalimat">{kalimat}</p>
            <div className="blok-tombol">
              <TombolGulir juz={s.juz || null} className="kapsul kapsul-isi2">
                {s.tombolSelengkapnya}
              </TombolGulir>
              {dengarkan ? (
                <TombolLink href={`/surat/${dengarkan.slug}/dengarkan`} className="kapsul kapsul-garis2">
                  {s.tombolDengarkan}
                </TombolLink>
              ) : null}
            </div>
          </div>
          <ul className="blok-latin" aria-label="Surat yang disorot">
            {sorot.map((i) => (
              <li key={i.slug}>
                <Link href={`/surat/${i.slug}`} className="blok-latin-link">
                  <span className="blok-latin-nama">{i.name.replace(/-/g, '\u2011')}</span>
                  <span className="blok-latin-arab" lang="ar" aria-hidden="true">
                    {i.arabic}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
          {slideBaru.map((t) => (
            <SlideBaru key={t.slug} t={t} id={`blok-baru-${t.slug}`} />
          ))}
        </SorotGeser>
      ) : (
        <SorotGeser>
          {(slideBaru.length ? slideBaru : [terbaru]).map((t, i) => (
            <SlideBaru key={t.slug} t={t} id={i ? `blok-baru-${t.slug}` : 'blok-sorotan'} />
          ))}
        </SorotGeser>
      )}

      {/* 4. SURAT PILIHAN */}
      {pilih ? (
        <section className="blok blok-putih" aria-labelledby="blok-pilihan">
          <div className="blok-isi">
            <span className="blok-label blok-label-biru">SURAT PILIHAN</span>
            <h2 id="blok-pilihan" className="blok-judul">
              {pilih.name.replace(/-/g, '‑')}
            </h2>
            {tema ? <p className="blok-kalimat">{tema}</p> : null}
            <div className="blok-tombol">
              <TombolLink href={`/surat/${pilih.slug}/baca`} className="kapsul kapsul-isi">
                Baca
              </TombolLink>
              <TombolLink href={`/surat/${pilih.slug}/dengarkan`} className="kapsul kapsul-garis">
                Dengarkan
              </TombolLink>
            </div>
          </div>
          <div className="blok-visual blok-arab-grad" lang="ar" aria-hidden="true">
            {pilih.arabic}
          </div>
        </section>
      ) : null}

    </div>
  );
}

function SlideBaru({ t, id }: { t: SuratBlok; id: string }) {
  return (
        <section className="blok blok-navy" aria-labelledby={id}>
          <div className="blok-isi">
            <span className="blok-label">BARU</span>
            <h2 id={id} className="blok-judul">
              {t.name.replace(/-/g, '\u2011')}
            </h2>
            {t.tagline ? <p className="blok-kalimat">{t.tagline}</p> : null}
            <div className="blok-tombol">
              <TombolLink href={`/surat/${t.slug}/baca`} className="kapsul kapsul-isi2">
                Baca
              </TombolLink>
              <TombolLink href={`/surat/${t.slug}/dengarkan`} className="kapsul kapsul-garis2">
                Dengarkan
              </TombolLink>
            </div>
          </div>
          <Link href={`/surat/${t.slug}`} className="blok-terbaru-visual">
            <span className="blok-terbaru-nama">{t.name.replace(/-/g, '\u2011')}</span>
            <span className="blok-latin-arab blok-terbaru-arab" lang="ar" aria-hidden="true">
              {t.arabic}
            </span>
          </Link>
        </section>
  );
}
