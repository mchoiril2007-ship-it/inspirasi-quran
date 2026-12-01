// Perbarui content/story-status.json: tiap surat → { hash, status: 'tayang' | 'draf', at }.
// 'tayang' = Story lolos pencocokan dengan materi di web (tayang otomatis); 'draf' = perlu dicek pemilik.
// `at` = kapan status/materi terakhir berubah (dipakai daftar "tayang otomatis 24 jam terakhir" di admin).
import fs from 'node:fs';
import path from 'node:path';
import { buatStory } from '../../lib/story.ts';
import SURAH from '../../lib/surah-data.mjs';

export function perbaruiStatusStory(root = process.cwd()) {
  const dir = path.join(root, 'content', 'surat');
  const file = path.join(root, 'content', 'story-status.json');
  let lama = {};
  try {
    lama = JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {}
  const baru = {};
  const sekarang = new Date().toISOString();
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.json'))) {
    const doc = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
    const s = SURAH.find((x) => x.number === doc.number);
    if (!s) continue;
    const st = buatStory(doc, { arab: s.arabic, nama: s.name }, null);
    const status = st.bersih ? 'tayang' : 'draf';
    const prev = lama[doc.slug];
    baru[doc.slug] = { hash: st.hash, status, at: prev && prev.hash === st.hash && prev.status === status ? prev.at : sekarang };
  }
  const isi = JSON.stringify(baru, null, 1) + '\n';
  let sama = false;
  try {
    sama = fs.readFileSync(file, 'utf8') === isi;
  } catch {}
  if (!sama) fs.writeFileSync(file, isi);
  return baru;
}

if (process.argv[1] && process.argv[1].endsWith('story-status.mjs')) {
  const r = perbaruiStatusStory();
  const v = Object.values(r);
  console.log(`Story: ${v.filter((x) => x.status === 'tayang').length} tayang otomatis, ${v.filter((x) => x.status === 'draf').length} draf`);
}
