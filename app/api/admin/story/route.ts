import { NextResponse } from 'next/server';
import crypto from 'node:crypto';
import { bridgeCall } from '@/lib/bridge';
import { getStorySetuju, semuaStory } from '@/lib/storyData';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const same = (a: string, b: string) => crypto.timingSafeEqual(crypto.createHash('sha256').update(a).digest(), crypto.createHash('sha256').update(b).digest());

// Setujui Story draf (hanya admin). Persetujuan berlaku untuk materi (hash) yang sedang tampil; bila materi berubah, perlu disetujui lagi.
export async function POST(req: Request) {
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected) return NextResponse.json({ ok: false, error: 'ADMIN_PASSWORD belum diatur di Vercel' }, { status: 503 });
  const { password, slug, hash } = await req.json().catch(() => ({}));
  if (typeof password !== 'string' || !same(password, expected)) return NextResponse.json({ ok: false, error: 'Kata sandi salah' }, { status: 401 });
  const st = semuaStory(await getStorySetuju(true)).find((x) => x.slug === slug);
  if (!st) return NextResponse.json({ ok: false, error: 'Surat tidak ditemukan' }, { status: 404 });
  if (st.hash !== hash) return NextResponse.json({ ok: false, error: 'Materi surat ini baru saja berubah. Muat ulang halaman admin lalu periksa lagi.' }, { status: 409 });
  try {
    const r = await bridgeCall({ action: 'storySetuju', slug: st.slug, hash: st.hash }, true);
    if (!r.ok) throw new Error(r.error);
    return NextResponse.json({ ok: true });
  } catch (e: any) {
    const lama = /tidak dikenal/i.test(e.message || '');
    return NextResponse.json({ ok: false, error: lama ? 'Jembatan Google belum diperbarui (kode Apps Script versi lama). Perbarui dulu, lalu coba lagi.' : e.message || 'Gagal menyimpan' }, { status: 502 });
  }
}
