// Cek ringkasan otomatis tiap surat:  node scripts/cek-ringkas.mjs
// (butuh Node 22.18+ karena memuat lib/ringkas.ts langsung)
import fs from 'node:fs';
import path from 'node:path';
import { buatRingkas } from '../lib/ringkas.ts';

const dir = path.join(process.cwd(), 'content', 'surat');
const docs = fs.readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'))).sort((a, b) => a.number - b.number);
const ya = '✓', tidak = '✗';
const rows = docs.map((d) => {
  const r = buatRingkas(d);
  if (!r) return [d.number, d.slug, tidak + ' (tidak tersedia)', '', '', '', '', ''];
  const peta = r.peta ? (r.peta.tipe === 'data' ? 'data' : 'gambar') : tidak;
  const h = r.hubungan ? (r.hubungan.tipe === 'satu' ? '1 kartu' : r.hubungan.sebelum && r.hubungan.sesudah ? '2 kartu' : '1 kartu (sisi tunggal)') : tidak;
  return [d.number, d.slug, ya, r.ayatKunci ? ya : '-', peta, h, r.penutup.length ? ya : tidak, r.kalimatEmas ? ya : tidak];
});
const head = ['No', 'Surat', 'Inti', 'Ayat kunci', 'Peta', 'Sebelum-sesudah', 'Penutup', 'Kalimat emas'];
const w = head.map((h, i) => Math.max(h.length, ...rows.map((r) => String(r[i]).length)));
const line = (r) => r.map((c, i) => String(c).padEnd(w[i])).join('  ');
console.log(line(head));
console.log(w.map((x) => '-'.repeat(x)).join('  '));
for (const r of rows) console.log(line(r));
const lengkap = rows.filter((r) => r[2] === ya && r[6] === ya).length;
console.log(`\nRingkasan tersedia: ${lengkap} dari ${rows.length} surat. Peta berupa data: ${rows.filter((r) => r[4] === 'data').length}, berupa gambar: ${rows.filter((r) => r[4] === 'gambar').length}.`);
