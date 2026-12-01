// Membuat audio "podcast" satu surat dari naskah:
// - teks bahasa Indonesia dibacakan suara AI (Microsoft Edge Neural TTS, gratis, lewat paket edge-tts)
// - setiap kutipan ayat diganti rekaman murattal asli per ayat (EveryAyah, qari diatur di content/config.json → reciter)
// - setelah ayat, AI membacakan rujukan (QS. Surat: ayat) dan terjemahan Kemenag
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { applyDict } from './pronounce.mjs';
import { pecahNamaSurat } from '../../lib/nama-surat.mjs';

const run = promisify(execFile);
const AR = /[؀-ۿݐ-ݿࢠ-ࣿﭐ-﷿ﹰ-﻿]+/g;
const HAS_AR = /[\u0600-\u06FF]/;
// Ayat yang sering dikutip di luar surat yang dibahas (mis. "inna lillahi…" = QS 2:156)
const EXTRA_VERSES = ['2:156', '2:286', '2:255', '1:1', '1:2', '1:5', '1:6', '112:1', '3:173', '65:3', '94:5', '94:6', '13:28', '2:152', '39:53'];

export function speakable(text) {
  return String(text || '')
    .replace(/ﷺ/g, ' shallallahu alaihi wa sallam ')
    .replace(/\bSWT\b/g, 'subhanahu wa taala')
    .replace(/\(\s*Q\.?\s*S\.?\s*([^:()]+?)\s*:\s*(\d+)\s*[–-]\s*(\d+)\s*\)/g, '(Quran Surat $1 ayat $2 sampai $3)')
    .replace(/\(\s*Q\.?\s*S\.?\s*([^:()]+?)\s*:\s*(\d+)\s*\)/g, '(Quran Surat $1 ayat $2)')
    .replace(/\bQ\.?\s*S\.\s*/g, 'Quran Surat ')
    .replace(/(\d)\s*[–-]\s*(\d)/g, '$1 sampai $2')
    .replace(AR, ' ')
    .replace(/\(\s*[,;:]?\s*\)/g, ' ')
    .replace(/&/g, ' dan ')
    .replace(/@[\w.]+/g, ' ')
    .replace(/[◆•|]/g, ' ')
    .replace(/\s+([,.;:!?])/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Susun daftar segmen audio dari struktur naskah. */
export function buildScript(doc, dict = null, opts = {}) {
  const seg = [];
  // Daftar ayat yang dikutip naskah, untuk mencari rekaman per kata
  const verseKeys = [];
  for (const b of doc.blocks) if (b.type === 'ayah') for (const a of b.ayahs) verseKeys.push(`${b.surahNumber}:${a}`);
  let lastVerse = null;
  const versesFor = () => {
    const i = lastVerse ? verseKeys.indexOf(lastVerse) : -1;
    return i < 0 ? verseKeys : [...verseKeys.slice(i), ...verseKeys.slice(0, i)].reverse().sort((x, y) => (x === lastVerse ? -1 : y === lastVerse ? 1 : 0));
  };
  // Pecah teks menjadi bagian Latin (dibacakan AI Indonesia) dan Arab (rekaman qari per kata / suara AI Arab)
  const sayMixed = (text, chapter) => {
    text = String(text).replace(/ﷺ/g, ' shallallahu alaihi wa sallam ').replace(/ﷻ/g, ' jalla jalaaluh ');
    if (!opts.arabicWords || !HAS_AR.test(text)) return say(text, chapter);
    const parts = String(text).split(/([\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF][\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF\s]*)/);
    let first = true;
    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      if (i % 2 === 1) {
        const ar = part.trim();
        if (ar.replace(/[\s\u064B-\u065F\u0670\u06D6-\u06ED]/g, '').length < 2) continue;
        seg.push({ kind: 'silence', ms: 120 });
        seg.push({ kind: 'arabic', text: ar, verses: [...versesFor().slice(0, 40), ...EXTRA_VERSES] });
        seg.push({ kind: 'silence', ms: 120 });
      } else {
        const latin = part.replace(/\(\s*$/, ' ').replace(/^\s*\)/, ' ').replace(/^\s*[,;:.]\s*/, '').replace(/[,;:]\s*$/, '');
        if (latin.trim()) say(latin, first ? chapter : undefined);
      }
      first = false;
    }
  };
  const say = (text, chapter) => {
    const base = speakable(text);
    const ada = opts.namaSuratDisetujui && opts.namaSuratDisetujui.size;
    const pcs = ada ? pecahNamaSurat(base, opts.namaSuratDisetujui) : [{ teks: base }];
    if (pcs.length === 1 && !pcs[0].nama) {
      const t = dict ? applyDict(base, dict) : base;
      if (t && /[a-z0-9]/i.test(t)) seg.push({ kind: 'tts', text: t, chapter });
      return;
    }
    // Nama surat (yang sudah disetujui pemilik) dibacakan suara AI Arab dari tulisan Arab berharakat;
    // teks Indonesia di sekitarnya tetap suara Indonesia, disambung tanpa jeda janggal.
    let first = true;
    for (const p of pcs) {
      if (p.nama) {
        seg.push({ kind: 'nama', text: p.arab, nomor: p.nomor, trim: true, chapter: first ? chapter : undefined });
        first = false;
        continue;
      }
      const raw = p.teks.replace(/^\s*[,;:]\s*/, ' ').trim();
      const t = dict ? applyDict(raw, dict) : raw;
      if (!/[a-z0-9]/i.test(p.teks) && /[,;]/.test(p.teks)) seg.push({ kind: 'silence', ms: 220 }); // daftar nama: beri jeda tipis di koma
      if (t && /[a-z0-9]/i.test(t)) {
        seg.push({ kind: 'tts', text: t, trim: true, chapter: first ? chapter : undefined });
        first = false;
      }
    }
  };
  const pause = (ms) => seg.push({ kind: 'silence', ms });
  // Konteks ayat untuk "Kalimat kunci ayat …" (Golden Sentence dibacakan sebagai "Kalimat kunci", bukan istilah Inggris)
  let ayatCtx = null;
  const urut = ['pertama', 'kedua', 'ketiga', 'keempat', 'kelima', 'keenam', 'ketujuh', 'kedelapan', 'kesembilan', 'kesepuluh'];
  const awalanKunci = () => {
    if (!ayatCtx) return 'Kalimat kunci';
    const { a, z } = ayatCtx;
    if (z && z !== a) return `Kalimat kunci ayat ${a} sampai ${z}`;
    return `Kalimat kunci ayat ${a >= 1 && a <= 10 ? urut[a - 1] : a}`;
  };

  say(`${doc.title}. ${doc.tagline || ''}`, 'Pembuka');
  pause(900);
  for (let bi = 0; bi < doc.blocks.length; bi++) {
    const b = doc.blocks[bi];
    const s0 = seg.length;
    switch (b.type) {
      case 'h2':
        ayatCtx = null;
        pause(900);
        say(`Bagian ${b.num || ''}. ${b.text}.`, b.text);
        pause(600);
        break;
      case 'h3': {
        const am = b.text.match(/^Ayat\s+(\d+)(?:\s*(?:-|–|sampai|dan)\s*(\d+))?/i);
        if (am) ayatCtx = { a: +am[1], z: am[2] ? +am[2] : null };
        pause(700);
        say(b.text.replace(/^Ayat\s+(\d+)\s*[–-]\s*(\d+)\s*:/i, 'Ayat $1 sampai $2.').replace(/:/, '.') + '.', b.text);
        pause(400);
        break;
      }
      case 'label':
        pause(300);
        say(b.text + '.');
        pause(200);
        break;
      case 'p':
      case 'faq':
      case 'li':
        sayMixed(b.type === 'li' ? `${b.n}. ${b.text}` : b.text);
        pause(250);
        break;
      case 'keyword':
        if (opts.arabicWords && b.arabic) sayMixed(`${b.term}, ${b.arabic}: ${b.text}`);
        else say(`${b.term}: ${b.text}`);
        pause(250);
        break;
      case 'callout':
        pause(300);
        if (b.variant === 'golden') sayMixed(`${awalanKunci()}. ${b.text}`);
        else sayMixed(`${b.label ? b.label + '. ' : ''}${b.text}`);
        pause(500);
        break;
      case 'table':
        for (const row of b.rows) {
          say(row.map((c, i) => (b.head[i] ? `${b.head[i]}: ${c}` : c)).join('. ') + '.');
          pause(300);
        }
        break;
      case 'ayah':
        pause(500);
        for (const a of b.ayahs) seg.push({ kind: 'ayah', surah: b.surahNumber, ayah: a });
        lastVerse = `${b.surahNumber}:${b.ayahs[0]}`;
        pause(500);
        say(`${b.ref.replace(/^QS\.\s*/, 'Quran Surat ').replace(/:\s*/, ', ayat ')}.`);
        pause(200);
        if (b.translation) say(b.translation);
        pause(600);
        break;
      default:
        break;
    }
    for (let si = s0; si < seg.length; si++) seg[si].b = bi; // penanda blok naskah untuk sorotan "ikuti bacaan"
  }
  return seg;
}

export function scriptHash(segments, config) {
  return crypto
    .createHash('sha256')
    .update(JSON.stringify({ v: 2, voice: config.ttsVoice, rate: config.ttsRate, ...(config.ttsPitch ? { pitch: config.ttsPitch } : {}), ...(config.arabicWords ? { arabicSource: config.arabicWordSource || 'ai', arabicVoice: config.arabicVoice || 'ar-SA-HamedNeural' } : {}), reciter: config.reciter, segments }))
    .digest('hex')
    .slice(0, 16);
}

async function ffprobeDuration(file) {
  const { stdout } = await run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file]);
  return parseFloat(stdout.trim()) || 0;
}

