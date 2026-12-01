import { getDocs, getSurah } from './content';
import { buatStory } from './story';
import pilihan from '../content/story-penjelasan.json';

const tangan = (slug: string) => ((pilihan as Record<string, any>)[slug] || {}) as Record<string, string[]>;

export function ambilStory(slug: string) {
  const docs = getDocs();
  const doc = docs.find((d) => d.slug === slug);
  const s = getSurah(slug);
  if (!doc || !s) return null;
  const i = docs.findIndex((d) => d.slug === slug);
  const sesudah = docs.slice(i + 1).find((d) => buatStory(d, infoOf(d.slug), null, tangan(d.slug))) || null;
  return buatStory(doc, infoOf(slug), sesudah ? { slug: sesudah.slug, nama: getSurah(sesudah.slug)?.name || sesudah.name } : null, tangan(slug));
}
function infoOf(slug: string) {
  const s = getSurah(slug)!;
  return { arab: s.arabic, arti: s.meaning, ayat: s.ayat, nama: s.name };
}
