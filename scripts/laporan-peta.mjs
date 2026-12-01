// Laporan teks Peta Surat semua surat + daftar "perlu dicek":  node scripts/laporan-peta.mjs > laporan.md
import fs from 'node:fs';
import path from 'node:path';
import { buatRingkas } from '../lib/ringkas.ts';
const dir = path.join(process.cwd(), 'content', 'surat');
const docs = fs.readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'))).sort((a, b) => a.number - b.number);
const L = ['# Peta Surat: teks semua surat', '', '| No | Surat | Sebelumnya | Surat ini | Sesudahnya | Sumber |', '|---|---|---|---|---|---|'];
const F = [];
for (const d of docs) {
  const r = buatRingkas(d); if (!r) continue; const p = r.petaSurat;
  const ada = d.blocks.some((b) => b.type === 'h3' && /^hubungan dengan surat/i.test(b.text || ''));
  L.push(`| ${d.number} | ${d.name} | ${p.sebelum?.kalimat || '(surat pertama)'} | ${p.ini} | ${p.sesudah?.kalimat || '(surat terakhir)'} | ${ada ? 'diambil dari naskah (bagian Hubungan)' : 'disusun dari naskah'} |`);
  if (r.perluDicek.length) F.push(`- **${d.name}**: ${r.perluDicek.join('; ')}`);
}
L.push('', '## Surat yang ditandai "perlu dicek"', '', ...F);
console.log(L.join('\n'));
