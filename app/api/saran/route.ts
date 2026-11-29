import { NextResponse } from 'next/server';
import { bridgeCall } from '@/lib/bridge';
import { cleanName, cleanText, deviceHash, limited } from '@/lib/comments';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const JENIS = ['Surat berikutnya', 'Tampilan', 'Isi', 'Lainnya'];

// Kirim saran. Saran tidak pernah ditampilkan ke publik, hanya di halaman admin.
export async function POST(req: Request) {
  let body: any;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'Permintaan tidak valid' }, { status: 400 });
  }
  // Perangkap bot: kolom tersembunyi terisi atau formulir terkirim terlalu cepat → pura-pura berhasil
  if (body.website || (typeof body.elapsed === 'number' && body.elapsed < 2000)) return NextResponse.json({ ok: true, ignored: true });
  const name = cleanName(body.name);
  const contact = cleanName(body.contact).slice(0, 100);
  const type = JENIS.includes(body.type) ? body.type : 'Lainnya';
  const text = cleanText(String(body.text ?? '').slice(0, 2000)).slice(0, 2000);
  if (!text) return NextResponse.json({ ok: false, error: 'Saran belum diisi' }, { status: 400 });
  const dev = 's:' + deviceHash(req);
  if (limited(dev)) return NextResponse.json({ ok: false, error: 'Terlalu cepat. Tunggu sebentar lalu kirim lagi.' }, { status: 429 });
  try {
    const r = await bridgeCall({ action: 'addSuggestion', name, contact, type, text, ipHash: dev }, true);
    if (!r.ok && /tidak dikenal/i.test(String(r.error))) throw new Error('jembatan belum diperbarui');
    if (!r.ok) return NextResponse.json({ ok: false, error: r.error || 'Saran gagal dikirim' }, { status: r.limited ? 429 : 400 });
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error('saran failed', e);
    return NextResponse.json({ ok: false, error: 'Maaf, saran belum bisa dikirim. Coba lagi beberapa saat lagi.' }, { status: 502 });
  }
}
