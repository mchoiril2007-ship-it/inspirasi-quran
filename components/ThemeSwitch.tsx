'use client';
import { useEffect, useState } from 'react';

type Tema = 'otomatis' | 'terang' | 'gelap';
const OPSI: { v: Tema; label: string }[] = [
  { v: 'otomatis', label: 'Otomatis' },
  { v: 'terang', label: 'Terang' },
  { v: 'gelap', label: 'Gelap' },
];

// Pilihan tampilan manual. "Otomatis" mengikuti pengaturan HP; "Terang"/"Gelap" memaksa tema, berguna di browser
// (mis. Samsung Internet) yang tidak melaporkan mode gelap dengan benar.
export default function ThemeSwitch() {
  const [tema, setTema] = useState<Tema>('otomatis');
  useEffect(() => {
    let simpan: string | null = null;
    try { simpan = localStorage.getItem('qi-tema'); } catch {}
    const t = simpan || (document.documentElement.dataset.sb ? 'otomatis' : document.documentElement.dataset.tema);
    if (t === 'terang' || t === 'gelap') setTema(t);
  }, []);
  const pilih = (v: Tema) => {
    setTema(v);
    const el = document.documentElement;
    // Samsung Internet menggelapkan halaman sendiri: mode otomatis di sana = versi terang, digelapkan oleh Samsung (seperti apple.com)
    if (v === 'otomatis') { if (el.dataset.sb) el.dataset.tema = 'terang'; else delete el.dataset.tema; }
    else el.dataset.tema = v;
    try {
      if (v === 'otomatis') localStorage.removeItem('qi-tema');
      else localStorage.setItem('qi-tema', v);
    } catch {}
  };
  return (
    <div className="tema-row">
      <span className="tema-label" id="tema-label">
        Tampilan
      </span>
      <div className="tema-seg" role="radiogroup" aria-labelledby="tema-label">
        {OPSI.map((o) => (
          <button key={o.v} type="button" role="radio" aria-checked={tema === o.v} className="tema-opt" onClick={() => pilih(o.v)}>
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}
