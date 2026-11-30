import type { Metadata } from 'next';
import BacaView from '@/components/BacaView';
import Ringkas from '@/components/Ringkas';
import { getDoc } from '@/lib/content';
import { buatRingkas } from '@/lib/ringkas';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const doc = getDoc((await params).slug)!;
  const title = doc.tagline ? `${doc.title}: ${doc.tagline}` : doc.title;
  return {
    title,
    description: doc.description,
    alternates: { canonical: `/surat/${doc.slug}` },
    openGraph: { title, description: doc.description, type: 'article', url: `/surat/${doc.slug}` },
  };
}

// /surat/<slug> menampilkan Ringkas bila ringkasannya tersedia; kalau tidak, naskah lengkap (Baca) seperti sebelumnya.
export default async function SuratPage({ params }: { params: Promise<{ slug: string }> }) {
  const doc = getDoc((await params).slug)!;
  const r = buatRingkas(doc);
  if (!r) return <BacaView slug={doc.slug} />;
  return <Ringkas r={r} slug={doc.slug} nama={doc.name} />;
}
