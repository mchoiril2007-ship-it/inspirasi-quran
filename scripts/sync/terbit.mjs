// Memindahkan naskah Pratinjau ke halaman tayang (content/surat), dipakai sinkron dan scripts/terbitkan-langsung.mjs.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const CONTENT = path.join(ROOT, 'content');
const SURAT_DIR = path.join(CONTENT, 'surat');
const PRATINJAU_DIR = path.join(CONTENT, 'pratinjau');
const PR_STATUS = path.join(CONTENT, 'pratinjau-status.json');
const AUDIO_PR = path.join(CONTENT, 'audio-pratinjau.json');
// Persetujuan yang diberikan pemilik lewat chat: { "<slug>": "<id file Drive>" }.
// Pratinjau dari file itu langsung tayang tanpa tombol Terbitkan, lalu slug-nya dihapus dari daftar.
export const LANGSUNG = path.join(CONTENT, 'terbit-langsung.json');

const readJson = (f, d) => {
  try {
    return JSON.parse(fs.readFileSync(f, 'utf8'));
  } catch {
    return d;
  }
};
const writeJson = (f, v) => fs.writeFileSync(f, JSON.stringify(v, null, 1) + '\n');

export function loadPreviews() {
  const docs = {};
  if (!fs.existsSync(PRATINJAU_DIR)) return docs;
  for (const f of fs.readdirSync(PRATINJAU_DIR).filter((f) => f.endsWith('.json'))) {
    const d = readJson(path.join(PRATINJAU_DIR, f), null);
    if (d) docs[d.slug] = d;
  }
  return docs;
}

export const bacaLangsung = () => readJson(LANGSUNG, {});

// setuju = { slug: modifiedTime } dari jembatan Google (tombol Terbitkan di admin)
export function terbitkanSemua(setuju = {}) {
  const hasil = [];
  const langsung = bacaLangsung();
  let ubahLangsung = false;
  for (const [slug, pre] of Object.entries(loadPreviews())) {
    const lewatAdmin = pre.source?.modifiedTime && setuju[slug] === pre.source.modifiedTime;
    const lewatChat = langsung[slug] && pre.source?.fileId === langsung[slug];
    if (!lewatAdmin && !lewatChat) continue;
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
    if (lewatChat) {
      delete langsung[slug];
      ubahLangsung = true;
    }
    hasil.push({ file: pre.source.fileName, slug, status: 'ok', message: (barus ? 'Surat baru diterbitkan dari Pratinjau (diberi penanda BARU)' : 'Versi baru diterbitkan dari Pratinjau') + (lewatChat && !lewatAdmin ? ', disetujui pemilik lewat chat' : '') });
  }
  if (ubahLangsung) writeJson(LANGSUNG, langsung);
  return hasil;
}
