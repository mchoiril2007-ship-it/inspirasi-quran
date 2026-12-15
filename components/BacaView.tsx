import Article from '@/components/Article';
import { ReadingProgress } from '@/components/Client';
import ReadAlong from '@/components/ReadAlong';
import LanjutCatat from '@/components/LanjutCatat';
import { TrackAkhirBaca, TrackView } from '@/components/Stats';
import { getAudio, getDoc, getSurah, SITE_URL } from '@/lib/content';

// Isi tab Baca: naskah lengkap, ReadAlong, daftar isi, JSON-LD, penghitung "dibaca".
export default function BacaView({ slug }: { slug: string }) {
  const doc = getDoc(slug)!;
  const toc = doc.blocks.filter((b) => b.type === 'h2') as { text: string; id: string }[];
  const audio = getAudio(doc.slug);
  const s = getSurah(doc.slug)!;
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: doc.title,
    description: doc.description,
    inLanguage: 'id',
    author: { '@type': 'Person', name: 'M. Choiril Alam' },
    publisher: { '@type': 'Organization', name: 'Quran Inspiration' },
    mainEntityOfPage: `${SITE_URL}/surat/${doc.slug}`,
    dateModified: doc.source?.updatedAt,
  };
  return (
    <div className="read">
      <ReadingProgress />
      <TrackView slug={doc.slug} kind="baca" />
      <LanjutCatat slug={doc.slug} nama={s.name} />
      {audio?.marks?.length ? (
        <ReadAlong
          track={{ slug: doc.slug, src: `/api/audio/${doc.slug}?v=${audio.hash}`, direct: `${audio.url}?v=${audio.hash}`, title: doc.title, arabic: s.arabic, duration: audio.duration, chapters: audio.chapters || [] }}
          marks={audio.marks}
        />
      ) : null}
      {toc.length > 2 ? (
        <details className="toc" style={{ marginTop: 24 }}>
          <summary>Daftar isi</summary>
          <ol>
            {toc.map((t) => (
              <li key={t.id}>
                <a href={`#${t.id}`}>{t.text}</a>
              </li>
            ))}
          </ol>
        </details>
      ) : null}
      <Article blocks={doc.blocks} />
      <TrackAkhirBaca slug={doc.slug} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
    </div>
  );
}
