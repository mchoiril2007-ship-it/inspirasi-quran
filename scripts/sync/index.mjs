// Sinkron otomatis: Drive (naskah) + YouTube (video) + audio. Dijalankan tiap jam oleh GitHub Actions.
// Prinsip: kalau ada yang gagal, lewati dan catat; jangan pernah merusak isi web yang sudah ada.
import fs from 'node:fs';
import crypto from 'node:crypto';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
import { makeBridge } from './bridge.mjs';
import { bacaKamus, gabungPersetujuan } from '../../lib/nama-surat.mjs';
import { docxToRawBlocks } from './docx.mjs';
import { parseNaskah } from './parse.mjs';
import { renderNamaKlip, buildScript, scriptHash, renderAudio } from './audio.mjs';
import { loadDict, collectTerms } from './pronounce.mjs';
import { findSurah, findSurahInTag } from '../../lib/match.mjs';

const run = promisify(execFile);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const CONTENT = path.join(ROOT, 'content');
const SURAT_DIR = path.join(CONTENT, 'surat');
const PRATINJAU_DIR = path.join(CONTENT, 'pratinjau');
const PR_STATUS = path.join(CONTENT, 'pratinjau-status.json');
const AUDIO_PR = path.join(CONTENT, 'audio-pratinjau.json');
const WORK = path.join(ROOT, '.sync');
const MAX_AUDIO_PER_RUN = +(process.env.MAX_AUDIO_PER_RUN || 3);

const readJson = (f, d) => {
  try {
    return JSON.parse(fs.readFileSync(f, 'utf8'));
  } catch {
    return d;
  }
};
const writeJson = (f, v) => fs.writeFileSync(f, JSON.stringify(v, null, 1) + '\n');

fs.mkdirSync(WORK, { recursive: true });
const config = readJson(path.join(CONTENT, 'config.json'), {});
const status = {
  lastSync: new Date().toISOString(),
  bridge: 'belum diatur',
  naskah: [],
  audio: [],
  youtube: null,
  errors: [],
};
const log = (...a) => console.log('[sync]', ...a);

// Pratinjau: naskah baru / versi baru dari Drive TIDAK langsung tayang. Disimpan di content/pratinjau sampai pemilik menekan "Terbitkan" di admin.
function loadPreviews() {
  const docs = {};
  fs.mkdirSync(PRATINJAU_DIR, { recursive: true });
  for (const f of fs.readdirSync(PRATINJAU_DIR).filter((f) => f.endsWith('.json'))) {
    const d = readJson(path.join(PRATINJAU_DIR, f), null);
    if (d) docs[d.slug] = d;
  }
  return docs;
}

function hapusPratinjau(slug) {
  fs.rmSync(path.join(PRATINJAU_DIR, `${slug}.json`), { force: true });
  fs.rmSync(path.join(ROOT, 'public', 'img', 'pratinjau', slug), { recursive: true, force: true });
  const st = readJson(PR_STATUS, {});
  if (st[slug]) {
    delete st[slug];
    writeJson(PR_STATUS, st);
  }
}

function loadDocs() {
  const docs = {};
  for (const f of fs.readdirSync(SURAT_DIR).filter((f) => f.endsWith('.json'))) {
    const d = readJson(path.join(SURAT_DIR, f), null);
    if (d) docs[d.slug] = d;
  }
  return docs;
}

// Simpan gambar naskah (mis. peta surat) ke public/img/surat/<slug>/ dan ganti datanya dengan alamat file.
function saveImages(doc, sub = 'surat') {
  const dir = path.join(ROOT, 'public', 'img', sub, doc.slug);
  fs.rmSync(dir, { recursive: true, force: true });
  let n = 0;
  for (const b of doc.blocks) {
    if (b.type !== 'image' || !b.data) continue;
    fs.mkdirSync(dir, { recursive: true });
    const hash = crypto.createHash('sha1').update(b.data).digest('hex').slice(0, 10);
    const name = `gambar-${++n}-${hash}.${b.ext || 'png'}`;
    fs.writeFileSync(path.join(dir, name), b.data);
    b.src = `/img/${sub}/${doc.slug}/${name}`;
    delete b.data;
    delete b.ext;
  }
}

