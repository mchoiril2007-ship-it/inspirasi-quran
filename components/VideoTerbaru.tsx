'use client';
import { useState } from 'react';
import Link from 'next/link';
import { trackStat } from './Stats';

type V = { id: string; title: string; slug: string; surat: string };

function Kartu({ v }: { v: V }) {
  const [on, setOn] = useState(false);
  return (
    <article className="vid-card">
      <div className="vid-thumb">
        {on ? (
          <iframe src={`https://www.youtube-nocookie.com/embed/${v.id}?autoplay=1&rel=0&playsinline=1`} title={v.title} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen />
        ) : (
          <button
            type="button"
            onClick={() => {
              setOn(true);
              if (v.slug) trackStat(v.slug, 'tonton');
            }}
            style={{ backgroundImage: `url(https://i.ytimg.com/vi/${v.id}/hqdefault.jpg)` }}
            aria-label={`Putar video: ${v.title}`}
          >
            <span className="vid-play" aria-hidden="true">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor">
                <path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z" />
              </svg>
            </span>
          </button>
        )}
      </div>
      <h3 className="vid-judul">{v.title}</h3>
      {v.surat ? (
        <p className="vid-surat">
          {v.surat} ·{' '}
          <Link href={`/surat/${v.slug}`} className="vid-buka">
            Buka surat
          </Link>
        </p>
      ) : null}
    </article>
  );
}

/** Video paling baru tampil besar (judul di atas gambar), diputar di tempat saat diketuk. */
function Sorot({ v }: { v: V }) {
  const [on, setOn] = useState(false);
  return (
    <div className="vs">
      {on ? (
        <div className="vs-main">
          <iframe src={`https://www.youtube-nocookie.com/embed/${v.id}?autoplay=1&rel=0&playsinline=1`} title={v.title} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen />
        </div>
      ) : (
        <button
          type="button"
          className="vs-main vs-tombol"
          onClick={() => {
            setOn(true);
            if (v.slug) trackStat(v.slug, 'tonton');
          }}
          style={{ backgroundImage: `url(https://i.ytimg.com/vi/${v.id}/hqdefault.jpg)` }}
          aria-label={`Putar video: ${v.title}`}
        >
          <span className="vs-play" aria-hidden="true">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor">
              <path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z" />
            </svg>
          </span>
          <span className="vs-ov">
            <span className="blok-label">VIDEO TERBARU{v.surat ? ` · ${v.surat.toUpperCase()}` : ''}</span>
            <span className="vs-judul">{v.title.replace(/\s*#\S+/g, "").trim()}</span>
            <span className="vs-lnk">Tonton penjelasannya ›</span>
          </span>
        </button>
      )}
      {on ? (
        <div className="vs-bawah">
          <span className="blok-label">VIDEO TERBARU</span>
          <h2 className="vs-judul2">{v.title.replace(/\s*#\S+/g, "").trim()}</h2>
          {v.slug ? (
            <Link href={`/surat/${v.slug}`} className="vs-lnk">
              Buka Surat {v.surat} ›
            </Link>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

export default function VideoTerbaru({ videos }: { videos: V[] }) {
  if (!videos.length) return null;
  const [utama, ...lain] = videos;
  return (
    <section className="vid bv-d" aria-labelledby="vid-title">
      <h2 id="vid-title" className="sr-only">Video terbaru</h2>
      <Sorot v={utama} />
      <div className="vid-rail">
        {lain.map((v) => (
          <Kartu key={v.id} v={v} />
        ))}
        <article className="vid-card vid-semua-card">
          <a className="vid-thumb vid-semua" href="https://www.youtube.com/@QuranInspiration/videos" target="_blank" rel="noopener noreferrer">
            <span className="vid-semua-ikon" aria-hidden="true">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14" /><path d="M13 6l6 6-6 6" /></svg>
            </span>
            <span className="vid-semua-teks">Lihat semua video</span>
            <span className="vid-semua-sub">di YouTube Quran Inspiration</span>
          </a>
        </article>
      </div>
    </section>
  );
}
