// "Lanjutkan membaca": posisi baca terakhir disimpan di perangkat pengunjung (tanpa data pribadi).
export type Lanjut = { slug: string; nama: string; b: number; bagian: string; t: number };
const KUNCI = 'qi-lanjut';

export function bacaLanjut(): Lanjut | null {
  try {
    const v = JSON.parse(localStorage.getItem(KUNCI) || 'null');
    return v && typeof v.slug === 'string' && typeof v.b === 'number' ? v : null;
  } catch {
    return null;
  }
}
export function simpanLanjut(v: Lanjut) {
  try {
    localStorage.setItem(KUNCI, JSON.stringify(v));
  } catch {}
}
export function hapusLanjut() {
  try {
    localStorage.removeItem(KUNCI);
  } catch {}
}
