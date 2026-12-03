import type { MetadataRoute } from 'next';
import { getDocs, SITE_URL } from '@/lib/content';
import { buatRingkas } from '@/lib/ringkas';

export default function sitemap(): MetadataRoute.Sitemap {
  const docs = getDocs();
  return [
    { url: SITE_URL, changeFrequency: 'weekly', priority: 1 },
    { url: `${SITE_URL}/peta`, changeFrequency: 'weekly', priority: 0.8 },
    ...docs.flatMap((d) => {
      const lastModified = d.source?.updatedAt ? new Date(d.source.updatedAt) : undefined;
      return [
        { url: `${SITE_URL}/surat/${d.slug}`, lastModified, priority: 0.9 },
        ...(buatRingkas(d) ? [{ url: `${SITE_URL}/surat/${d.slug}/baca`, lastModified, priority: 0.8 }] : []),
        { url: `${SITE_URL}/surat/${d.slug}/tonton`, lastModified, priority: 0.6 },
        { url: `${SITE_URL}/surat/${d.slug}/dengarkan`, lastModified, priority: 0.6 },
      ];
    }),
  ];
}
