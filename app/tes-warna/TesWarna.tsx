'use client';
import { useEffect, useState } from 'react';

// Halaman uji sementara: menampilkan apa yang dilaporkan browser tentang mode gelap.
export default function TesWarna() {
  const [r, setR] = useState<Record<string, string>>({});
  useEffect(() => {
    const m = (q: string) => String(window.matchMedia(q).matches);
    const cs = getComputedStyle(document.documentElement);
    setR({
      'prefers-color-scheme: dark': m('(prefers-color-scheme: dark)'),
      'prefers-color-scheme: light': m('(prefers-color-scheme: light)'),
      'color-scheme (CSS)': cs.colorScheme,
      'warna latar body': getComputedStyle(document.body).backgroundColor,
      'warna teks body': getComputedStyle(document.body).color,
      'forced-colors': m('(forced-colors: active)'),
      browser: navigator.userAgent.replace(/\(.*?\)/, '').slice(0, 120),
    });
  }, []);
  return (
    <section className="read" style={{ padding: '30px 20px 60px', fontSize: 16 }}>
      <h1 style={{ fontSize: 28, margin: '0 0 12px' }}>Tes warna</h1>
      <p>Kotak di bawah ini memakai aturan mode gelap kita. Kalau browser Anda melaporkan mode gelap, kotak berwarna hitam bertulisan &quot;GELAP TERBACA&quot;.</p>
      <div className="tes-kotak">
        <span className="tes-terang">TERANG (mode gelap tidak terbaca)</span>
        <span className="tes-gelap">GELAP TERBACA</span>
      </div>
      <h2 style={{ fontSize: 20, margin: '24px 0 8px' }}>Laporan browser</h2>
      <ul style={{ paddingLeft: 18, lineHeight: 1.6 }}>
        {Object.entries(r).map(([k, v]) => (
          <li key={k}>
            <b>{k}</b>: {v}
          </li>
        ))}
      </ul>
      <p style={{ fontSize: 22, fontWeight: 800, background: 'linear-gradient(90deg,#0A1A3F,#2A55B0)', WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent', WebkitTextFillColor: 'transparent' }}>Quran Inspiration (teks gradasi)</p>
    </section>
  );
}
