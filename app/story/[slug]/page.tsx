import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import Story from '@/components/Story';
import { getDocs, getSurah } from '@/lib/content';
import { ambilStory, urutanStory } from '@/lib/storyData';

export const revalidate = 60;
export const dynamicParams = true;

export function generateStaticParams() {
  return getDocs().map((d) => ({ slug: d.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const s = getSurah(slug);
  return { title: s ? `1 Menit Memahami Surat ${s.name}` : '1 Menit Memahami', alternates: { canonical: `/story/${slug}` } };
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const st = await ambilStory(slug);
  if (!st) notFound();
  const { urutan, nama } = await urutanStory();
  return <Story s={st} urutan={urutan} nama={nama} />;
}