async function syncNaskah(bridge) {
  const docs = loadDocs();
  const previews = loadPreviews();
  const files = await bridge.list();
  log(`${files.length} naskah di Drive`);
  // Kelompokkan per surat; kalau ada dua file untuk surat yang sama, pakai yang terbaru.
  const bySlug = {};
  const gate = JSON.parse(fs.readFileSync(path.join(ROOT, 'content', 'persetujuan.json'), 'utf8'));
  for (const f of files) {
    const base = f.name.replace(/\.[a-z]+$/i, '');
    // Nama biasa ("Al-Mumtahanah"), lalu penulisan menyambung ("AshShaff", "AlKahfi") per kata
    const s = findSurah(base, { strict: false }) || base.split(/[\s_\-.]+/).map((w) => (/^(inspirasi|quran|surat|surah|tafsir)$/i.test(w) ? null : findSurahInTag(w))).find(Boolean) || null;
    if (!s) {
      status.naskah.push({ file: f.name, status: 'error', message: 'Nama file tidak cocok dengan nama surat mana pun. Ubah nama file, misalnya "Inspirasi Quran Al-Ikhlas".' });
      continue;
    }
    const prev = bySlug[s.slug];
    if (prev) {
      const older = prev.f.modifiedTime > f.modifiedTime ? f : prev.f;
      status.naskah.push({ file: older.name, slug: s.slug, status: 'warning', message: `Ada lebih dari satu naskah untuk ${s.name}; yang dipakai adalah yang terbaru.` });
      if (older === prev.f) bySlug[s.slug] = { f, s };
    } else bySlug[s.slug] = { f, s };
  }

  for (const { f, s } of Object.values(bySlug)) {
    const existing = docs[s.slug];
    // Disembunyikan pemilik: tetap tersembunyi selama file Drive-nya belum diganti (id & waktu ubah sama).
    const hid = gate.disembunyikan?.[s.slug];
    if (hid && hid.fileId === f.id && hid.modifiedTime === f.modifiedTime) {
      status.naskah.push({ file: f.name, slug: s.slug, status: 'ok', message: 'Disembunyikan dari web sampai naskah diganti di Drive.' });
      continue;
    }
    const pre = previews[s.slug];
    const sama = (src) => src?.fileId === f.id && src?.modifiedTime === f.modifiedTime;
    if (sama(existing?.source)) {
      // Drive kembali ke versi yang sudah terbit: pratinjau usang dibuang
      if (pre) hapusPratinjau(s.slug);
      status.naskah.push({ file: f.name, slug: s.slug, status: 'ok', message: 'Tidak berubah' });
      continue;
    }
    if (sama(pre?.source)) {
      status.naskah.push({ file: f.name, slug: s.slug, status: 'ok', message: 'Menunggu pratinjau (belum tayang)' });
      continue;
    }
    try {
      log(`memproses ${f.name}`);
      const dl = await bridge.download(f.id);
      const raw = await docxToRawBlocks(dl.buffer);
      const doc = parseNaskah(raw, { fileName: f.name, surah: s });
      const ayahCount = doc.blocks.filter((b) => b.type === 'ayah').length;
      if (doc.blocks.length < 8) throw new Error('Isi naskah terlalu sedikit atau formatnya tidak terbaca');
      saveImages(doc, 'pratinjau');
      doc.source = { fileId: f.id, fileName: f.name, modifiedTime: f.modifiedTime, updatedAt: f.modifiedTime };
      // masuk Pratinjau dulu; yang sudah terbit tetap tayang versi lamanya sampai pemilik menekan "Terbitkan"
      fs.mkdirSync(PRATINJAU_DIR, { recursive: true });
      writeJson(path.join(PRATINJAU_DIR, `${s.slug}.json`), doc);
      const stp = readJson(PR_STATUS, {});
      stp[s.slug] = { masuk: new Date().toISOString(), versi: f.modifiedTime };
      writeJson(PR_STATUS, stp);
      status.naskah.push({ file: f.name, slug: s.slug, status: 'ok', message: existing ? `Versi baru masuk Pratinjau (${ayahCount} kutipan ayat); versi lama tetap tayang` : `Surat baru masuk Pratinjau (${ayahCount} kutipan ayat); belum tayang` });
    } catch (e) {
      status.naskah.push({ file: f.name, slug: s.slug, status: 'error', message: 'Gagal diproses: ' + e.message });
    }
  }

  // Naskah yang sudah tidak ada di folder Drive → halamannya dihapus dari web (file Drive tidak disentuh).
  if (files.length > 0) {
    const liveIds = new Set(files.map((f) => f.id));
    for (const d of Object.values(docs)) {
      if (d.source?.fileId && !liveIds.has(d.source.fileId) && !bySlug[d.slug]) {
        fs.rmSync(path.join(SURAT_DIR, `${d.slug}.json`));
        status.naskah.push({ file: d.source.fileName, slug: d.slug, status: 'warning', message: 'Naskah tidak ada lagi di folder Drive, halaman disembunyikan dari web.' });
      }
    }
    for (const d of Object.values(loadPreviews())) {
      if (d.source?.fileId && !liveIds.has(d.source.fileId) && !bySlug[d.slug]) {
        hapusPratinjau(d.slug);
        status.naskah.push({ file: d.source.fileName, slug: d.slug, status: 'warning', message: 'Naskah pratinjau tidak ada lagi di folder Drive, pratinjau dibuang.' });
      }
    }
  }
  await terbitkanPratinjau(bridge);
}

