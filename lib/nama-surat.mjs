// Nama surat dalam tulisan Arab untuk audio: mendeteksi nama surat di teks bahasa Indonesia (di mana pun muncul)
// lalu memotongnya menjadi potongan teks dan potongan nama. Dipakai oleh skrip sinkron (audio) dan halaman admin.
import fs from 'node:fs';
import path from 'node:path';
import { normalize, fold, surahByName, surahByNumber } from './match.mjs';

const FILE = path.join(process.cwd(), 'content', 'nama-surat-arab.json');
const ARTICLES = new Set(['al', 'an', 'ar', 'as', 'asy', 'ash', 'at', 'ath', 'ad', 'adz', 'az', 'ats']);
const CONTEXT = new Set(['surat', 'surah', 'suroh', 'sura', 'qs', 'q']);

let cache = null;
export function bacaKamus(file = FILE) {
  if (cache && file === FILE) return cache;
  let d;
  try {
    d = JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    d = { nama: {}, disetujui: [], varian: {} };
  }
  if (file === FILE) cache = d;
  return d;
}

/** Nama Arab berharakat untuk surat bernomor n (varian: mis. "Al-Masad" untuk surat 111). */
export function namaArab(n, bentuk = '', kamus = bacaKamus()) {
  const v = kamus.varian?.[normalize(bentuk).replace(/ /g, '-')];
  return v || kamus.nama?.[String(n)] || null;
}

/**
 * Pecah teks menjadi [{ teks } | { nama, nomor, arab, latin }].
 * Hanya nama surat yang nomornya ada di `disetujui` yang dipotong; selebihnya tetap teks biasa.
 * Nama tanpa kata sandang (Nuh, Yusuf, Maryam, …) hanya dikenali bila didahului "Surat/Surah/QS".
 */
export function pecahNamaSurat(teks, disetujui, kamus = bacaKamus()) {
  const ok = disetujui instanceof Set ? disetujui : new Set(disetujui || []);
  if (!ok.size || !teks) return [{ teks }];
  const words = [...teks.matchAll(/[\p{L}][\p{L}'’‑-]*/gu)].map((m) => ({ w: m[0], s: m.index, e: m.index + m[0].length }));
  const hits = [];
  for (let i = 0; i < words.length; i++) {
    for (let k = Math.min(3, words.length - i); k >= 1; k--) {
      const span = teks.slice(words[i].s, words[i + k - 1].e);
      if (/[.,;:!?()]/.test(teks.slice(words[i].e, words[i + k - 1].s))) continue; // jangan melewati tanda baca
      const s = surahByName(span);
      if (!s || !ok.has(s.number)) continue;
      const first = normalize(words[i].w.split(/[-‑]/)[0]);
      const adaSandang = ARTICLES.has(first) && (k > 1 || /[-‑]/.test(words[i].w));
      const prev = i > 0 ? normalize(words[i - 1].w) : '';
      const prev2 = i > 1 ? normalize(words[i - 2].w) : '';
      const konteks = CONTEXT.has(prev) || (prev === 'surat' || (CONTEXT.has(prev2) && ['ke', 'nomor'].includes(prev)));
      if (!adaSandang && !konteks) continue;
      const arab = namaArab(s.number, span, kamus);
      if (!arab) continue;
      hits.push({ s: words[i].s, e: words[i + k - 1].e, nomor: s.number, arab, latin: span });
      i += k - 1;
      break;
    }
  }
  if (!hits.length) return [{ teks }];
  const out = [];
  let pos = 0;
  for (const h of hits) {
    if (h.s > pos) out.push({ teks: teks.slice(pos, h.s) });
    out.push({ nama: true, nomor: h.nomor, arab: h.arab, latin: h.latin });
    pos = h.e;
  }
  if (pos < teks.length) out.push({ teks: teks.slice(pos) });
  return out;
}

/** Gabungan persetujuan dari berkas dan (opsional) daftar tambahan, mis. dari jembatan Google. */
export function gabungPersetujuan(kamus = bacaKamus(), tambahan = []) {
  return new Set([...(kamus.disetujui || []), ...tambahan].map(Number).filter((n) => n >= 1 && n <= 114));
}

export { surahByNumber };
