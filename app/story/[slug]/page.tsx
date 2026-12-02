import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import Story from '@/components/Story';
import { AWALAN_PRATINJAU, getDocs, getPratinjauDocs, getSurah, isPratinjau, slugAsli } from '@/lib/content';
import { ambilStory, urutanStory } from '@/lib/storyData';

export const revalidate = 60;
export const dynamicParams = true;

export function generateStaticParams() {
  return [...getDocs().map((d) => ({ slug: d.slug })), ...getPratinjauDocs().map((d) => ({ slug: AWALAN_PRATINJAU + d.slug }))];
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const s = getSurah(slug);
  if (isPratinjau(slug)) return { title: `Pratinjau Story ${s?.name || ''}`, robots: { index: false, follow: false } };
  return { title: s ? `1 Menit Memahami Surat ${s.name}` : '1 Menit Memahami', alternates: { canonical: `/story/${slug}` } };
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const st = await ambilStory(slug);
  if (!st) notFound();
  const { urutan, nama } = await urutanStory(slug);
  return <Story s={st} urutan={urutan} nama={nama} />;
}
