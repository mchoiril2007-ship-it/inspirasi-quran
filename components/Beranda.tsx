import type { Beranda } from '@/lib/beranda';
import Link from 'next/link';
import { TombolGulir, TombolLink } from './BerandaTombol';

export type SuratBlok = { slug: string; number: number; juz: number; name: string; arabic: string; tagline: string; hasVideo: boolean; addedAt: string };

/** Tiga blok berwarna di halaman depan (pola apple.com): pembuka, sorotan juz, surat pilihan. */
export default function BerandaBlok({ items, b, atas }: { items: SuratBlok[]; b: Beranda; atas?: React.ReactNode }) {
  const s = b.sorotan;
  const dalamJuz = s.juz ? items.filter((i) => i.juz === s.juz) : items;
  const manual = s.daftarSurat
    .split(',')
    .map((x) => x.trim())
    .filter(Boolean);
  const sorot = manual.length ? manual.map((m) => items.find((i) => i.slug === m)).filter(Boolean) as SuratBlok[] : dalamJuz;
  const kalimat = s.kalimat.replace(/\{jumlah\}/g, String(dalamJuz.length));
  const dengarkan = items.find((i) => i.slug === s.slugDengarkan) || sorot[0] || dalamJuz[0] || items[0];
  const terbaru = [...items].sort((x, y) => (y.addedAt || '').localeCompare(x.addedAt || '') || y.number - x.number)[0];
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

      {/* 2. SOROTAN: pengumuman aktif, atau surat terbaru otomatis */}
      {s.aktif || !terbaru ? (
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
      ) : (
        <section className="blok blok-navy" aria-labelledby="blok-sorotan">
          <div className="blok-isi">
            <span className="blok-label">BARU</span>
            <h2 id="blok-sorotan" className="blok-judul">
              {terbaru.name.replace(/-/g, '\u2011')}
            </h2>
            {terbaru.tagline ? <p className="blok-kalimat">{terbaru.tagline}</p> : null}
            <div className="blok-tombol">
              <TombolLink href={`/surat/${terbaru.slug}/baca`} className="kapsul kapsul-isi2">
                Baca
              </TombolLink>
              <TombolLink href={`/surat/${terbaru.slug}/dengarkan`} className="kapsul kapsul-garis2">
                Dengarkan
              </TombolLink>
            </div>
          </div>
          <Link href={`/surat/${terbaru.slug}`} className="blok-terbaru-visual">
            <span className="blok-terbaru-nama">{terbaru.name.replace(/-/g, '\u2011')}</span>
            <span className="blok-latin-arab blok-terbaru-arab" lang="ar" aria-hidden="true">
              {terbaru.arabic}
            </span>
          </Link>
        </section>
      )}

      {/* 3. SURAT PILIHAN */}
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
