'use client';
// Status "sudah dilihat" Story disimpan di perangkat pengunjung (tanpa login). Bila penyimpanan gagal, urutan biasa dipakai.
// Dilihat = sudah sampai layar penutup, untuk versi isi (hash) yang sama. Dibuka sebagian tidak dihitung.

const KUNCI = 'qi-story-v2';
const URUTAN = 'qi-story-urutan';
const ARAH = 'qi-story-arah';

/** { slug: hash terakhir yang dilihat sampai habis }, atau null bila penyimpanan tak bisa dipakai. */
export function bacaDilihat(): Record<string, string> | null {
  try {
    const raw = localStorage.getItem(KUNCI);
    if (!raw) return {};
    const o = JSON.parse(raw);
    return o && typeof o === 'object' && !Array.isArray(o) ? o : {};
  } catch {
    return null;
  }
}

export function tandaiSelesai(slug: string, hash: string) {
  if (slug.startsWith('pratinjau--')) return;
  try {
    const o = bacaDilihat() || {};
    if (o[slug] === hash) return;
    o[slug] = hash;
    localStorage.setItem(KUNCI, JSON.stringify(o));
  } catch {}
}

/** Urutan baris yang sedang tampil di halaman depan; dibaca Story supaya "surat berikutnya" mengikutinya. */
export function simpanUrutan(slugs: string[]) {
  try {
    sessionStorage.setItem(URUTAN, JSON.stringify(slugs));
  } catch {}
}

export function bacaUrutan(): string[] | null {
  try {
    const a = JSON.parse(sessionStorage.getItem(URUTAN) || 'null');
    return Array.isArray(a) ? a.filter((x) => typeof x === 'string') : null;
  } catch {
    return null;
  }
}

/** Arah perpindahan antarsurat: 'maju' | 'mundur' (mundur = mulai dari layar terakhir). */
export function setArah(a: 'maju' | 'mundur' | '') {
  try {
    if (a) sessionStorage.setItem(ARAH, a);
    else sessionStorage.removeItem(ARAH);
  } catch {}
}
export function ambilArah(): 'maju' | 'mundur' | '' {
  try {
    const a = sessionStorage.getItem(ARAH);
    sessionStorage.removeItem(ARAH);
    return a === 'maju' || a === 'mundur' ? a : '';
  } catch {
    return '';
  }
}

/** Urutkan: yang belum dilihat dulu (terbaru di depan), yang sudah dilihat ke ujung kanan (juga terbaru dulu). Bila semua sudah dilihat, urutan biasa. */
export function urutkanStory<T extends { slug: string; hash: string }>(items: T[], dilihat: Record<string, string> | null): T[] {
  if (!dilihat) return items;
  const sudah = (x: T) => dilihat[x.slug] === x.hash;
  const belum = items.filter((x) => !sudah(x));
  if (!belum.length) return items;
  return [...belum, ...items.filter(sudah)];
}
