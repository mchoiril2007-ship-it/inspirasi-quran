import { NextResponse } from 'next/server';
import { bridgeCall, bridgeConfig } from '@/lib/bridge';
import { getDocs } from '@/lib/content';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const METRIK = ['r', 'b', 'bs', 't', 'd', 'ds', 'so', 'sl', 'sp', 'ka', 'kl', 'kd', 'kb'];

// Catat satu kejadian pembaca (tanpa data pribadi: hanya surat, jenis kejadian, dan penanda unik-hari-ini)
export async function POST(req: Request) {
  const { slug, m, u, p } = await req.json().catch(() => ({}));
  if (!METRIK.includes(m) || !getDocs().some((d) => d.slug === slug)) return NextResponse.json({ ok: false }, { status: 400 });
  if (m === 'sp' && !(Number.isInteger(p) && p >= 0 && p <= 7)) return NextResponse.json({ ok: false }, { status: 400 });
  if (!bridgeConfig()) return NextResponse.json({ ok: false }, { status: 503 });
  try {
    const r = await bridgeCall({ action: 'track', slug, m, u: u ? '1' : '0', ...(m === 'sp' ? { p: String(p) } : {}) }, true);
    return NextResponse.json({ ok: !!r.ok });
  } catch {
    return NextResponse.json({ ok: false }, { status: 502 });
  }
}
