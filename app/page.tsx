import { SuratSearch } from '@/components/Client';
import BerandaBlok from '@/components/Beranda';
import { getBeranda } from '@/lib/beranda';
import { ditambahkan, isBaru } from '@/lib/baru';
import Tentang from '@/components/Tentang';
import LanjutKartu from '@/components/LanjutKartu';
import StoryRail from '@/components/StoryRail';
import { getStorySetuju, semuaStory } from '@/lib/storyData';
import VideoTerbaru from '@/components/VideoTerbaru';
import { juzOf } from '@/lib/juz';
import { kartuPeta } from '@/lib/petaBeranda';
import { getAudio, getDocs, getSurah, getVideos, getVideosData } from '@/lib/content';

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
      addedAt: ditambahkan(d.slug),
      baru: isBaru(d.slug),
    };
  });
  const tayangStory = new Set(semuaStory(await getStorySetuju()).filter((x) => x.tayang).map((x) => x.slug));
  const hashStory = new Map(semuaStory(await getStorySetuju()).filter((x) => x.tayang).map((x) => [x.slug, x.hash]));
  // urutan dasar: surat terbaru di depan (urutan "belum dilihat/sudah dilihat" diatur di perangkat pengunjung)
  const storyItems = [...items]
    .filter((i) => hashStory.has(i.slug))
    .sort((a, b) => (b.addedAt || '').localeCompare(a.addedAt || '') || b.number - a.number)
    .map((i) => ({ slug: i.slug, name: i.name, arabic: i.arabic, hash: hashStory.get(i.slug)! }));
  const vd = getVideosData();
  const semuaVideo = [
    ...Object.entries(vd.bySurah || {}).flatMap(([slug, list]) => list.map((v) => ({ ...v, slug }))),
    ...(vd.unmatched || []).map((v) => ({ ...v, slug: '' })),
  ]
    .sort((a, b) => (b.publishedAt || '').localeCompare(a.publishedAt || ''))
    .slice(0, 10)
    .map((v) => ({ id: v.id, title: v.title, slug: v.slug, surat: v.slug ? getSurah(v.slug)?.name || '' : '' }));
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'Quran Inspiration',
    description: "Untuk hati yang rindu memahami Al-Qur'an.",
    inLanguage: 'id',
  };
  return (
    <>
      <BerandaBlok atas={<><StoryRail items={storyItems} /><LanjutKartu slugAda={items.map((i) => i.slug)} /></>} items={items.map((i) => ({ slug: i.slug, number: i.number, juz: i.juz, name: i.name, arabic: i.arabic, tagline: i.tagline, hasVideo: i.hasVideo, addedAt: i.addedAt }))} b={beranda} peta={kartuPeta(getDocs())} daftar={<SuratSearch items={items} />} />
      <VideoTerbaru videos={semuaVideo} />
      <Tentang />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
    </>
  );
}
