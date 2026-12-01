// Membuat klip "Surat" + nama Arab untuk semua surat di web:  node scripts/klip-nama-surat.mjs [--force]
// (sinkron otomatis juga membuatnya untuk surat baru). Hasil: public/nama-surat/<nomor>.mp3 (+ index.json).
import fs from 'node:fs';
import path from 'node:path';
import { renderNamaKlip } from './sync/audio.mjs';
import { bacaKamus } from '../lib/nama-surat.mjs';

const root = process.cwd();
const config = JSON.parse(fs.readFileSync(path.join(root, 'content/config.json'), 'utf8'));
const kamus = bacaKamus();
const dir = path.join(root, 'public', 'nama-surat');
fs.mkdirSync(dir, { recursive: true });
const idxFile = path.join(dir, 'index.json');
const idx = fs.existsSync(idxFile) ? JSON.parse(fs.readFileSync(idxFile, 'utf8')) : {};
const docs = fs.readdirSync(path.join(root, 'content/surat')).filter((f) => f.endsWith('.json')).map((f) => JSON.parse(fs.readFileSync(path.join(root, 'content/surat', f), 'utf8'))).sort((a, b) => a.number - b.number);
const work = path.join(root, '.sync', 'klip');
fs.mkdirSync(work, { recursive: true });
let n = 0;
for (const d of docs) {
  const arab = kamus.nama[d.number];
  const file = path.join(dir, `${d.number}.mp3`);
  if (!arab || (!process.argv.includes('--force') && fs.existsSync(file) && idx[d.number] === arab)) continue;
  const r = await renderNamaKlip(d.number, arab, config, work);
  fs.copyFileSync(r.file, file);
  idx[d.number] = arab;
  fs.writeFileSync(idxFile, JSON.stringify(idx, null, 1) + '\n');
  n++;
  console.log(d.number, d.name, arab, r.duration + ' dtk');
}
console.log(`${n} klip dibuat`);
