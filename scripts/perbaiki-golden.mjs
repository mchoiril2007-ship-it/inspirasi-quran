// Sekali jalan: terapkan aturan golden sentence (lib/golden.mjs) ke isi yang sudah tersinkron,
// supaya naskah lama tidak perlu diunggah ulang. Aman dijalankan berulang.
import fs from 'node:fs';
import path from 'node:path';
import { tandaiGolden } from '../lib/golden.mjs';

for (const dir of ['content/surat', 'content/pratinjau']) {
  if (!fs.existsSync(dir)) continue;
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.json'))) {
    const file = path.join(dir, f);
    const doc = JSON.parse(fs.readFileSync(file, 'utf8'));
    const baru = tandaiGolden(doc.blocks);
    const n = baru.filter((b, i) => b !== doc.blocks[i]).length;
    if (!n) continue;
    doc.blocks = baru;
    fs.writeFileSync(file, JSON.stringify(doc, null, 1) + '\n');
    console.log(`${file}: ${n} kotak jadi golden sentence`);
  }
}
