import { NextResponse } from 'next/server';
import crypto from 'node:crypto';
import { bridgeCall } from '@/lib/bridge';
import { bacaKeputusan, daftarPratinjau, jalankanSinkron } from '@/lib/pratinjau';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const same = (a: string, b: string) => crypto.timingSafeEqual(crypto.createHash('sha256').update(a).digest(), crypto.createHash('sha256').update(b).digest());

// Keputusan atas surat di Pratinjau (hanya admin): info | terbitkan | tahan | catatan
export async function POST(req: Request) {
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected) return NextResponse.json({ ok: false, error: 'ADMIN_PASSWORD belum diatur di Vercel' }, { status: 503 });
  const { password, slug, aksi, versi, catatan } = await req.json().catch(() => ({}));
  if (typeof password !== 'string' || !same(password, expected)) return NextResponse.json({ ok: false, error: 'Kata sandi salah' }, { status: 401 });
  const k = await bacaKeputusan();
  const item = daftarPratinjau(k).find((x) => x.slug === slug);
  if (!item) return NextResponse.json({ ok: false, error: 'Surat ini tidak ada di Pratinjau (mungkin sudah terbit).' }, { status: 404 });
  if (aksi === 'info') return NextResponse.json({ ok: true, catatan: item.catatan, status: item.label });
  if (!['terbitkan', 'tahan', 'catatan'].includes(aksi)) return NextResponse.json({ ok: false, error: 'Aksi tidak dikenal' }, { status: 400 });
  if (aksi !== 'catatan' && versi !== item.versi) return NextResponse.json({ ok: false, error: 'Naskah ini baru saja berubah di Drive. Muat ulang halaman, periksa versi terbaru, lalu putuskan lagi.' }, { status: 409 });
  try {
    const r = await bridgeCall({ action: 'pratinjauSet', slug: item.slug, aksi, versi: item.versi, catatan: String(catatan || '').slice(0, 500) }, true);
    if (!r.ok) throw new Error(r.error);
  } catch (e: any) {
    const lama = /tidak dikenal/i.test(e.message || '');
    return NextResponse.json({ ok: false, error: lama ? 'Jembatan Google belum diperbarui (kode Apps Script versi lama). Perbarui dulu, lalu coba lagi.' : e.message || 'Gagal menyimpan' }, { status: 502 });
  }
  if (aksi === 'terbitkan') {
    const langsung = await jalankanSinkron();
    return NextResponse.json({ ok: true, status: 'Diterbitkan, menunggu sinkron', pesan: langsung ? 'Diterbitkan. Sinkron dijalankan sekarang; surat tayang dalam beberapa menit.' : 'Diterbitkan. Surat tayang pada sinkron otomatis berikutnya (dua kali sehari, ±04.41 dan ±16.41 WIB). Mau lebih cepat? Jalankan "Sinkron otomatis" di tab Actions GitHub.' });
  }
  if (aksi === 'tahan') return NextResponse.json({ ok: true, status: 'Ditahan', pesan: 'Ditahan. Surat tidak akan terbit sampai Bapak menekan Terbitkan.' });
  return NextResponse.json({ ok: true, pesan: 'Catatan tersimpan.' });
}
