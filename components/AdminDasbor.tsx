'use client';
import { useMemo, useState } from 'react';
import { angkaSingkat } from '@/lib/format';

type Awal = { slug: string; baca: number; dengar: number; tonton: number; waktu: string };
type Laporan = { ok: boolean; error?: string; metrik: string[]; rows: (string | number)[][]; total: (string | number)[][]; awal?: Awal[] };
type Doc = { slug: string; name: string; number: number };
type Agg = Record<string, [number, number]>; // metrik → [total, unik]

const ord = (tgl: number) => {
  const s = String(tgl);
  return Math.floor(Date.UTC(+s.slice(0, 4), +s.slice(4, 6) - 1, +s.slice(6, 8)) / 86400000);
};
const hariIni = () => ord(Number(new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Jakarta' }).replace(/-/g, '')));
const BACA = ['r', 'b', 'so'];

function aggRow(metrik: string[], row: (string | number)[], into: Agg) {
  metrik.forEach((m, i) => {
    const a = (into[m] ||= [0, 0]);
    a[0] += Number(row[2 + i * 2]) || 0;
    a[1] += Number(row[3 + i * 2]) || 0;
  });
}

export default function AdminDasbor({ laporan, docs, layar }: { laporan: Laporan | null; docs: Doc[]; layar: Record<string, number> }) {
  const [periode, setPeriode] = useState<'7' | '30' | 'semua'>('30');
  const [urut, setUrut] = useState<{ k: string; arah: 1 | -1 }>({ k: 'baca', arah: -1 });
  const [buka, setBuka] = useState('');

  const olah = useMemo(() => {
    if (!laporan?.ok) return null;
    const { metrik, rows, total } = laporan;
    const today = hariIni();
    const harian = rows.map((r) => ({ o: ord(Number(r[0])), slug: String(r[1]), r }));
    const rentang = (dari: number, sampai: number, slug?: string) => {
      const a: Agg = {};
      for (const h of harian) if (h.o >= dari && h.o <= sampai && (!slug || h.slug === slug)) aggRow(metrik, h.r, a);
      return a;
    };
    const baca = (a: Agg) => BACA.reduce((t, m) => [t[0] + (a[m]?.[0] || 0), t[1] + (a[m]?.[1] || 0)], [0, 0]);
    const kartu = [
      { judul: 'Hari ini', n: 1, label: 'kemarin' },
      { judul: '7 hari', n: 7, label: '7 hari sebelumnya' },
      { judul: '30 hari', n: 30, label: '30 hari sebelumnya' },
    ].map((k) => {
      const now = baca(rentang(today - k.n + 1, today));
      const prev = baca(rentang(today - 2 * k.n + 1, today - k.n));
      return { ...k, total: now[0], unik: now[1], prev: prev[0], delta: prev[0] ? Math.round(((now[0] - prev[0]) / prev[0]) * 100) : null };
    });
    const perSurat = (slug: string, p: string): Agg => {
      if (p === 'semua') {
        const a: Agg = {};
        for (const r of total) if (r[1] === slug) aggRow(metrik, r, a);
        return a;
      }
      return rentang(today - Number(p) + 1, today, slug);
    };
    const minggu = docs
      .map((d) => ({ d, n: baca(perSurat(d.slug, '7'))[0] }))
      .filter((x) => x.n > 0)
      .sort((a, b) => b.n - a.n)
      .slice(0, 5);
    return { kartu, perSurat, minggu };
  }, [laporan, docs]);

  if (!laporan || !laporan.ok || !olah)
    return <p className="form-msg err">Dasbor pembaca belum bisa dimuat. {laporan?.error || 'Jembatan Google belum diperbarui (Code.gs versi lama).'}</p>;

  const baris = docs.map((d) => {
    const a = olah.perSurat(d.slug, periode);
    const so = a.so?.[0] || 0;
    return { d, ringkas: a.r?.[0] || 0, baca: a.b?.[0] || 0, tonton: a.t?.[0] || 0, dengar: a.d?.[0] || 0, story: so, selesai: so ? Math.round(((a.sl?.[0] || 0) / so) * 100) : -1, a };
  });
  const urutan = [...baris].sort((x: any, y: any) => (x[urut.k] - y[urut.k]) * urut.arah || x.d.number - y.d.number);
  const th = (k: string, t: string) => (
    <th onClick={() => setUrut((u) => ({ k, arah: u.k === k ? (-u.arah as 1 | -1) : -1 }))} style={{ cursor: 'pointer', whiteSpace: 'nowrap' }}>
      {t}
      {urut.k === k ? (urut.arah === 1 ? ' ▲' : ' ▼') : ''}
    </th>
  );
  const sel = baris.find((b) => b.d.slug === buka);

  return (
    <div className="dasbor">
      <div className="dasbor-kartu">
        {olah.kartu.map((k) => (
          <div key={k.judul} className="stat">
            <b>{angkaSingkat(k.total)}</b>
            <span>
              pembaca {k.judul.toLowerCase()} · {angkaSingkat(k.unik)} unik
            </span>
            <small className={k.delta === null ? '' : k.delta >= 0 ? 'naik' : 'turun'}>{k.delta === null ? `belum ada data ${k.label}` : `${k.delta >= 0 ? '▲' : '▼'} ${Math.abs(k.delta)}% dari ${k.label} (${angkaSingkat(k.prev)})`}</small>
          </div>
        ))}
      </div>
      <p className="dasbor-ket">Pembaca = Ringkas + Baca + Story dibuka. Unik = satu perangkat dihitung sekali per hari. Tanpa data pribadi.</p>

      <h3 className="dasbor-h">5 surat paling banyak dibaca minggu ini</h3>
      {olah.minggu.length ? (
        <ol className="dasbor-top">
          {olah.minggu.map((x) => (
            <li key={x.d.slug}>
              <a href={`/surat/${x.d.slug}`}>{x.d.name}</a> <span>{angkaSingkat(x.n)} kali dibuka</span>
            </li>
          ))}
        </ol>
      ) : (
        <p className="dasbor-ket">Belum ada data minggu ini.</p>
      )}

      <div className="dasbor-bar">
        <h3 className="dasbor-h">Per surat</h3>
        <div className="dasbor-per">
          {(['7', '30', 'semua'] as const).map((p) => (
            <button key={p} type="button" className={periode === p ? 'on' : ''} onClick={() => setPeriode(p)}>
              {p === 'semua' ? 'Semua' : `${p} hari`}
            </button>
          ))}
        </div>
      </div>
      <div className="dasbor-tabel">
        <table>
          <thead>
            <tr>
              <th>Surat</th>
              {th('ringkas', 'Ringkas')}
              {th('baca', 'Baca')}
              {th('tonton', 'Tonton')}
              {th('dengar', 'Dengarkan')}
              {th('story', 'Story')}
              {th('selesai', '% Story selesai')}
            </tr>
          </thead>
          <tbody>
            {urutan.map((b) => (
              <tr key={b.d.slug} className={buka === b.d.slug ? 'on' : ''} onClick={() => setBuka(buka === b.d.slug ? '' : b.d.slug)}>
                <td>
                  {b.d.number}. {b.d.name}
                </td>
                <td>{b.ringkas}</td>
                <td>{b.baca}</td>
                <td>{b.tonton}</td>
                <td>{b.dengar}</td>
                <td>{b.story}</td>
                <td>{b.selesai < 0 ? '-' : `${b.selesai}%`}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="dasbor-ket">Ketuk satu surat untuk melihat detail Story.</p>
      {laporan.awal?.length ? (
        <p className="dasbor-ket">
          Sumber angka awal: penghitung lama jembatan Google (dipulihkan {new Date(laporan.awal[0].waktu).toLocaleDateString('id-ID', { dateStyle: 'long' })}): baca {laporan.awal.reduce((t, x) => t + x.baca, 0)}, didengar {laporan.awal.reduce((t, x) => t + x.dengar, 0)}, ditonton {laporan.awal.reduce((t, x) => t + x.tonton, 0)} (semua surat). Angka ini sudah termasuk di pilihan "Semua", tidak ada di pilihan 7 dan 30 hari karena tidak punya tanggal. Cadangannya ada di tab "StatistikLama" pada Google Sheet.
        </p>
      ) : null}

      {sel ? <Detail b={sel} n={layar[sel.d.slug] || 8} /> : null}
    </div>
  );
}

function Detail({ b, n }: { b: any; n: number }) {
  const a: Agg = b.a;
  const layar = Array.from({ length: Math.min(n, 8) }, (_, i) => ({ i, n: a[`p${i}`]?.[0] || 0, u: a[`p${i}`]?.[1] || 0 }));
  const maks = Math.max(1, ...layar.map((l) => l.n));
  const nama = (i: number) => (i === 0 ? 'Esensi' : i === layar.length - 1 ? 'Penutup' : `Inspirasi ${i}`);
  const pct = (x: number, y: number) => (y ? `${Math.round((x / y) * 100)}%` : '-');
  return (
    <div className="dasbor-detail">
      <h3 className="dasbor-h">{b.d.name}: detail</h3>
      <ul className="dasbor-fakta">
        <li>Baca sampai akhir naskah: <b>{a.bs?.[0] || 0}</b> ({pct(a.bs?.[0] || 0, a.b?.[0] || 0)} dari yang membuka)</li>
        <li>Audio selesai didengar: <b>{a.ds?.[0] || 0}</b> ({pct(a.ds?.[0] || 0, a.d?.[0] || 0)} dari yang memutar)</li>
        <li>Story dibuka: <b>{a.so?.[0] || 0}</b> ({a.so?.[1] || 0} unik), sampai layar terakhir: <b>{a.sl?.[0] || 0}</b> ({pct(a.sl?.[0] || 0, a.so?.[0] || 0)})</li>
        <li>Klik "Baca ayatnya": <b>{a.ka?.[0] || 0}</b> · "Baca lengkap": <b>{a.kl?.[0] || 0}</b> · "Dengarkan": <b>{a.kd?.[0] || 0}</b> · "Bagikan": <b>{a.kb?.[0] || 0}</b></li>
      </ul>
      <small>Pembaca di tiap layar Story (titik berhenti terlihat dari batang yang menyusut)</small>
      <div className="dasbor-chart">
        {layar.map((l) => (
          <div key={l.i} className="dasbor-chart-baris">
            <span>
              {l.i + 1}. {nama(l.i)}
            </span>
            <i style={{ width: `${(l.n / maks) * 100}%` }} />
            <b>
              {l.n} <small>({l.u} unik)</small>
            </b>
          </div>
        ))}
      </div>
    </div>
  );
}
