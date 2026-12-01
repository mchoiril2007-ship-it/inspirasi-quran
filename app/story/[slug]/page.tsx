import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import Story from '@/components/Story';
import { getDoc, getDocs, getSurah } from '@/lib/content';
import { ambilStory } from '@/lib/storyData';

export const dynamicParams = false;

export function generateStaticParams() {
  return getDocs()
    .filter((d) => ambilStory(d.slug))
    .map((d) => ({ slug: d.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const d = getDoc(slug);
  return { title: d ? `1 Menit Memahami Surat ${getSurah(slug)?.name}` : '1 Menit Memahami', alternates: { canonical: `/story/${slug}` } };
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const st = ambilStory(slug);
  if (!st) notFound();
  return <Story s={st} />;
}