const NORM = ['-ar', '44100', '-ac', '1', '-c:a', 'pcm_s16le'];

async function tts(text, out, config, voice = null, trim = false) {
  const txt = out + '.txt';
  fs.writeFileSync(txt, text);
  for (let i = 0; i < 4; i++) {
    try {
      const proxy = process.env.HTTPS_PROXY || process.env.https_proxy;
      const args = ['--voice', voice || config.ttsVoice, `--rate=${config.ttsRate}`, `--pitch=${config.ttsPitch || '+0Hz'}`, '--file', txt, '--write-media', out + '.mp3'];
      if (proxy) args.unshift('--proxy', proxy);
      await run('edge-tts', args, { timeout: 120000 });
      if (fs.statSync(out + '.mp3').size > 500) break;
    } catch (e) {
      if (i === 3) throw new Error('Suara AI gagal: ' + (e.stderr || e.message).slice(0, 200));
      await new Promise((r) => setTimeout(r, 3000 * (i + 1)));
    }
  }
  if (trim) await trimNormal(out + '.mp3', out);
  else await run('ffmpeg', ['-y', '-v', 'error', '-i', out + '.mp3', '-af', 'loudnorm=I=-16:TP=-1.5:LRA=11', ...NORM, out]);
}

// Potongan pendek yang disambung ke kalimat lain (nama surat dan teks di sekitarnya): buang hening di ujung,
// samakan volume dengan dua tahap (loudnorm akurat untuk klip pendek), beri jeda sangat singkat di akhir.
const TRIM = 'silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.02,areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.02,areverse';
async function trimNormal(inFile, out) {
  const r = await run('ffmpeg', ['-y', '-v', 'info', '-i', inFile, '-af', `${TRIM},loudnorm=I=-16:TP=-1.5:LRA=11:print_format=json`, '-f', 'null', '-'], { maxBuffer: 1 << 24 }).catch((e) => e);
  const txt = (r.stderr || '') + '';
  const m = txt.match(/\{[^{}]*"input_i"[^{}]*\}/);
  let norm = 'loudnorm=I=-16:TP=-1.5:LRA=11';
  if (m) {
    try {
      const j = JSON.parse(m[0]);
      if (isFinite(+j.input_i)) norm = `loudnorm=I=-16:TP=-1.5:LRA=11:measured_I=${j.input_i}:measured_TP=${j.input_tp}:measured_LRA=${j.input_lra}:measured_thresh=${j.input_thresh}:offset=${j.target_offset}:linear=true`;
    } catch {}
  }
  await run('ffmpeg', ['-y', '-v', 'error', '-i', inFile, '-af', `${TRIM},${norm},apad=pad_dur=0.07`, ...NORM, out]);
}

