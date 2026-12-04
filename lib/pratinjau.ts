import { bridgeCall, bridgeConfig } from './bridge';
import { getPratinjauDocs, getSurah, getAudio, getDocs, AWALAN_PRATINJAU } from './content';
import status from '../content/pratinjau-status.json';

export type KeputusanBridge = { setuju: Record<string, string>; tahan: Record<string, string>; catatan: Record<string, string> };
export type ItemPratinjau = {
  slug: string;
  name: string;
  number: number;
  masuk: string;
  versi: string;
  baruSurat: boolean;
  audio: 'siap' | 'dibuat';
  keputusan: 'menunggu' | 'ditahan' | 'diterbitkan';
  label: string;
  catatan: string;
  tautan: string;
};

export async function bacaKeputusan(): Promise<KeputusanBridge & { error?: string }> {
  const kosong = { setuju: {}, tahan: {}, catatan: {} };
  if (!bridgeConfig()) return { ...kosong, error: 'Jembatan Google belum diatur' };
  try {
    const r = await bridgeCall({ action: 'pratinjauList' });
    if (!r.ok) throw new Error(r.error);
    return { setuju: r.setuju || {}, tahan: r.tahan || {}, catatan: r.catatan || {} };
  } catch (e: any) {
    return { ...kosong, error: /tidak dikenal/i.test(e.message || '') ? 'Code.gs di Apps Script masih versi lama; perbarui dulu.' : e.message };
  }
}

export function daftarPratinjau(k: KeputusanBridge): ItemPratinjau[] {
  const st = status as Record<string, { masuk: string; versi: string }>;
  const live = new Set(getDocs().map((d) => d.slug));
  return getPratinjauDocs().map((d) => {
    const versi = d.source?.modifiedTime || '';
    const sr = getSurah(d.slug);
    const keputusan = k.setuju[d.slug] === versi ? 'diterbitkan' : k.tahan[d.slug] === versi ? 'ditahan' : 'menunggu';
    return {
      slug: d.slug,
      name: sr?.name || d.name,
      number: d.number,
      masuk: st[d.slug]?.masuk || d.source?.updatedAt || '',
      versi,
      baruSurat: !live.has(d.slug),
      audio: getAudio(AWALAN_PRATINJAU + d.slug) ? 'siap' : 'dibuat',
      keputusan,
      label: keputusan === 'diterbitkan' ? 'Diterbitkan, menunggu sinkron (±04.41 / ±16.41 WIB)' : keputusan === 'ditahan' ? 'Ditahan' : 'Menunggu keputusan',
      catatan: k.catatan[d.slug] || '',
      tautan: `/surat/${AWALAN_PRATINJAU}${d.slug}`,
    };
  });
}

/** Opsional: bila GH_DISPATCH_TOKEN diatur di Vercel, jalankan sinkron sekarang supaya surat langsung tayang. */
export async function jalankanSinkron(): Promise<boolean> {
  const token = process.env.GH_DISPATCH_TOKEN;
  const owner = process.env.VERCEL_GIT_REPO_OWNER;
  const repo = process.env.VERCEL_GIT_REPO_SLUG;
  if (!token || !owner || !repo) return false;
  try {
    const r = await fetch(`https://api.github.com/repos/${owner}/${repo}/actions/workflows/sync.yml/dispatches`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json', 'Content-Type': 'application/json' },
      body: JSON.stringify({ ref: 'main' }),
    });
    return r.status === 204;
  } catch {
    return false;
  }
}
