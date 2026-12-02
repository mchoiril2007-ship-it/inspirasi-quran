import { NextResponse, type NextRequest } from 'next/server';

// Alamat pratinjau ("pratinjau--<slug>") hanya bisa dibuka setelah login admin (cookie yang dipasang saat masuk ke /admin).
export const config = { matcher: ['/surat/pratinjau--(.*)', '/story/pratinjau--(.*)', '/api/audio/pratinjau--(.*)'] };

export async function tandaAdmin(password: string) {
  const data = new TextEncoder().encode(`${password}:pratinjau`);
  const buf = await crypto.subtle.digest('SHA-256', data);
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export async function middleware(req: NextRequest) {
  const pw = process.env.ADMIN_PASSWORD;
  const cookie = req.cookies.get('qi_adm')?.value;
  if (pw && cookie && cookie === (await tandaAdmin(pw))) {
    const res = NextResponse.next();
    res.headers.set('X-Robots-Tag', 'noindex, nofollow');
    res.headers.set('Cache-Control', 'private, no-store');
    return res;
  }
  if (req.nextUrl.pathname.startsWith('/api/')) return new NextResponse('Perlu login admin', { status: 401 });
  const url = req.nextUrl.clone();
  url.pathname = '/admin';
  url.search = `?lanjut=${encodeURIComponent(req.nextUrl.pathname)}`;
  return NextResponse.redirect(url);
}