async function murattal(surah, ayah, out, config, cacheDir) {
  const id = String(surah).padStart(3, '0') + String(ayah).padStart(3, '0');
  const cached = path.join(cacheDir, `${config.reciter}-${id}.mp3`);
  if (!fs.existsSync(cached)) {
    const urls = [`https://everyayah.com/data/${config.reciter}/${id}.mp3`];
    let ok = false;
    for (const u of urls) {
      for (let i = 0; i < 3 && !ok; i++) {
        try {
          const res = await fetch(u);
          if (res.ok) {
            fs.writeFileSync(cached, Buffer.from(await res.arrayBuffer()));
            ok = true;
          }
        } catch {
          await new Promise((r) => setTimeout(r, 2000));
        }
      }
      if (ok) break;
    }
    if (!ok) throw new Error(`Rekaman murattal QS ${surah}:${ayah} tidak bisa diunduh`);
  }
  await run('ffmpeg', ['-y', '-v', 'error', '-i', cached, '-af', 'loudnorm=I=-16:TP=-1.5:LRA=11', ...NORM, out]);
}

// Kata/frasa Arab: cari di ayat yang dikutip (rekaman qari per kata dari Quran.com), jika tidak ada → suara AI Arab.
const stripAr = (t) =>
  t
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640\u08D3-\u08FF\u06DE\u06E9]/g, '')
    .replace(/[\u0622\u0623\u0625\u0671\u0672\u0673]/g, '\u0627')
    .replace(/\u0649/g, '\u064A')
    .replace(/\u0629/g, '\u0647')
    .replace(/\u0624/g, '\u0648')
    .replace(/\u0626/g, '\u064A')
    .replace(/[\u0621\u06E1]/g, '')
    .replace(/[^\u0600-\u06FF\s]/g, '')
    .trim();
