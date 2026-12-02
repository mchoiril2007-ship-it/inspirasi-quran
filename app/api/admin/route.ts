import { NextResponse } from 'next/server';
import crypto from 'node:crypto';
import { bridgeCall, bridgeConfig } from '@/lib/bridge';
import { getAudio, getDocs, getVideosData } from '@/lib/content';
import { bacaKamus, gabungPersetujuan } from '@/lib/nama-surat.mjs';
import { getBeranda } from '@/lib/beranda';
import { getStorySetuju, semuaStory } from '@/lib/storyData';
import { bacaKeputusan, daftarPratinjau } from '@/lib/pratinjau';
import storyStatus from '../../../content/story-status.json';
import { getSurah } from '@/lib/content';
import fs from 'node:fs';
import path from 'node:path';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function same(a: string, b: string) {
  const x = crypto.createHash('sha256').update(a).digest();
  const y = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(x, y);
}

export async function POST(req: Request) {
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected) return NextResponse.json({ ok: false, error: 'ADMIN_PASSWORD belum diatur di Vercel' }, { status: 503 });
  const { password } = await req.json().catch(() => ({}));
  if (typeof password !== 'string' || !same(password, expected)) {
    await new Promise((r) => setTimeout(r, 800));
    return NextResponse.json({ ok: false, error: 'Kata sandi salah' }, { status: 401 });
  }

  let subscribers: any = { ok: false, error: 'Jembatan Google belum diatur', rows: [] };
  if (bridgeConfig()) {
    try {
      subscribers = await bridgeCall({ action: 'subscribers' });
    } catch (e: any) {
      subscribers = { ok: false, error: e.message, rows: [] };
    }
  }

  let comments: any = { ok: false, comments: [] };
  if (bridgeConfig()) {
    try {
      comments = await bridgeCall({ action: 'allComments' });
    } catch (e: any) {
      comments = { ok: false, error: e.message, comments: [] };
    }
  }

  let suggestions: any = { ok: false, suggestions: [] };
  if (bridgeConfig()) {
    try {
      suggestions = await bridgeCall({ action: 'allSuggestions' });
    } catch (e: any) {
      suggestions = { ok: false, error: e.message, suggestions: [] };
    }
  }

  // Cek Pelafalan Nama Surat: nama Arab tiap surat di web + klip audio + status persetujuan
  const kamus = bacaKamus();
  let tambahan: number[] = [];
  let namaSuratInfo: string | null = null;
  if (bridgeConfig()) {
    try {
      const r = await bridgeCall({ action: 'namaSuratList' });
      if (r.ok) tambahan = r.disetujui || [];
      else namaSuratInfo = r.error;
    } catch (e: any) {
      namaSuratInfo = e.message;
    }
  }
  const disetujui = gabungPersetujuan(kamus, tambahan);
  const namaSurat = getDocs().map((d) => ({
    number: d.number,
    slug: d.slug,
    latin: d.name,
    arab: kamus.nama?.[String(d.number)] || '',
    klip: fs.existsSync(path.join(process.cwd(), 'public', 'nama-surat', `${d.number}.mp3`)) ? `/nama-surat/${d.number}.mp3` : null,
    disetujui: disetujui.has(d.number),
  }));

  const owner = process.env.VERCEL_GIT_REPO_OWNER;
  const repo = process.env.VERCEL_GIT_REPO_SLUG;
  let status: any = null;
  if (owner && repo) {
    try {
      const r = await fetch(`https://raw.githubusercontent.com/${owner}/${repo}/status/status.json?t=${Date.now()}`, { cache: 'no-store' });
      if (r.ok) status = await r.json();
    } catch {}
  }

  const vd = getVideosData();
  const beranda = await getBeranda(true);
  const keputusan = await bacaKeputusan();
  const pratinjau = daftarPratinjau(keputusan);
  let pembaca: any = { ok: false, error: 'Jembatan Google belum diatur' };
  if (bridgeConfig()) {
    try {
      pembaca = await bridgeCall({ action: 'trackReport', hari: '70' });
    } catch (e: any) {
      pembaca = { ok: false, error: e.message };
    }
    if (pembaca && pembaca.ok === false && /tidak dikenal/i.test(pembaca.error || '')) pembaca.error = 'Code.gs di Apps Script masih versi lama; perbarui dulu.';
  }
  const setujuStory = await getStorySetuju(true);
  const storyAll = semuaStory(setujuStory);
  const storyDraf = storyAll
    .filter((x) => !x.tayang)
    .map((x) => ({ slug: x.slug, name: x.nama, number: x.nomor, hash: x.hash, masalah: x.masalah, layar: x.layar, sumber: x.sumber, esensi: x.esensi }));
  const batas = Date.now() - 24 * 3600 * 1000;
  const storyOtomatis = Object.entries(storyStatus as Record<string, { status: string; at: string }>)
    .filter(([slug, v]) => v.status === 'tayang' && Date.parse(v.at) >= batas && storyAll.find((x) => x.slug === slug)?.bersih)
    .map(([slug, v]) => ({ slug, name: storyAll.find((x) => x.slug === slug)?.nama || slug, at: v.at }))
    .sort((p, q) => q.at.localeCompare(p.at));
  const res = NextResponse.json({
    ok: true,
    beranda,
    pratinjau,
    pratinjauInfo: keputusan.error || null,
    pembaca,
    storyDraf,
    layarStory: Object.fromEntries(storyAll.map((x) => [x.slug, x.layar.length])),
    storyOtomatis,
    subscribers,
    comments,
    suggestions,
    namaSurat,
    namaSuratInfo,
    status,
    repo: owner && repo ? `${owner}/${repo}` : null,
    channel: vd.channel,
    unmatchedVideos: vd.unmatched || [],
    docs: getDocs().map((d) => ({ slug: d.slug, name: d.name, number: d.number, file: d.source?.fileName, updatedAt: d.source?.updatedAt, videos: (vd.bySurah?.[d.slug] || []).length, audio: !!getAudio(d.slug) })),
    deployedAt: process.env.VERCEL_GIT_COMMIT_SHA ? process.env.VERCEL_GIT_COMMIT_SHA.slice(0, 7) : null,
  });
  // cookie untuk membuka alamat pratinjau (hanya admin yang sudah login)
  const tanda = crypto.createHash('sha256').update(`${expected}:pratinjau`).digest('hex');
  res.cookies.set('qi_adm', tanda, { httpOnly: true, secure: true, sameSite: 'lax', path: '/', maxAge: 60 * 60 * 24 * 7 });
  return res;
}
