// Membuat DRAF peta surat dari isi naskah saja:  node scripts/buat-draf-peta.mjs
// Hasil ke content/peta/_draf/<slug>.json (TIDAK dipakai web) dan content/peta/_draf/DAFTAR.md.
// Draf dipindah ke content/peta/ hanya setelah pemilik setuju. Tidak ada tafsir atau hubungan baru yang dikarang.
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const SURAT = path.join(ROOT, 'content', 'surat');
const PETA = path.join(ROOT, 'content', 'peta');
const DRAF = path.join(PETA, '_draf');
fs.mkdirSync(DRAF, { recursive: true });

const norm = (s) => s.toLowerCase().replace(/\s+/g, ' ').trim();
const WARNA = ['ungu', 'jingga', 'merah', 'hijau'];
const rentang = (a, b) => (b && +b !== +a ? `${a}-${b}` : `${a}`);
const dalam = (ayat, [lo, hi]) => ayat >= lo && ayat <= hi;
const parseRentang = (s) => {
  const m = String(s).match(/(\d+)\s*(?:-|–)?\s*(\d+)?/);
  return m ? [+m[1], +(m[2] || m[1])] : null;
};
const kalimat = (t) => t.split(/(?<=[.!?]["”’)]?)\s+(?=[A-Z“"(‘])/).map((x) => x.trim()).filter(Boolean);

const HEAD = /^Ayat\s+(\d+)(?:\s*(?:-|–|sampai|dan)\s*(\d+))?(?:\s*\([^)]*\))?\s*:\s*(.+)$/i;
const TITIK = /^([^:.]{2,45}):\s+ayat\s+(\d+)(?:\s*(?:-|–|sampai|dan|dengan)\s*(?:ayat\s+)?(\d+))?/i;

const catatan = [];
for (const f of fs.readdirSync(SURAT).filter((x) => x.endsWith('.json')).sort()) {
  const doc = JSON.parse(fs.readFileSync(path.join(SURAT, f), 'utf8'));
  const slug = doc.slug;
  if (fs.existsSync(path.join(PETA, `${slug}.json`))) continue; // sudah punya peta resmi
  const B = doc.blocks;
  const cat = [];

  // 1) judul ayat di Bedah Surat
  const bi = B.findIndex((b) => b.type === 'h2' && norm(b.text) === 'bedah surat');
  const ba = bi >= 0 ? B.slice(bi + 1) : [];
  const heads = [];
  for (const b of ba) {
    if (b.type === 'h2') break;
    if (b.type !== 'h3') continue;
    const m = b.text.match(HEAD);
    if (!m) continue;
    const a = +m[1], z = m[2] ? +m[2] : a;
    if (heads.some((h) => h.a === a)) { cat.push(`Judul ayat ${a} muncul dua kali; yang pertama dipakai.`); continue; }
    heads.push({ a, z, judul: m[3].trim() });
  }

  // 2) paragraf di bawah gambar peta (keterangan)
  const pi = B.findIndex((b) => b.type === 'h2' && norm(b.text) === 'peta surat');
  let pe = pi + 1;
  while (pe < B.length && B[pe].type !== 'h2') pe++;
  const blokPeta = pi >= 0 ? B.slice(pi + 1, pe) : [];
  const gi = blokPeta.findIndex((b) => b.type === 'image');
  const sesudahGambar = gi >= 0 ? blokPeta.slice(gi + 1).filter((b) => b.type === 'p' || b.type === 'li') : [];
  const tabel = blokPeta.find((b) => b.type === 'table');
  const barisTabel = tabel ? tabel.rows.map(([ay, teks]) => ({ r: parseRentang(ay), ayat: String(ay).replace(/\s+/g, ''), teks: String(teks).trim() })).filter((x) => x.r) : [];

  // isi satu bagian: baris dari tabel naskah bila ada, kalau tidak judul-judul ayat
  const isiUntuk = (lo, hi) => {
    if (barisTabel.length) {
      const r = barisTabel.filter((x) => x.r[0] >= lo && x.r[1] <= hi).map((x) => ({ ayat: x.ayat, teks: x.teks }));
      if (r.length) return r;
    }
    return heads.filter((h) => h.a >= lo && h.a <= hi).map((h) => ({ ayat: rentang(h.a, h.z), teks: h.judul }));
  };

  // 3) bagian: dari titik berlabel ("Pembuka: ayat 1 dan 2. …") bila ada; kalau tidak, satu bagian "Isi surat"
  const titik = sesudahGambar.map((b) => b.text.replace(/^•\s*/, '').trim()).map((t) => ({ t, m: t.match(TITIK) })).filter((x) => x.m);
  let bagian = [];
  if (titik.length >= 2) {
    bagian = titik.map(({ m }) => {
      const lo = +m[2], hi = +(m[3] || m[2]);
      return { judul: m[1].trim(), ayat: rentang(lo, hi), gaya: 'daftar', isi: isiUntuk(lo, hi) };
    }).filter((b) => b.isi.length);
    cat.push('Bagian diambil dari keterangan di bawah gambar peta.');
  }
  if (!bagian.length) {
    const lo = heads.length ? Math.min(...heads.map((h) => h.a)) : 1;
    const hi = heads.length ? Math.max(...heads.map((h) => h.z)) : (barisTabel.length ? Math.max(...barisTabel.map((x) => x.r[1])) : 1);
    const isi = isiUntuk(lo, hi);
    bagian = [{ judul: 'Isi surat', ayat: rentang(lo, hi), gaya: 'daftar', isi }];
    cat.push('Naskah tidak membagi surat ke bagian berlabel; semua ayat ditaruh dalam satu bagian "Isi surat". Pengelompokan perlu Anda atur.');
  }
  for (const b of bagian) if (b.isi.length >= 3 && b.isi.length <= 7) b.gaya = 'tangga'; // aturan tampilan sederhana; boleh diganti
  cat.push(barisTabel.length ? 'Isi tiap ayat dari tabel "Peta Surat" di naskah.' : 'Isi tiap ayat dari judul ayat di Bedah Surat (naskah ini tidak punya tabel peta).');

  // 4) benang: hanya bila tertulis jelas ("Ayat 1 dengan ayat 12." atau "(ayat 1-5 dan ayat 10-12)")
  const benang = [];
  for (const b of sesudahGambar) {
    const t = b.text.replace(/^•\s*/, '').trim();
    let m = t.match(/\(ayat\s+(\d+(?:\s*[-–]\s*\d+)?)\s+dan\s+ayat\s+(\d+(?:\s*[-–]\s*\d+)?)\)\s*:\s*(.+)$/i);
    let teks;
    if (m) teks = kalimat(m[3])[0];
    else {
      m = t.match(/^Ayat\s+(\d+(?:\s*[-–]\s*\d+)?)\s+(?:dengan|dan)\s+ayat\s+(\d+(?:\s*[-–]\s*\d+)?)\./i);
      if (m) teks = (kalimat(t)[1] || kalimat(t)[0]);
    }
    if (m && teks) benang.push({ warna: WARNA[benang.length % WARNA.length], dari: m[1].replace(/\s+/g, '').replace(/–/g, '-'), ke: m[2].replace(/\s+/g, '').replace(/–/g, '-'), teks });
  }
  cat.push(benang.length ? `${benang.length} benang diambil dari kalimat di naskah yang menyebut dua ayat/bagian berpasangan secara tegas.` : 'Tidak ada hubungan ayat yang tertulis tegas di naskah, jadi benang dikosongkan.');

  // 5) ayat kunci: ayat utama pertama di Bedah Surat (Arab dan terjemahan disalin dari blok ayat naskah)
  const ay = ba.find((b) => b.type === 'ayah');
  let ayatKunci;
  if (ay) {
    const arab = String(ay.arabic).split('\n').map((x) => x.trim()).filter(Boolean)[0];
    const segs = String(ay.translation || '').split(/\s(?=\(\d{1,3}\)\s)/).map((x) => x.trim()).filter(Boolean);
    const tr = (segs[0] || '').replace(/^\(\d{1,3}\)\s*/, '');
    ayatKunci = { ayat: ay.ayahs?.[0] ?? heads[0]?.a ?? 1, arab, terjemahan: tr };
  } else cat.push('Tidak ada blok ayat di Bedah Surat, ayat kunci dikosongkan.');

  const out = { ...(ayatKunci ? { ayatKunci } : {}), bagian, benang };
  fs.writeFileSync(path.join(DRAF, `${slug}.json`), JSON.stringify(out, null, 2) + '\n');
  catatan.push({ doc, out, cat });
}

