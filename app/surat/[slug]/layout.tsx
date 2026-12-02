import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Tabs } from '@/components/Client';
import { SuratStats } from '@/components/Stats';
import { ShareButton } from '@/components/Share';
import Comments from '@/components/Comments';
import type { Metadata } from 'next';
import PratinjauBar from '@/components/PratinjauBar';
import { AWALAN_PRATINJAU, getDoc, getDocs, getPratinjauDocs, getSurah, isPratinjau, slugAsli } from '@/lib/content';
import { buatRingkas } from '@/lib/ringkas';
import { ambilStory } from '@/lib/storyData';

export const dynamicParams = false;
export const revalidate = 300;
export function generateStaticParams() {
  return [...getDocs().map((d) => ({ slug: d.slug })), ...getPratinjauDocs().map((d) => ({ slug: AWALAN_PRATINJAU + d.slug }))];
}

// Pratinjau tidak boleh masuk mesin pencari
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  return isPratinjau(slug) ? { robots: { index: false, follow: false } } : {};
}

export default async function SuratLayout({ children, params }: { children: React.ReactNode; params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const doc = getDoc(slug);
  const s = getSurah(slug);
  if (!doc || !s) notFound();
  const pratinjau = isPratinjau(slug);
  const all = getDocs();
  const i = pratinjau ? -1 : all.findIndex((d) => d.slug === slug);
  const prevDoc = i > 0 ? all[i - 1] : null;
  const nextDoc = i >= 0 && i < all.length - 1 ? all[i + 1] : null;
  const prev = prevDoc ? getSurah(prevDoc.slug) : null;
  const next = nextDoc ? getSurah(nextDoc.slug) : null;
  return (
    <>
      {pratinjau ? <PratinjauBar slug={slugAsli(slug)} versi={doc.source?.modifiedTime || ''} baruSurat={!getDocs().some((d) => d.slug === slugAsli(slug))} /> : null}
      <header className="surat-head wrap">
        <div className="eyebrow">Surat ke-{s.number}</div>
        <div className="surat-title-row">
          <h1>
            <span className="sr-only">Inspirasi Quran Surat </span>
            {s.name.replace(/-/g, '\u2011')}
          </h1>
          <ShareButton
            className="share-btn"
            label={`Bagikan Surat ${s.name}`}
            data={{ title: `Inspirasi Quran Surat ${s.name}`, text: `Inspirasi Quran Surat ${s.name}${doc.tagline ? ' — ' + doc.tagline : ''}`, path: `/surat/${slug}` }}
          />
        </div>
        <p className="surat-meaning">{s.meaning}</p>
        <p className="surat-ar" lang="ar" dir="rtl">
          {s.arabic}
        </p>
        {doc.tagline ? <p className="tagline">{doc.tagline}</p> : null}
        <p className="meta">
          {s.ayat} ayat · {s.place}
        </p>
        {pratinjau ? null : <SuratStats slug={slug} />}
        {(await ambilStory(slug)) ? (
          <p className="story-masuk">
            <Link href={`/story/${slug}`} className="story-masuk-tombol">
              1 Menit Memahami ›
            </Link>
          </p>
        ) : null}
      </header>
      <Tabs slug={slug} ringkas={!!buatRingkas(doc)} />
      {children}
      {pratinjau ? null : <Comments slug={slug} />}
      <nav className="surat-pager read" aria-label="Surat lain">
        {prev ? (
          <Link href={`/surat/${prev.slug}`} className="pager-prev">
            <span className="pager-dir">‹ Surat sebelumnya</span>
            <span className="pager-name">{prev.name}</span>
          </Link>
        ) : (
          <span />
        )}
        {next ? (
          <Link href={`/surat/${next.slug}`} className="pager-next">
            <span className="pager-dir">Surat berikutnya ›</span>
            <span className="pager-name">{next.name}</span>
          </Link>
        ) : (
          <span />
        )}
      </nav>
    </>
  );
}