const skeleton = (t) => stripAr(t).replace(/[\u0627\u0648\u064A]/g, '');
const verseCache = new Map();
async function verseWords(key, cacheDir) {
  if (verseCache.has(key)) return verseCache.get(key);
  const file = path.join(cacheDir, `wbw-${key.replace(':', '_')}.json`);
  let words = null;
  try {
    words = JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    try {
      const res = await fetch(`https://api.quran.com/api/v4/verses/by_key/${key}?words=true&word_fields=text_uthmani`);
      if (res.ok) {
        const d = await res.json();
        words = d.verse.words.filter((w) => w.char_type_name === 'word' && w.audio_url).map((w) => ({ text: w.text_uthmani, audio: w.audio_url }));
        fs.writeFileSync(file, JSON.stringify(words));
      }
    } catch {}
  }
  verseCache.set(key, words || []);
  return words || [];
}
export async function findArabicWords(text, verses, cacheDir) {
  const toks = text.split(/\s+/).map(stripAr).filter(Boolean);
  if (!toks.length) return null;
  for (const norm of [stripAr, skeleton]) {
    const want = toks.map((t) => (norm === skeleton ? t.replace(/[\u0627\u0648\u064A]/g, '') : t));
    for (const key of verses) {
      const words = await verseWords(key, cacheDir);
      const have = words.map((w) => norm(w.text));
      for (let i = 0; i + want.length <= have.length; i++) {
        if (want.every((t, j) => t === have[i + j])) return { key, words: words.slice(i, i + want.length) };
      }
    }
  }
  return null;
}
async function arabic(seg, out, config, cacheDir) {
  // config.arabicWordSource: 'ai' (dipilih pemilik) = selalu suara AI Arab; 'qari' = rekaman per kata Quran.com bila ada
  const hit = config.arabicWordSource === 'qari' ? await findArabicWords(seg.text, seg.verses || [], cacheDir).catch(() => null) : null;
  if (hit) {
    const parts = [];
    for (const w of hit.words) {
      const cached = path.join(cacheDir, 'wbw-' + w.audio.replace(/[^\w.]/g, '_'));
      if (!fs.existsSync(cached)) {
        const res = await fetch('https://audio.qurancdn.com/' + w.audio);
        if (!res.ok) throw new Error('Rekaman kata gagal diunduh');
        fs.writeFileSync(cached, Buffer.from(await res.arrayBuffer()));
      }
      parts.push(cached);
    }
    const list = out + '.list.txt';
    fs.writeFileSync(list, parts.map((f) => `file '${f}'`).join('\n'));
    await run('ffmpeg', ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', list, '-af', 'loudnorm=I=-16:TP=-1.5:LRA=11', ...NORM, out]);
    return 'qari';
  }
  await tts(seg.text, out, config, config.arabicVoice || 'ar-SA-HamedNeural');
  return 'ai';
}

async function silence(ms, out) {
  await run('ffmpeg', ['-y', '-v', 'error', '-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=mono', '-t', String(ms / 1000), ...NORM, out]);
}

async function pool(items, n, fn) {
  let idx = 0;
  const workers = Array.from({ length: n }, async () => {
    while (idx < items.length) {
      const i = idx++;
      await fn(items[i], i);
    }
  });
  await Promise.all(workers);
}

/** Membuat file mp3. Mengembalikan { file, duration, chapters }. */
export async function renderAudio(doc, segments, config, workDir) {
  const dir = path.join(workDir, doc.slug);
  const cacheDir = path.join(workDir, '_murattal');
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  fs.mkdirSync(cacheDir, { recursive: true });

  const files = segments.map((_, i) => path.join(dir, String(i).padStart(4, '0') + '.wav'));
  const stats = { qari: 0, ai: 0 };
  await pool(segments, 6, async (s, i) => {
    if (s.kind === 'tts') await tts(s.text, files[i], config, null, !!s.trim);
    else if (s.kind === 'nama') await tts(s.text, files[i], config, config.arabicVoice || 'ar-SA-HamedNeural', true);
    else if (s.kind === 'ayah') await murattal(s.surah, s.ayah, files[i], config, cacheDir);
    else if (s.kind === 'arabic') stats[await arabic(s, files[i], config, cacheDir)]++;
    else await silence(s.ms, files[i]);
  });

  // Hitung penanda bab (waktu mulai setiap judul)
  const chapters = [];
  const marks = []; // [indeks blok, detik mulai]
  let lastB = null;
  let t = 0;
  for (let i = 0; i < segments.length; i++) {
    if (segments[i].chapter) chapters.push({ title: segments[i].chapter, start: Math.round(t) });
    if (segments[i].b != null && segments[i].b !== lastB) {
      marks.push([segments[i].b, Math.round(t * 10) / 10]);
      lastB = segments[i].b;
    }
    t += await ffprobeDuration(files[i]);
  }

  const list = path.join(dir, 'list.txt');
  fs.writeFileSync(list, files.map((f) => `file '${f}'`).join('\n'));
  const out = path.join(workDir, `${doc.slug}.mp3`);
  await run('ffmpeg', ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', list, '-c:a', 'libmp3lame', '-b:a', '64k', '-ar', '44100', '-ac', '1',
    '-metadata', `title=${doc.title}`, '-metadata', 'artist=Quran Inspiration', '-metadata', 'album=Inspirasi Quran', out], { maxBuffer: 1 << 26 });
  const duration = await ffprobeDuration(out);
  fs.rmSync(dir, { recursive: true, force: true });
  return { file: out, duration: Math.round(duration), chapters, marks, arabicWords: stats };
}

/** Klip pendek "Surat" + nama surat (suara AI Arab) untuk dicek pemilik di halaman admin. */
export async function renderNamaKlip(nomor, arab, config, workDir) {
  const segs = [
    { kind: 'tts', text: 'Surat', trim: true },
    { kind: 'nama', text: arab, trim: true },
  ];
  return renderAudio({ slug: `klip-${nomor}`, title: `Nama surat ${nomor}` }, segs, config, workDir);
}