const semuaSatuBagian = catatan.every((c) => c.out.bagian.length === 1);
const tanpaBenang = catatan.filter((c) => !c.out.benang.length).length;
const md = [
  '# Draf peta surat (menunggu persetujuan)',
  '',
  `Ringkasan: ${catatan.length} draf. ${semuaSatuBagian ? 'Semua draf berisi satu bagian "Isi surat"' : 'Sebagian draf punya beberapa bagian'} karena naskah ${semuaSatuBagian ? 'belum menulis pembagian bagian peta dengan label ayat yang tegas' : 'menulisnya'}; ${tanpaBenang} draf tanpa benang karena hubungan antar-ayat tidak tertulis tegas.`,
  'Peta yang paling bagus dibuat tangan (seperti content/peta/al-adiyat.json). Draf ini hanya titik awal.',
  '',
  'Draf ini dibuat otomatis HANYA dari isi naskah tiap surat. Belum dipakai web.',
  'Kalau Anda setuju, draf dipindah dari `content/peta/_draf/` ke `content/peta/` (nama file sama), dan tab Ringkas surat itu otomatis memakai peta berbentuk kartu, bukan gambar.',
  '',
  'Cara membaca: "Bagian" = kotak-kotak peta dari atas ke bawah. "Benang" = garis berwarna penanda ayat yang saling menjawab.',
  'Tidak ada tafsir baru dan tidak ada transliterasi Latin. Gaya tampilan (tangga/daftar) hanya aturan sederhana dan boleh diganti.',
  '',
];
for (const { doc, out, cat } of catatan) {
  md.push(`## ${doc.number}. ${doc.name} (${doc.slug})`, '');
  md.push(`- Ayat kunci: ${out.ayatKunci ? `ayat ${out.ayatKunci.ayat}` : 'tidak ada'}`);
  md.push(`- Bagian: ${out.bagian.map((b) => `${b.judul} (ayat ${b.ayat}, ${b.isi.length} baris)`).join('; ')}`);
  md.push(`- Benang: ${out.benang.length ? out.benang.map((b) => `${b.warna}: ayat ${b.dari} dan ${b.ke}`).join('; ') : 'tidak ada'}`);
  for (const c of cat) md.push(`- Catatan: ${c}`);
  md.push('');
}
fs.writeFileSync(path.join(DRAF, 'DAFTAR.md'), md.join('\n'));
console.log(`${catatan.length} draf dibuat di content/peta/_draf/`);
