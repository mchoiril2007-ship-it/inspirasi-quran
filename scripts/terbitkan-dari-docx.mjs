// Terbitkan naskah langsung dari file .docx yang SAMA PERSIS dengan file di folder Drive (mis. yang baru diunggah Claude),
// tanpa menunggu sinkron. Hasilnya sama dengan sinkron: sinkron berikutnya melihat fileId + modifiedTime yang sama → "Tidak berubah".
// Pakai: node scripts/terbitkan-dari-docx.mjs <file.docx> <idFileDrive> <namaFileDrive> <modifiedTimeDrive>
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { docxToRawBlocks } from './sync/docx.mjs';
import { parseNaskah } from './sync/parse.mjs';
import { findSurah, findSurahInTag } from '../lib/match.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const [file, fileId, fileName, modifiedTime] = process.argv.slice(2);
if (!file || !fileId || !fileName || !modifiedTime) {
  console.error('Pakai: node scripts/terbitkan-dari-docx.mjs <file.docx> <idFileDrive> <namaFileDrive> <modifiedTimeDrive>');
  process.exit(1);
}
const base = fileName.replace(/\.[a-z]+$/i, '');
// sama dengan sinkron: nama biasa, lalu penulisan menyambung per kata ("AshShaff", "AlKahfi")
const s = findSurah(base, { strict: false }) || base.split(/[\s_\-.]+/).map((w) => (/^(inspirasi|quran|surat|surah|tafsir)$/i.test(w) ? null : findSurahInTag(w))).find(Boolean) || null;
if (!s) throw new Error('Nama file tidak cocok dengan surat mana pun: ' + fileName);
const raw = await docxToRawBlocks(fs.readFileSync(file));
const doc = parseNaskah(raw, { fileName, surah: s });
if (doc.blocks.length < 8) throw new Error('Isi naskah terlalu sedikit');
const dir = path.join(ROOT, 'public', 'img', 'surat', doc.slug);
fs.rmSync(dir, { recursive: true, force: true });
let n = 0;
for (const b of doc.blocks) {
  if (b.type !== 'image' || !b.data) continue;
  fs.mkdirSync(dir, { recursive: true });
  const hash = crypto.createHash('sha1').update(b.data).digest('hex').slice(0, 10);
  const name = `gambar-${++n}-${hash}.${b.ext || 'png'}`;
  fs.writeFileSync(path.join(dir, name), b.data);
  b.src = `/img/surat/${doc.slug}/${name}`;
  delete b.data;
  delete b.ext;
}
doc.source = { fileId, fileName, modifiedTime, updatedAt: modifiedTime };
const suratBaru = !fs.existsSync(path.join(ROOT, 'content', 'surat', `${doc.slug}.json`));
fs.writeFileSync(path.join(ROOT, 'content', 'surat', `${doc.slug}.json`), JSON.stringify(doc, null, 1) + '\n');
// pratinjau lama untuk surat ini (bila ada) tidak berlaku lagi
fs.rmSync(path.join(ROOT, 'content', 'pratinjau', `${doc.slug}.json`), { force: true });
fs.rmSync(path.join(ROOT, 'public', 'img', 'pratinjau', doc.slug), { recursive: true, force: true });
// status pratinjau dibuang; audio yang sudah dibuat untuk pratinjau (isinya sama) ikut terbit
const rj = (f, d) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return d; } };
const wj = (f, v) => fs.writeFileSync(f, JSON.stringify(v, null, 1) + '\n');
const fst = path.join(ROOT, 'content', 'pratinjau-status.json');
const st = rj(fst, {});
if (st[doc.slug]) { delete st[doc.slug]; wj(fst, st); }
const fap = path.join(ROOT, 'content', 'audio-pratinjau.json');
const ap = rj(fap, {});
if (ap[doc.slug]) {
  const fa = path.join(ROOT, 'content', 'audio.json');
  const au = rj(fa, {});
  au[doc.slug] = ap[doc.slug];
  delete ap[doc.slug];
  wj(fa, au);
  wj(fap, ap);
}
const fl = path.join(ROOT, 'content', 'terbit-langsung.json');
try {
  const l = JSON.parse(fs.readFileSync(fl, 'utf8'));
  if (l[doc.slug]) { delete l[doc.slug]; fs.writeFileSync(fl, JSON.stringify(l, null, 1) + '\n'); }
} catch {}
// surat baru: catat waktu tayang (penanda BARU 14 hari, bagian "Baru Terbit" di beranda, urutan Story)
if (suratBaru) {
  const ft = path.join(ROOT, 'content', 'ditambahkan.json');
  const t = rj(ft, {});
  if (!t[doc.slug]) { t[doc.slug] = new Date().toISOString(); wj(ft, t); }
}
console.log('terbit:', doc.slug, `(${doc.blocks.filter((b) => b.type === 'ayah').length} kutipan ayat)`);
