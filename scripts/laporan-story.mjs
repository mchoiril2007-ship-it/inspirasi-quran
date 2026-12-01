// Laporan kalimat penjelasan layar ayat Story:  node scripts/laporan-story.mjs  (Node 22.18+)
// Menampilkan yang berubah dari aturan lama (kalimat pertama paragraf pertama) ke aturan baru, dan yang tak menemukan kalimat pas.
import fs from 'node:fs';
import path from 'node:path';
import { buatStory } from '../lib/story.ts';
import SURAH from '../lib/surah-data.mjs';

const pilihan = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'content', 'story-penjelasan.json'), 'utf8'));
const dir = path.join(process.cwd(), 'content', 'surat');
const docs = fs.readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'))).sort((a, b) => a.number - b.number);
const KAL = (t) => t.replace(/\s+/g, ' ').trim().split(/(?<=[.!?]["”’)]?)\s+(?=[A-Z“"(‘])/).map((x) => x.trim()).filter(Boolean);
const HEAD = /^Ayat\s+(\d+)(?:\s*(?:-|–|sampai|dan)\s*(\d+))?(?:\s*\([^)]*\))?\s*:\s*(.+)$/i;
const sr = (n) => SURAH.find((x) => x.number === n);

const lama = (doc) => {
  const out = {};
  let ay = null;
  let ketemu = false;
  const i0 = doc.blocks.findIndex((b) => b.type === 'h2' && b.text.toLowerCase().includes('bedah surat'));
  for (let i = i0 + 1; i < doc.blocks.length && doc.blocks[i].type !== 'h2'; i++) {
    const b = doc.blocks[i];
    if (b.type === 'h3') {
      const m = b.text.match(HEAD);
      if (m) { ay = m[2] && +m[2] !== +m[1] ? `${m[1]}–${m[2]}` : m[1]; ketemu = false; }
    } else if (ay && !ketemu && b.type === 'p') { out[ay] = KAL(b.text)[0] || ''; ketemu = true; }
  }
  return out;
};

const baris = [];
const tak = [];
let total = 0;
for (const d of docs) {
  const s = sr(d.number);
  const st = buatStory(d, { arab: s.arabic, arti: s.meaning, ayat: s.ayat, nama: s.name }, null, pilihan[d.slug] || {});
  if (!st) continue;
  const lm = lama(d);
  for (const l of st.layar) {
    if (l.tipe !== 'ayat') continue;
    total++;
    if (!l.penjelasan) { tak.push(`- **${s.name}** Ayat ${l.ayat}: tidak menemukan kalimat yang pas (lama: "${lm[l.ayat] || '-'}")`); continue; }
    if ((lm[l.ayat] || '') !== l.penjelasan) baris.push(`| ${s.name} | ${l.ayat} | ${lm[l.ayat] || '-'} | ${l.penjelasan} | ${l.sumber === 'kunci' ? 'kalimat kunci' : 'uraian ayat'} |`);
  }
}
console.log(`# Kalimat penjelasan Story\n\nLayar ayat diperiksa: ${total}. Diganti: ${baris.length}. Tidak menemukan kalimat pas: ${tak.length}.\n\n| Surat | Ayat | Kalimat lama | Kalimat baru | Sumber |\n|---|---|---|---|---|\n${baris.join('\n')}\n\n## Perlu dicek (tidak menemukan kalimat pas)\n\n${tak.join('\n') || '(tidak ada)'}`);
