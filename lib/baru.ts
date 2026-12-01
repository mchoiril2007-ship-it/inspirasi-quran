import tambah from '../content/ditambahkan.json';

export const HARI_BARU = 14;

/** Waktu (ISO) surat pertama kali tayang; kosong bila tidak tercatat. */
export function ditambahkan(slug: string): string {
  const v = (tambah as Record<string, string>)[slug];
  return typeof v === 'string' ? v : '';
}

export function isBaru(slug: string, now = Date.now()): boolean {
  const t = Date.parse(ditambahkan(slug));
  return Number.isFinite(t) && now - t >= 0 && now - t < HARI_BARU * 86400000;
}
