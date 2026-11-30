import type { Metadata } from 'next';
import BacaView from '@/components/BacaView';
import { getDoc } from '@/lib/content';
import { buatRingkas } from '@/lib/ringkas';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const doc = getDoc((await params).slug)!;
  const title = doc.tagline ? `${doc.title}: ${doc.tagline}` : doc.title;
  // Bila surat ini tidak punya ringkasan, naskah lengkap tampil di /surat/<slug>; /baca mengarah ke sana
  const url = buatRingkas(doc) ? `/surat/${doc.slug}/baca` : `/surat/${doc.slug}`;
  return {
    title: `${title} (naskah lengkap)`,
    description: doc.description,
    alternates: { canonical: url },
    openGraph: { title, description: doc.description, type: 'article', url },
  };
}

export default async function BacaPage({ params }: { params: Promise<{ slug: string }> }) {
  return <BacaView slug={(await params).slug} />;
}
