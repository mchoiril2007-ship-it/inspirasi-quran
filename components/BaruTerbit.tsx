'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';

export type ItemBaru = { slug: string; number: number; name: string; arabic: string; tagline: string; addedAt: string };

const BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const WIB = 7 * 3600000;
const hariWIB = (t: number) => Math.floor((t + WIB) / 86400000);

/** "Hari ini" / "Kemarin" / "n hari lalu" (WIB); sebelum terpasang di perangkat: tanggal biasa. */
function kapan(iso: string, now: number | null): string {
  const t = Date.parse(iso);
  if (!Number.isFinite(t)) return '';
  const d = new Date(t + WIB);
  const tanggal = `${d.getUTCDate()} ${BULAN[d.getUTCMonth()]}`;
  if (now == null) return tanggal;
  const selisih = hariWIB(now) - hariWIB(t);
  if (selisih <= 0) return 'Hari ini';
  if (selisih === 1) return 'Kemarin';
  if (selisih < 7) return `${selisih} hari lalu`;
  return tanggal;
}

/** Bagian "Baru Terbit" di beranda (pilihan pemilik Des 2026, mockup Opsi A): 5 surat terakhir yang tayang. */
export default function BaruTerbit({ items }: { items: ItemBaru[] }) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => setNow(Date.now()), []);
  if (!items.length) return null;
  return (
    <section className="blok bt-blok" aria-labelledby="blok-baru">
      <p className="bt-label">BARU TERBIT</p>
      <h2 id="blok-baru" className="bt-judul">
        Yang baru tayang
        <br />
        <span>minggu ini.</span>
      </h2>
      <ul className="bt-daftar">
        {items.map((it, i) => (
          <li key={it.slug}>
            <Link href={`/surat/${it.slug}`} className="bt-baris">
              <span className="bt-arab" lang="ar">
                {it.arabic}
              </span>
              <span className="bt-teks">
                <span className="bt-nama">
                  {it.name}
                  {i === 0 ? <span className="bt-pil">BARU</span> : null}
                </span>
                <span className="bt-tag">{it.tagline}</span>
                <span className="bt-kapan">
                  {kapan(it.addedAt, now)} · Surat ke-{it.number}
                </span>
              </span>
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="#86868B" strokeWidth="2" aria-hidden="true">
                <path d="M6 3l5 5-5 5" />
              </svg>
            </Link>
          </li>
        ))}
      </ul>
      <a href="#daftar-surat" className="bt-semua">
        Lihat semua surat →
      </a>
    </section>
  );
}