// Pratinjau yang sudah diberi "Terbitkan" di admin (keputusan di jembatan Google, berlaku untuk versi yang sama) → tayang.
async function terbitkanPratinjau(bridge) {
  let k;
  try {
    k = await bridge.pratinjauList();
  } catch (e) {
    if (!/tidak dikenal/i.test(e.message || '')) status.naskah.push({ status: 'warning', message: 'Keputusan pratinjau tidak terbaca: ' + e.message });
    return;
  }
  for (const [slug, pre] of Object.entries(loadPreviews())) {
    if (!pre.source?.modifiedTime || k.setuju?.[slug] !== pre.source.modifiedTime) continue;
    const barus = !fs.existsSync(path.join(SURAT_DIR, `${slug}.json`));
    const dari = path.join(ROOT, 'public', 'img', 'pratinjau', slug);
    const ke = path.join(ROOT, 'public', 'img', 'surat', slug);
    if (fs.existsSync(dari)) {
      fs.rmSync(ke, { recursive: true, force: true });
      fs.mkdirSync(path.dirname(ke), { recursive: true });
      fs.cpSync(dari, ke, { recursive: true });
      fs.rmSync(dari, { recursive: true, force: true });
    }
    for (const b of pre.blocks) if (b.type === 'image' && b.src?.startsWith('/img/pratinjau/')) b.src = b.src.replace('/img/pratinjau/', '/img/surat/');
    writeJson(path.join(SURAT_DIR, `${slug}.json`), pre);
    fs.rmSync(path.join(PRATINJAU_DIR, `${slug}.json`), { force: true });
    const stp = readJson(PR_STATUS, {});
    delete stp[slug];
    writeJson(PR_STATUS, stp);
    // audio yang sudah dibuat untuk pratinjau ikut terbit (tidak dibuat ulang)
    const ap = readJson(AUDIO_PR, {});
    if (ap[slug]) {
      const af = path.join(CONTENT, 'audio.json');
      const au = readJson(af, {});
      au[slug] = ap[slug];
      delete ap[slug];
      writeJson(af, au);
      writeJson(AUDIO_PR, ap);
    }
    if (barus) {
      // penanda BARU 14 hari + Story paling depan sebagai belum dilihat
      const fTambah = path.join(CONTENT, 'ditambahkan.json');
      const tambah = readJson(fTambah, {});
      tambah[slug] = new Date().toISOString();
      writeJson(fTambah, tambah);
    }
    status.naskah.push({ file: pre.source.fileName, slug, status: 'ok', message: barus ? 'Surat baru diterbitkan dari Pratinjau (diberi penanda BARU)' : 'Versi baru diterbitkan dari Pratinjau' });
  }
}

