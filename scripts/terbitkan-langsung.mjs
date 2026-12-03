// Terbitkan pratinjau yang sudah disetujui pemilik lewat chat (content/terbit-langsung.json) tanpa menunggu sinkron.
// Pakai: node scripts/terbitkan-langsung.mjs
import { terbitkanSemua, bacaLangsung } from './sync/terbit.mjs';
const hasil = terbitkanSemua({});
for (const h of hasil) console.log('terbit:', h.slug, '-', h.message);
const sisa = Object.keys(bacaLangsung());
if (sisa.length) console.log('menunggu sinkron (belum ada di Pratinjau):', sisa.join(', '));
