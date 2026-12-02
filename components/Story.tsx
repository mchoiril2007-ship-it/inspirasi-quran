'use client';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ShareButton } from './Share';
import { track } from '@/lib/tracker';
import { ambilArah, bacaUrutan, setArah, tandaiSelesai } from '@/lib/storySeen';
import type { Story as TStory } from '@/lib/story';
import { buatGambarStory } from '@/lib/storyGambar';

const useAwal = typeof window === 'undefined' ? useEffect : useLayoutEffect;

export default function Story({ s, urutan = [], nama = {} }: { s: TStory; urutan?: string[]; nama?: Record<string, string> }) {
  const router = useRouter();
  const [i, setI] = useState(0);
  const [anim, setAnim] = useState('');
  const [order, setOrder] = useState<string[]>(urutan);
  const sibuk = useRef(false);
  const sx = useRef<number | null>(null);
  const n = s.layar.length;

  // urutan "surat berikutnya" mengikuti baris Story yang tampil di halaman depan (disimpan saat lingkaran diketuk)
  useAwal(() => {
    const snap = bacaUrutan();
    if (snap && snap.length) {
      const ada = new Set(urutan);
      const pakai = snap.filter((x) => ada.has(x));
      if (pakai.includes(s.slug)) setOrder(pakai);
    }
    // datang dari perpindahan antarsurat: efek masuk, dan bila mundur mulai dari layar terakhir
    const arah = ambilArah();
    if (arah === 'maju') setAnim('story-masuk-kanan');
    if (arah === 'mundur') {
      setAnim('story-masuk-kiri');
      setI(n - 1);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s.slug]);

  const idx = order.indexOf(s.slug);
  const berikut = idx >= 0 && idx < order.length - 1 ? order[idx + 1] : null;
  const sebelum = idx > 0 ? order[idx - 1] : null;

  const tutup = useCallback(() => {
    if (typeof window !== 'undefined' && window.history.length > 1 && document.referrer.startsWith(window.location.origin)) router.back();
    else router.push('/');
  }, [router]);

  const pindah = useCallback(
    (tujuan: string, arah: 'maju' | 'mundur') => {
      if (sibuk.current) return;
      sibuk.current = true;
      setArah(arah);
      setAnim(arah === 'maju' ? 'story-keluar-kiri' : 'story-keluar-kanan');
      window.setTimeout(() => router.replace(`/story/${tujuan}`), 240);
    },
    [router],
  );

  const ke = useCallback(
    (d: number) => {
      if (sibuk.current) return;
      if (d > 0 && i === n - 1) {
        if (berikut) pindah(berikut, 'maju');
        else tutup();
        return;
      }
      if (d < 0 && i === 0) {
        if (sebelum) pindah(sebelum, 'mundur');
        return;
      }
      setI((c) => Math.min(n - 1, Math.max(0, c + d)));
    },
    [i, n, berikut, sebelum, pindah, tutup],
  );

  // pelacak: Story dibuka (sekali per kunjungan), pembaca tiap layar, sampai layar terakhir
  useEffect(() => {
    track(s.slug, 'so');
  }, [s.slug]);
  useEffect(() => {
    track(s.slug, 'sp', Math.min(i, 7));
    if (i === n - 1) {
      track(s.slug, 'sl');
      tandaiSelesai(s.slug, s.hash); // sampai layar penutup = sudah dilihat (termasuk bila hanya dilewati)
    }
  }, [s.slug, s.hash, i, n]);

  useEffect(() => {
    document.documentElement.classList.add('story-buka');
    const key = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') ke(1);
      else if (e.key === 'ArrowLeft') ke(-1);
      else if (e.key === 'Escape') tutup();
    };
    window.addEventListener('keydown', key);
    return () => {
      document.documentElement.classList.remove('story-buka');
      window.removeEventListener('keydown', key);
    };
  }, [ke, tutup]);

  const L = s.layar[i];
  const namaDari = (slug: string) => (nama[slug] || slug).replace(/-/g, '‑');
  const nm = s.nama.replace(/-/g, '‑');

  return (
    <div className={`story ${anim}`} role="dialog" aria-modal="true" aria-label={`1 Menit Memahami Surat ${s.nama}`}>
      <div className="story-top">
        <div className="story-bars" aria-hidden="true">
          {s.layar.map((_, k) => (
            <span key={k} className={k <= i ? 'on' : ''} />
          ))}
        </div>
        <div className="story-bar">
          <span className="story-q" aria-hidden="true">
            Q
          </span>
          <span className="story-nama">{nm}</span>
          <span className="story-no">
            {i + 1}/{n}
          </span>
          <BagikanKeStory s={s} i={i} />
          <button type="button" className="story-x" onClick={tutup} aria-label="Tutup">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>
      </div>

      <div
        className="story-stage"
        onClick={(e) => {
          if ((e.target as HTMLElement).closest('a,button')) return;
          const x = e.clientX / window.innerWidth;
          ke(x < 0.3 ? -1 : 1);
        }}
        onTouchStart={(e) => (sx.current = e.touches[0].clientX)}
        onTouchEnd={(e) => {
          if (sx.current === null) return;
          const dx = e.changedTouches[0].clientX - sx.current;
          sx.current = null;
          if (Math.abs(dx) > 50) ke(dx < 0 ? 1 : -1);
        }}
      >
        <div className="story-scr" key={i}>
          {L.tipe === 'esensi' ? (
            <div className="story-tengah story-kiri">
              <div className="story-judul-baris">
                <h1 className="story-h1">Esensi Surat {nm}</h1>
                <span className="story-arab-kecil" lang="ar">
                  {s.arab}
                </span>
              </div>
              {s.esensi.map((t, k) => (
                <p key={k} className="story-esensi">
                  {t}
                </p>
              ))}
            </div>
          ) : null}

          {L.tipe === 'inspirasi' ? (
            <div className="story-tengah story-tengah-pusat">
              <span className="story-label">
                Inspirasi {nm} · Ayat {L.ayat}
              </span>
              <p className="story-kunci">{L.teks}</p>
              <Link href={`/surat/${s.slug}/baca${L.anchor ? `#${L.anchor}` : ''}`} className="story-tautan" onClick={() => track(s.slug, 'ka')}>
                Baca ayatnya ›
              </Link>
            </div>
          ) : null}

          {L.tipe === 'penutup' ? (
            <div className="story-tengah">
              <p className="story-kunci story-kunci-penutup">{L.teks}</p>
              <div className="story-aksi">
                <Link href={`/surat/${s.slug}/baca`} className="kapsul kapsul-isi story-kapsul" onClick={() => track(s.slug, 'kl')}>
                  Baca lengkap
                </Link>
                <Link href={`/surat/${s.slug}/dengarkan`} className="kapsul kapsul-garis story-kapsul" onClick={() => track(s.slug, 'kd')}>
                  Dengarkan
                </Link>
                <ShareButton onBeforeShare={() => track(s.slug, 'kb')} className="kapsul kapsul-garis story-kapsul" label={`Bagikan Story Surat ${s.nama}`} data={{ title: `1 Menit Memahami Surat ${s.nama}`, text: `1 Menit Memahami Surat ${s.nama}`, path: `/story/${s.slug}` }}>
                  Bagikan
                </ShareButton>
              </div>
              {berikut ? (
                <button type="button" className="story-lanjut" onClick={() => pindah(berikut, 'maju')}>
                  Berikutnya: {namaDari(berikut)} ›
                </button>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}

/** Tombol "Bagikan ke Story": tautan disalin + petunjuk singkat, lalu gambar tegak dari layar ini dibagikan. */
function BagikanKeStory({ s, i }: { s: TStory; i: number }) {
  const [pesan, setPesan] = useState('');
  const [panel, setPanel] = useState(false);
  const [tersalin, setTersalin] = useState(false);
  const [sibuk, setSibuk] = useState(false);
  const url = () => `${location.origin}/story/${s.slug}`;

  // ketukan pertama: salin tautan dan tampilkan petunjuk (pengunjung perlu tahu caranya SEBELUM masuk Instagram)
  const buka = async () => {
    let ok = false;
    try {
      await navigator.clipboard.writeText(url());
      ok = true;
    } catch {}
    setTersalin(ok);
    setPanel(true);
  };

  const bagikan = async () => {
    if (sibuk) return;
    setSibuk(true);
    const L = s.layar[i];
    const nm = s.nama;
    const u = url();
    const isi =
      L.tipe === 'inspirasi'
        ? { label: `Inspirasi ${nm} · Ayat ${L.ayat}`, teks: L.teks }
        : L.tipe === 'penutup'
          ? { label: `Penutup Surat ${nm}`, teks: L.teks }
          : { label: `Esensi Surat ${nm}`, teks: s.esensi[0] || '' };
    track(s.slug, 'kb');
    try {
      const blob = await buatGambarStory({ ...isi, nama: nm, arab: s.arab, url: u });
      if (!blob) throw new Error('gambar');
      const file = new File([blob], `quran-inspiration-${s.slug}.png`, { type: 'image/png' });
      if (navigator.canShare?.({ files: [file] })) {
        // teks + tautan ikut sebagai keterangan (WhatsApp dll.); Instagram memakai stiker Tautan
        await navigator.share({ files: [file], title: `1 Menit Memahami Surat ${nm}`, text: `${isi.teks}\n\n1 Menit Memahami Surat ${nm}:\n${u}` });
      } else {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = file.name;
        a.click();
        setPesan('Gambar tersimpan. Unggah ke Story, lalu tambahkan stiker Tautan.');
        setTimeout(() => setPesan(''), 8000);
      }
      setPanel(false);
    } catch (e) {
      if ((e as Error)?.name !== 'AbortError') {
        setPesan('Belum bisa membuat gambar di perangkat ini.');
        setTimeout(() => setPesan(''), 6000);
      }
    } finally {
      setSibuk(false);
    }
  };

  return (
    <>
      <button type="button" className="story-x story-ig" onClick={buka} aria-label="Bagikan ke Story">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 3v12" />
          <path d="M7 8l5-5 5 5" />
          <path d="M5 13v5a3 3 0 0 0 3 3h8a3 3 0 0 0 3-3v-5" />
        </svg>
      </button>
      {panel ? (
        <div className="story-bagi" role="dialog" aria-label="Bagikan ke Story" onClick={(e) => e.stopPropagation()}>
          <p className="story-bagi-judul">Bagikan ke Story</p>
          <ol className="story-bagi-langkah">
            <li>{tersalin ? 'Tautan surat ini sudah disalin.' : 'Salin tautan: ' + url()}</li>
            <li>Ketuk &ldquo;Bagikan gambar&rdquo;, lalu pilih Instagram Story atau WhatsApp.</li>
            <li>
              Di Instagram: ketuk ikon <b>stiker</b>, pilih <b>Tautan</b>, lalu <b>tempel</b>. Di WhatsApp tautannya ikut otomatis.
            </li>
          </ol>
          <div className="story-bagi-aksi">
            <button type="button" className="kapsul kapsul-garis story-kapsul" onClick={() => setPanel(false)}>
              Batal
            </button>
            <button type="button" className="kapsul kapsul-isi story-kapsul" onClick={bagikan} disabled={sibuk}>
              {sibuk ? 'Menyiapkan…' : 'Bagikan gambar'}
            </button>
          </div>
        </div>
      ) : null}
      {pesan ? (
        <div className="story-toast" role="status">
          {pesan}
        </div>
      ) : null}
    </>
  );
}
