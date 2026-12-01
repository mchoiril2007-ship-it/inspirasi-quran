import { NextResponse } from 'next/server';
import crypto from 'node:crypto';
import { bridgeCall } from '@/lib/bridge';
import { rapikanBeranda } from '@/lib/beranda';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const same = (a: string, b: string) => crypto.timingSafeEqual(crypto.createHash('sha256').update(a).digest(), crypto.createHash('sha256').update(b).digest());

// Simpan isi blok halaman depan (hanya admin)
export async function POST(req: Request) {
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected) return NextResponse.json({ ok: false, error: 'ADMIN_PASSWORD belum diatur di Vercel' }, { status: 503 });
  const { password, data } = await req.json().catch(() => ({}));
  if (typeof password !== 'string' || !same(password, expected)) return NextResponse.json({ ok: false, error: 'Kata sandi salah' }, { status: 401 });
  const bersih = rapikanBeranda(data);
  try {
    const r = await bridgeCall({ action: 'berandaSet', data: bersih as any }, true);
    if (!r.ok) throw new Error(r.error);
    return NextResponse.json({ ok: true, data: bersih });
  } catch (e: any) {
    const lama = /tidak dikenal/i.test(e.message || '');
    return NextResponse.json({ ok: false, error: lama ? 'Jembatan Google belum diperbarui (kode Apps Script versi lama). Perbarui dulu, lalu coba lagi.' : e.message || 'Gagal menyimpan' }, { status: 502 });
  }
}
