import { SuratSearch } from '@/components/Client';
import BerandaBlok from '@/components/Beranda';
import { getBeranda } from '@/lib/beranda';
import { juzOf } from '@/lib/juz';
import { getAudio, getDocs, getSurah, getVideos } from '@/lib/content';

export const revalidate = 60;

export default async function Home() {
  const beranda = await getBeranda();
  const items = getDocs().map((d) => {
    const s = getSurah(d.slug)!;
    return {
      slug: d.slug,
      number: d.number,
      juz: juzOf(d.number),
      name: s.name,
      arabic: s.arabic,
      meaning: s.meaning,
      ayat: s.ayat,
      place: s.place,
      tagline: d.tagline,
      aliases: s.aliases,
      hasVideo: getVideos(d.slug).length > 0,
      hasAudio: !!getAudio(d.slug),
    };
  });
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'Quran Inspiration',
    description: "Untuk hati yang rindu memahami Al-Qur'an.",
    inLanguage: 'id',
  };
  return (
    <>
      <BerandaBlok items={items.map((i) => ({ slug: i.slug, number: i.number, juz: i.juz, name: i.name, arabic: i.arabic, tagline: i.tagline, hasVideo: i.hasVideo }))} b={beranda} />
      <SuratSearch items={items} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
    </>
  );
}
