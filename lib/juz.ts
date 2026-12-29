// Juz tempat setiap surat DIMULAI (mushaf Madinah), diurutkan menurut nomor surat 1–114.
// Surat yang membentang di beberapa juz (mis. Al-Baqarah) masuk ke juz tempat ayat 1-nya berada.
const START: Record<number, number> = {
  1: 1, 2: 1, 3: 3, 4: 4, 5: 6, 6: 7, 7: 8, 8: 9, 9: 10, 10: 11, 11: 11, 12: 12, 13: 13, 14: 13, 15: 14, 16: 14, 17: 15, 18: 15, 19: 16, 20: 16,
  21: 17, 22: 17, 23: 18, 24: 18, 25: 18, 26: 19, 27: 19, 28: 20, 29: 20, 30: 21, 31: 21, 32: 21, 33: 21, 34: 22, 35: 22, 36: 22, 37: 23, 38: 23, 39: 23,
  40: 24, 41: 24, 42: 25, 43: 25, 44: 25, 45: 25, 46: 26, 47: 26, 48: 26, 49: 26, 50: 26, 51: 26, 52: 27, 53: 27, 54: 27, 55: 27, 56: 27, 57: 27,
};

export function juzOf(surahNumber: number): number {
  if (surahNumber >= 78) return 30;
  if (surahNumber >= 67) return 29;
  if (surahNumber >= 58) return 28;
  return START[surahNumber] ?? 30;
}

// Juz tempat surat BERAKHIR, hanya untuk surat yang membentang lebih dari satu juz (mushaf Madinah).
const END: Record<number, number> = {
  2: 3, 3: 4, 4: 6, 5: 7, 6: 8, 7: 9, 8: 10, 9: 11, 11: 12, 12: 13, 18: 16, 25: 19, 27: 20, 29: 21, 33: 22, 36: 23, 39: 24, 41: 25, 51: 27,
};

/** Semua juz yang dilewati sebuah surat, mis. Al-Baqarah = [1, 2, 3]. Dipakai untuk menu juz dan tanda "Lengkap". */
export function juzSpan(surahNumber: number): number[] {
  const a = juzOf(surahNumber);
  const b = END[surahNumber] ?? a;
  return Array.from({ length: b - a + 1 }, (_, i) => a + i);
}

/** Kelompokkan daftar surat per juz (hanya juz yang punya surat), urut dari juz terkecil. */
export function groupByJuz<T extends { number: number }>(items: T[]): { juz: number; items: T[] }[] {
  const map = new Map<number, T[]>();
  for (const it of [...items].sort((a, b) => a.number - b.number)) {
    const j = juzOf(it.number);
    map.set(j, [...(map.get(j) || []), it]);
  }
  return [...map.entries()].sort((a, b) => a[0] - b[0]).map(([juz, list]) => ({ juz, items: list }));
}
