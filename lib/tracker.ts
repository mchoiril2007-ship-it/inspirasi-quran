'use client';
// Pelacak pembaca tanpa data pribadi. Tidak ada ID perangkat yang dikirim: perangkat hanya mengingat, di dalam dirinya sendiri,
// metrik apa yang sudah dicatat hari ini, lalu menandai kiriman pertama hari itu sebagai "unik".

export type Metrik = 'r' | 'b' | 'bs' | 't' | 'd' | 'ds' | 'so' | 'sl' | 'sp' | 'ka' | 'kl' | 'kd' | 'kb';
const KUNCI = 'qi-trk';

const hariIni = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Jakarta' });

function unikHariIni(kunci: string): boolean {
  try {
    const d = hariIni();
    const raw = JSON.parse(localStorage.getItem(KUNCI) || 'null');
    const data: { d: string; k: string[] } = raw && raw.d === d && Array.isArray(raw.k) ? raw : { d, k: [] };
    if (data.k.includes(kunci)) return false;
    data.k.push(kunci);
    localStorage.setItem(KUNCI, JSON.stringify(data));
    return true;
  } catch {
    return false; // tanpa penyimpanan: hitung sebagai total saja
  }
}

/** Catat satu kejadian. `p` = nomor layar (0 dst.) untuk metrik 'sp'. */
export function track(slug: string, m: Metrik, p?: number) {
  if (slug.startsWith('pratinjau--')) return; // pratinjau tidak dihitung
  try {
    const u = unikHariIni(`${slug}:${m}${p !== undefined ? ':' + p : ''}`);
    fetch('/api/track', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ slug, m, u, p }), keepalive: true }).catch(() => {});
  } catch {}
}
