import { NextResponse } from 'next/server';
import crypto from 'node:crypto';
import { bridgeCall } from '@/lib/bridge';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const same = (a: string, b: string) => crypto.timingSafeEqual(crypto.createHash('sha256').update(a).digest(), crypto.createHash('sha256').update(b).digest());

// Setujui atau batalkan pelafalan nama surat berbahasa Arab (hanya admin)
export async function POST(req: Request) {
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected) return NextResponse.json({ ok: false, error: 'ADMIN_PASSWORD belum diatur di Vercel' }, { status: 503 });
  const { password, number, approved } = await req.json().catch(() => ({}));
  if (typeof password !== 'string' || !same(password, expected)) return NextResponse.json({ ok: false, error: 'Kata sandi salah' }, { status: 401 });
  const n = Number(number);
  if (!Number.isInteger(n) || n < 1 || n > 114) return NextResponse.json({ ok: false, error: 'Nomor surat tidak valid' }, { status: 400 });
  try {
    const r = await bridgeCall({ action: 'namaSuratSet', number: String(n), approved: approved ? 'true' : 'false' }, true);
    if (!r.ok) throw new Error(r.error);
    return NextResponse.json({ ok: true });
  } catch (e: any) {
    const lama = /tidak dikenal/i.test(e.message || '');
    return NextResponse.json({ ok: false, error: lama ? 'Jembatan Google belum diperbarui (kode Apps Script versi lama). Perbarui dulu, lalu coba lagi.' : e.message || 'Gagal menyimpan' }, { status: 502 });
  }
}
