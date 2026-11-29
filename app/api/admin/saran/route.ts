import { NextResponse } from 'next/server';
import crypto from 'node:crypto';
import { bridgeCall } from '@/lib/bridge';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const same = (a: string, b: string) => crypto.timingSafeEqual(crypto.createHash('sha256').update(a).digest(), crypto.createHash('sha256').update(b).digest());
const STATUS = ['Baru', 'Sudah dibaca', 'Sudah ditanggapi'];

// Ubah status atau hapus satu saran (hanya admin)
export async function POST(req: Request) {
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected) return NextResponse.json({ ok: false, error: 'ADMIN_PASSWORD belum diatur di Vercel' }, { status: 503 });
  const { password, id, op, status } = await req.json().catch(() => ({}));
  if (typeof password !== 'string' || !same(password, expected)) return NextResponse.json({ ok: false, error: 'Kata sandi salah' }, { status: 401 });
  if (typeof id !== 'string' || !/^[a-f0-9-]{36}$/.test(id)) return NextResponse.json({ ok: false, error: 'ID tidak valid' }, { status: 400 });
  try {
    let r;
    if (op === 'delete') r = await bridgeCall({ action: 'deleteSuggestion', id }, true);
    else if (op === 'status' && STATUS.includes(status)) r = await bridgeCall({ action: 'setSuggestionStatus', id, status }, true);
    else return NextResponse.json({ ok: false, error: 'Permintaan tidak valid' }, { status: 400 });
    if (!r.ok) throw new Error(r.error);
    return NextResponse.json({ ok: true });
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: e.message || 'Gagal menyimpan' }, { status: 502 });
  }
}
