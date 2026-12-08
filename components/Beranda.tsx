import type { Beranda } from '@/lib/beranda';
import Link from 'next/link';
import { TombolGulir, TombolLink } from './BerandaTombol';
import SorotGeser from './SorotGeser';
import PetaGeser from './PetaGeser';
import { juzOf } from '@/lib/juz';
import PitaJuz from './PitaJuz';
import KartuPetaItem, { KartuHubungan } from './KartuPeta';
import type { KartuPeta } from '@/lib/petaBeranda';
import berandaBawaan from '@/content/beranda.json';

// kunci pencarian kartu peta: nama latin tanpa tanda baca, nama tanpa "al-", nomor, nama Arab
const cariKey = (nama: string, arab: string | undefined, nomor: number) => {
  const r = nama.toLowerCase().replace(/[^a-z0-9]/g, '');
  return [r, r.replace(/^(al|an|as|asy|at|az|ad|ar)/, ''), String(nomor), arab || ''].join(' ');
};

export type SuratBlok = { slug: string; number: number; juz: number; name: string; arabic: string; tagline: string; hasVideo: boolean; addedAt: string };

/** Blok berwarna di halaman depan (pola apple.com): pembuka, Peta Surat, sorotan juz, surat pilihan. */
export default function BerandaBlok({ items, b, atas, peta = [], daftar }: { items: SuratBlok[]; b: Beranda; atas?: React.ReactNode; peta?: KartuPeta[]; daftar?: React.ReactNode }) {
  const s = b.sorotan;
  const tematik = ((berandaBawaan as any).tematik || []).filter((t: any) => t.surat.some((x: string) => items.some((i) => i.slug === x))) as { judul: string; keterangan: string; surat: string[] }[];
  const petaJuz = [...new Set(peta.map((k) => juzOf(k.number)))].sort((x, y) => x - y);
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

  // Juz yang semua suratnya sudah tayang (jumlah surat yang dimulai di juz itu, lihat lib/juz.ts)
  const totalJuz = new Map<number, number>();
  for (let n = 1; n <= 114; n++) totalJuz.set(juzOf(n), (totalJuz.get(juzOf(n)) || 0) + 1);
  const adaJuz = new Map<number, number>();
  for (const it of items) adaJuz.set(juzOf(it.number), (adaJuz.get(juzOf(it.number)) || 0) + 1);
  const juzLengkap = [...adaJuz.keys()].filter((j) => (adaJuz.get(j) || 0) >= (totalJuz.get(j) || Infinity)).sort((x, y) => x - y);

  return (
    <div className="blok-susun">
      <PitaJuz juz={juzLengkap} />
      {atas}

      {/* 1. PEMBUKA (ringkas) */}
      <section className="blok blok-abu blok-hero" aria-labelledby="blok-pembuka">
        <div className="blok-isi">
          <h1 id="blok-pembuka" className="blok-judul blok-judul-grad">
            Quran Inspiration
          </h1>
          <p className="blok-kalimat">Untuk hati yang rindu memahami.</p>
        </div>
        <div className="blok-visual blok-arab-besar" lang="ar" aria-hidden="true">
          القرآن
        </div>
      </section>

      {/* 1b. DAFTAR SURAT (cari + pilih juz): inti web, tepat di bawah pembuka */}
      {daftar}

      {/* 2. PETA SURAT: kartu peta dari naskah format baru (bisa dicari & disaring per juz) */}
      {peta.length ? (
        <section className="blok blok-peta bv-a" aria-labelledby="blok-peta">
          <div className="blok-isi">
            <span className="blok-label">PETA SURAT</span>
            <h2 id="blok-peta" className="blok-judul">
              Lihat bentuk suratnya <span className="bv-grad">dulu.</span>
            </h2>
            <p className="blok-kalimat">Setiap surat punya susunan. Satu gambar menunjukkan bagian-bagiannya dan bagaimana bagian itu saling menjawab.</p>
            <Link href="/peta" className="blok-semua">
              Lihat semua peta ›
            </Link>
          </div>
          <PetaGeser juzList={petaJuz} geser>
            {peta.map((k) => {
              const s = items.find((i) => i.slug === k.slug);
              return (
                <div key={k.slug} className="peta-item" data-cari={cariKey(s?.name || k.slug, s?.arabic, k.number)} data-nomor={k.number} data-juz={juzOf(k.number)}>
                  <KartuPetaItem k={k} nama={s?.name || k.slug} arab={s?.arabic} />
                </div>
              );
            })}
          </PetaGeser>
        </section>
      ) : null}
      {/* 2b. PETA HUBUNGAN: tiap surat tersambung dengan surat sebelum & sesudahnya (blok terpisah, gaya sama dengan Peta Surat) */}
      {peta.some((k) => k.sebelum || k.sesudah) ? (
        <section className="blok blok-peta blok-hub bv-b" aria-labelledby="blok-hub">
          <div className="blok-isi bv-b-teks">
            <span className="blok-label blok-label-biru">PETA HUBUNGAN</span>
            <h2 id="blok-hub" className="blok-judul bv-besar">
              Tersambung.
            </h2>
            <p className="blok-kalimat">Al-Qur&apos;an tidak tersusun acak. Setiap surat tersambung dengan surat sebelum dan sesudahnya.</p>
          </div>
          <PetaGeser juzList={petaJuz}>
            {peta.map((k) => {
              const s = items.find((i) => i.slug === k.slug);
              return (
                <div key={k.slug} className="peta-item" data-cari={cariKey(s?.name || k.slug, s?.arabic, k.number)} data-nomor={k.number} data-juz={juzOf(k.number)}>
                  <KartuHubungan k={k} nama={s?.name || k.slug} />
                </div>
              );
            })}
          </PetaGeser>
        </section>
      ) : null}
      {/* Blok sorotan juz & surat terbaru dihapus atas permintaan pemilik: sudah tercakup di daftar "Surat tersedia" (pilihan juz + penanda BARU). */}

      {/* 4. SURAT PILIHAN: kurasi bertema (isi di content/beranda.json → tematik) */}
      {tematik.length ? (
        <section className="bv-c" aria-labelledby="blok-pilihan">
          <div className="bv-c-kepala">
            <span className="blok-label blok-label-biru">SURAT PILIHAN</span>
            <h2 id="blok-pilihan" className="bv-c-judul">
              Mulai dari yang kamu rasakan. <span className="bv-abu">Pilih tema yang paling dekat dengan keadaanmu hari ini.</span>
            </h2>
          </div>
          <div className="bv-kisi">
            {tematik.map((t, n) => {
              const daftar = t.surat.map((sl) => items.find((i) => i.slug === sl)).filter(Boolean) as SuratBlok[];
              // pola ubin: lebar navy, dua sejajar (terang & hitam), lebar terang, lalu berulang
              const pola = ['bv-t-navy bv-lebar', 'bv-t-terang', 'bv-t-hitam', 'bv-t-terang bv-lebar'][n % 4];
              const lebar = pola.includes('bv-lebar') || (n === tematik.length - 1 && n % 4 === 1);
              return (
                <div key={t.judul} className={`bv-ubin ${pola}${lebar ? ' bv-lebar' : ''}`}>
                  <h3 className="bv-ubin-judul">{t.judul}</h3>
                  <p className="bv-ubin-ket">{t.keterangan}</p>
                  {lebar ? (
                    <div className="bv-ubin-baris">
                      {daftar.map((it) => (
                        <Link key={it.slug} href={`/surat/${it.slug}`} className="bv-ubin-surat">
                          <span className="bv-ubin-arab" lang="ar" aria-hidden="true">{it.arabic}</span>
                          <span className="bv-ubin-nama">{it.name.replace(/-/g, '\u2011')}</span>
                        </Link>
                      ))}
                    </div>
                  ) : (
                    <div className="bv-ubin-bawah">
                      {daftar[0] ? (
                        <Link href={`/surat/${daftar[0].slug}`} className="bv-ubin-arab bv-ubin-arab1" lang="ar" aria-label={daftar[0].name}>
                          {daftar[0].arabic}
                        </Link>
                      ) : null}
                      <span className="bv-ubin-nama">
                        {daftar.map((it, j) => (
                          <span key={it.slug}>
                            {j ? ' · ' : ''}
                            <Link href={`/surat/${it.slug}`}>{it.name.replace(/-/g, '\u2011')}</Link>
                          </span>
                        ))}
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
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