// Mencocokkan video ke surat, berurutan: judul → hashtag/tag → playlist → deskripsi.
export function matchVideos(videos, playlists = []) {
  const n = videos.length || 1;
  // Kalimat/tag yang muncul di >15% video dianggap template (mis. ajakan subscribe), diabaikan.
  const lineCount = new Map();
  const tagCount = new Map();
  for (const v of videos) {
    for (const l of new Set(String(v.description || '').split(/\n+/).map((x) => x.trim()).filter(Boolean))) lineCount.set(l, (lineCount.get(l) || 0) + 1);
    for (const t of new Set((v.tags || []).map((x) => x.toLowerCase()))) tagCount.set(t, (tagCount.get(t) || 0) + 1);
  }
  const common = (count, k) => n >= 10 && count.get(k) / n > 0.15;
  const playlistOf = new Map();
  for (const p of playlists) {
    const s = findSurah(p.title, { strict: false });
    if (s) for (const id of p.videoIds || []) if (!playlistOf.has(id)) playlistOf.set(id, s);
  }
  return videos.map((v) => {
    let s = findSurah(v.title, { strict: true });
    if (s) return { v, s, by: 'judul' };
    const desc = String(v.description || '')
      .split(/\n+/)
      .map((x) => x.trim())
      .filter((l) => l && !common(lineCount, l))
      .join('\n');
    const hashtags = [...`${v.title} ${desc}`.matchAll(/#([\p{L}\p{N}_]+)/gu)].map((m) => m[1]);
    for (const h of hashtags) if ((s = findSurahInTag(h))) return { v, s, by: 'hashtag' };
    for (const t of v.tags || []) if (!common(tagCount, t.toLowerCase()) && (s = findSurahInTag(t))) return { v, s, by: 'tag' };
    if ((s = playlistOf.get(v.id))) return { v, s, by: 'playlist' };
    if ((s = findSurah(desc.replace(/#[\p{L}\p{N}_]+/gu, ' '), { strict: true, requireContext: true }))) return { v, s, by: 'deskripsi' };
    return { v, s: null, by: null };
  });
}

async function syncVideos(bridge) {
  const handle = config.youtubeHandle || 'QuranInspiration';
  const videosFile = path.join(CONTENT, 'videos.json');
  try {
    const data = await bridge.videos(handle);
    const bySurah = {};
    const unmatched = [];
    const byCount = {};
    // Pencocokan manual (content/video-manual.json): { "ID_VIDEO": "slug-surat" atau null untuk menyembunyikan }
    const manual = readJson(path.join(CONTENT, 'video-manual.json'), {});
    for (const m of matchVideos(data.videos, data.playlists || [])) {
      if (Object.prototype.hasOwnProperty.call(manual, m.v.id)) {
        m.s = manual[m.v.id] ? { slug: manual[m.v.id] } : null;
        m.by = manual[m.v.id] ? 'manual' : null;
        if (!m.s) continue;
      }
      const { v, s, by } = m;
      const item = { id: v.id, title: v.title, publishedAt: v.publishedAt };
      if (s) {
        (bySurah[s.slug] ||= []).push({ ...item, matchedBy: by });
        byCount[by] = (byCount[by] || 0) + 1;
      } else unmatched.push(item);
    }
    for (const k of Object.keys(bySurah)) bySurah[k].sort((a, b) => (b.publishedAt || '').localeCompare(a.publishedAt || ''));
    unmatched.sort((a, b) => (b.publishedAt || '').localeCompare(a.publishedAt || ''));
    writeJson(videosFile, { channel: data.channel, bySurah, unmatched });
    status.youtube = { ok: true, channel: data.channel, total: data.videos.length, matched: data.videos.length - unmatched.length, unmatched: unmatched.length, matchedBy: byCount, playlists: (data.playlists || []).length };
    log(`YouTube: ${data.videos.length} video, ${unmatched.length} belum cocok`, JSON.stringify(byCount));
  } catch (e) {
    status.youtube = { ok: false, message: e.message, suggestions: e.data?.suggestions || [] };
  }
}

async function haveTools() {
  try {
    await run('ffmpeg', ['-version']);
    await run('edge-tts', ['--help']);
    return true;
  } catch {
    return false;
  }
}

async function uploadRelease(file, name) {
  const repo = process.env.GITHUB_REPOSITORY;
  if (!repo) throw new Error('GITHUB_REPOSITORY tidak tersedia');
  try {
    await run('gh', ['release', 'view', 'audio', '--repo', repo]);
  } catch {
    await run('gh', ['release', 'create', 'audio', '--repo', repo, '--title', 'Audio Inspirasi Quran', '--notes', 'File audio dibuat otomatis oleh sinkron terjadwal. Jangan dihapus.', '--latest=false']);
  }
  const target = path.join(path.dirname(file), name);
  if (target !== file) fs.copyFileSync(file, target);
  await run('gh', ['release', 'upload', 'audio', target, '--clobber', '--repo', repo]);
  return `https://github.com/${repo}/releases/download/audio/${name}`;
}

// Klip "Surat + nama Arab" per surat yang ada di web, untuk dicek pemilik di halaman admin (public/nama-surat/<nomor>.mp3)
async function syncKlipNama(docs) {
  const kamus = bacaKamus();
  const dir = path.join(ROOT, 'public', 'nama-surat');
  fs.mkdirSync(dir, { recursive: true });
  const idxFile = path.join(dir, 'index.json');
  const idx = readJson(idxFile, {});
  const butuh = Object.values(docs).filter((d) => kamus.nama?.[d.number] && (!fs.existsSync(path.join(dir, `${d.number}.mp3`)) || idx[d.number] !== kamus.nama[d.number]));
  if (!butuh.length) return;
  if (!(await haveTools())) return;
  for (const d of butuh) {
    try {
      const r = await renderNamaKlip(d.number, kamus.nama[d.number], config, WORK);
      fs.copyFileSync(r.file, path.join(dir, `${d.number}.mp3`));
      idx[d.number] = kamus.nama[d.number];
      writeJson(idxFile, idx);
      status.audio.push({ slug: d.slug, status: 'ok', message: `Klip nama surat ${d.name} dibuat (cek di admin: Cek Pelafalan Nama Surat)` });
    } catch (e) {
      status.audio.push({ slug: d.slug, status: 'warning', message: 'Klip nama surat gagal dibuat: ' + e.message });
    }
  }
}

async function syncAudio(bridge) {
  const docs = loadDocs();
  const audioFile = path.join(CONTENT, 'audio.json');
  const audio = readJson(audioFile, {});
  // Audio untuk Pratinjau dibuat juga (supaya bisa dicek pelafalannya sebelum terbit), disimpan terpisah di audio-pratinjau.json
  const previews = loadPreviews();
  const audioP = readJson(AUDIO_PR, {});
  for (const slug of Object.keys(audioP)) if (!previews[slug]) delete audioP[slug];
  // Hapus audio untuk surat yang halamannya sudah tidak ada
  for (const slug of Object.keys(audio)) if (!docs[slug]) delete audio[slug];

  // Audio yang sudah ada tapi belum tersalin ke Drive (mis. jembatan sempat bermasalah) → salin sekarang.
  if (bridge) {
    for (const [slug, a] of Object.entries(audio)) {
      if (a.driveId || !a.url) continue;
      try {
        const res = await fetch(a.url);
        if (!res.ok) throw new Error('HTTP ' + res.status);
        a.driveId = (await bridge.uploadAudio(a.file, Buffer.from(await res.arrayBuffer()))).id;
        status.audio.push({ slug, status: 'ok', message: 'Audio disalin ke folder Drive "Audio"' });
      } catch (e) {
        status.audio.push({ slug, status: 'warning', message: 'Salinan audio ke Drive gagal: ' + e.message });
      }
    }
  }

  // Kamus pelafalan: tambahkan istilah Arab baru dari naskah secara otomatis
  const dictFile = path.join(CONTENT, 'pelafalan.json');
  const dict = loadDict(dictFile);
  dict.otomatis ||= {};
  let added = 0;
  for (const doc of [...Object.values(docs), ...Object.values(previews)]) {
    for (const [k, v] of Object.entries(collectTerms(doc, dict))) {
      dict.otomatis[k] = v;
      added++;
    }
  }
  if (added) {
    writeJson(dictFile, dict);
    status.audio.push({ status: 'info', message: `${added} istilah Arab baru ditambahkan ke kamus pelafalan.` });
  }
  const useDict = config.ttsDictionary ? dict : null;

  // Nama surat berbahasa Arab: hanya yang sudah disetujui pemilik (berkas + halaman admin lewat jembatan Google)
  const kamusNama = bacaKamus();
  let tambahan = [];
  if (bridge) {
    try {
      tambahan = (await bridge.namaSuratList()).disetujui || [];
    } catch (e) {
      if (!/tidak dikenal/i.test(e.message || '')) status.audio.push({ status: 'warning', message: 'Daftar nama surat disetujui tidak terbaca: ' + e.message });
    }
  }
  const namaSuratDisetujui = gabungPersetujuan(kamusNama, tambahan);
  await syncKlipNama(docs);

  const todo = [];
  for (const doc of Object.values(docs).sort((a, b) => a.number - b.number)) {
    const segments = buildScript(doc, useDict, { arabicWords: !!config.arabicWords, namaSuratDisetujui });
    const hash = scriptHash(segments, config);
    if (audio[doc.slug]?.hash === hash) continue;
    todo.push({ doc, segments, hash });
  }
  for (const doc of Object.values(previews).sort((a, b) => a.number - b.number)) {
    const segments = buildScript(doc, useDict, { arabicWords: !!config.arabicWords, namaSuratDisetujui });
    const hash = scriptHash(segments, config);
    if (audioP[doc.slug]?.hash === hash) continue;
    if (audio[doc.slug]?.hash === hash) {
      audioP[doc.slug] = { ...audio[doc.slug] }; // isi suaranya sama dengan versi terbit: pakai audio yang ada
      continue;
    }
    todo.push({ doc, segments, hash, pratinjau: true });
  }
  // Audio Pratinjau didahulukan: pemilik perlu mendengarnya sebelum menerbitkan
  todo.sort((a, b) => Number(!!b.pratinjau) - Number(!!a.pratinjau));
  if (!todo.length) {
    writeJson(audioFile, audio);
    writeJson(AUDIO_PR, audioP);
    return;
  }
  if (!(await haveTools())) {
    status.audio.push({ status: 'error', message: 'ffmpeg atau edge-tts tidak tersedia di mesin sinkron' });
    return;
  }
  for (const { doc, segments, hash, pratinjau } of todo.slice(0, MAX_AUDIO_PER_RUN)) {
    try {
      log(`membuat audio ${doc.slug} (${segments.length} segmen)`);
      const r = await renderAudio(doc, segments, config, WORK);
      const name = pratinjau ? `pratinjau-${String(doc.number).padStart(3, '0')}-${doc.slug}.mp3` : `${String(doc.number).padStart(3, '0')}-${doc.slug}.mp3`;
      const url = await uploadRelease(r.file, name);
      let driveId = pratinjau ? null : audio[doc.slug]?.driveId || null;
      let driveNote = '';
      if (bridge && !pratinjau) {
        try {
          driveId = (await bridge.uploadAudio(name, fs.readFileSync(r.file))).id;
        } catch (e) {
          driveNote = ' (salinan ke Drive gagal: ' + e.message + ')';
        }
      }
      const entri = { hash, url, file: name, duration: r.duration, chapters: r.chapters, marks: r.marks, reciterName: config.reciterName || '', driveId, generatedAt: new Date().toISOString() };
      if (pratinjau) {
        audioP[doc.slug] = entri;
        writeJson(AUDIO_PR, audioP);
      } else {
        audio[doc.slug] = entri;
        writeJson(audioFile, audio);
      }
      status.audio.push({ slug: doc.slug, status: driveNote ? 'warning' : 'ok', message: `${pratinjau ? 'Audio pratinjau' : 'Audio'} dibuat (${Math.round(r.duration / 60)} menit)${driveNote}` });
    } catch (e) {
      status.audio.push({ slug: doc.slug, status: 'error', message: 'Gagal membuat audio: ' + e.message });
    }
  }
  if (todo.length > MAX_AUDIO_PER_RUN) status.audio.push({ status: 'info', message: `${todo.length - MAX_AUDIO_PER_RUN} audio lagi menunggu giliran pada sinkron berikutnya.` });
  writeJson(audioFile, audio);
  writeJson(AUDIO_PR, audioP);
}

async function main() {
  const bridgeKey = (process.env.BRIDGE_KEY || '').replace(/^\s*(var\s+)?KEY\s*=\s*/i, '').replace(/[\s'";]/g, '');
  const bridge = makeBridge(config.bridgeUrl || process.env.BRIDGE_URL, bridgeKey);
  if (bridge) {
    try {
      await bridge.ping();
      status.bridge = 'ok';
      await syncNaskah(bridge);
      await syncVideos(bridge);
    } catch (e) {
      status.bridge = 'error: ' + e.message;
      status.errors.push('Jembatan Google: ' + e.message);
    }
  } else {
    status.errors.push('Jembatan Google (Apps Script) belum diatur: BRIDGE_URL / BRIDGE_KEY kosong.');
  }
  if (process.env.SKIP_AUDIO !== '1') {
    try {
      await syncAudio(status.bridge === 'ok' ? bridge : null);
    } catch (e) {
      status.errors.push('Audio: ' + e.message);
    }
  }
  // Story "1 Menit Memahami": cocokkan dengan materi di web; yang lolos tayang otomatis, sisanya jadi draf di admin
  try {
    const r = await import('./story-status.mjs').then((m) => m.perbaruiStatusStory(ROOT));
    const v = Object.values(r);
    log(`Story: ${v.filter((x) => x.status === 'tayang').length} tayang otomatis, ${v.filter((x) => x.status === 'draf').length} draf`);
  } catch (e) {
    log('Story gagal diperiksa: ' + e.message);
  }
  status.finishedAt = new Date().toISOString();
  writeJson(path.join(WORK, 'status.json'), status);
  log(JSON.stringify(status, null, 1));
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) main().catch((e) => {
  status.errors.push('Sinkron berhenti: ' + e.message);
  writeJson(path.join(WORK, 'status.json'), status);
  console.error(e);
  process.exitCode = 0; // jangan gagalkan workflow; status dicatat untuk halaman admin
});
