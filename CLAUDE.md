# Quran Inspiration (web publik) — panduan untuk Claude Code

Pemilik proyek bukan orang IT. Ambil keputusan teknis sendiri; tanyakan hanya hal yang memengaruhi tampilan atau isi.
Balas dalam bahasa Indonesia yang sederhana. Proyek ini TERPISAH dari dashboard internal Quran Inspiration yang lama: jangan sentuh dashboard itu.

## Arsitektur (semua di cloud)
- **Web**: Next.js 15 (App Router) di Vercel. Push ke `main` = web terbit ulang otomatis.
- **Isi**: `content/surat/<slug>.json` (hasil ubah naskah), `content/videos.json`, `content/audio.json`, `content/config.json`.
  File-file ini DITULIS OLEH SINKRON OTOMATIS. Jangan edit manual isi naskah; ubah naskahnya di Google Drive.
- **Sinkron 2x sehari** (±04.41 & ±16.41 WIB, pilihan pemilik Des 2026; dulu 2x per jam; maks. 12 audio sekali jalan): `.github/workflows/sync.yml` → `scripts/sync/index.mjs`
  - Naskah: folder Drive "Inspirasi Quran" (id `1-1ZW84uj74cpH4s7Hq6HdzPzq7y4PitP`), .docx / Google Docs. Nama file dicocokkan ke surat (`lib/match.mjs`).
  - Ubah .docx → blok halaman: `scripts/sync/docx.mjs` + `scripts/sync/parse.mjs`.
  - Video: channel YouTube "M.Choiril Alam" `@quraninspiration` (`content/config.json` → `youtubeHandle`). Dicocokkan berurutan lewat
    judul → hashtag (#AlMunafiqun) → tag → playlist bernama surat → deskripsi ("Surat …"/"QS …"). Pencocokan manual:
    `content/video-manual.json` (`{"ID_VIDEO": "al-munafiqun"}`; `null` = sembunyikan). Kalau pemilik minta "video X masuk surat Y", isi file itu.
  - Audio: `scripts/sync/audio.mjs` — narasi suara AI Edge TTS laki-laki (`id-ID-ArdiNeural`, disetujui pemilik) + kamus pelafalan + murattal per ayat
    Syekh Yasser Ad-Dossary dari EveryAyah (`config.reciter` = `Yasser_Ad-Dussary_128kbps`),
    disimpan sebagai aset GitHub Release `audio` dan disalin ke subfolder Drive "Audio". Web memutarnya LANGSUNG dari GitHub Releases (`direct` di Track, hemat kuota Vercel; web sempat "temporarily paused" Des 2026 karena kuota gratis habis); Safari/iPhone, atau bila pemutaran langsung gagal, lewat `/api/audio/<slug>` (`pakaiLangsung` + `onError` di `components/AudioContext.tsx`).
  - Kamus pelafalan suara: `content/pelafalan.json` (`manual` = ditulis tangan, `otomatis` = istilah Arab baru dari naskah,
    ditambahkan sinkron). Hanya untuk suara, teks web tidak berubah. Aktif bila `config.ttsDictionary` = true.
    Contoh audio: `node scripts/sample-audio.mjs <slug> <voice> <kamus 1|0> <rate> <pitch> out.mp3` (lokal perlu `NODE_USE_ENV_PROXY=1`).
  - Kata Arab di dalam kalimat (kata kunci, dll.) dibacakan (`config.arabicWords` = true) dengan suara AI Arab
    `ar-SA-HamedNeural` (`arabicWordSource: 'ai'`, pilihan pemilik). Opsi `'qari'` = rekaman per kata Quran.com.
    Ayat utama tetap murattal utuh dari EveryAyah.
  - Nama surat di audio: `content/nama-surat-arab.json` (114 nama Arab berharakat lengkap + `disetujui`). Nama surat yang disetujui pemilik
    dibacakan suara AI Arab (`config.arabicVoice`) dari tulisan Arab, di mana pun muncul (judul, rujukan ayat, di tengah kalimat); kata "Surat" tetap suara Indonesia.
    Deteksi nama: `lib/nama-surat.mjs` (nama tanpa kata sandang seperti Nuh/Yusuf hanya dikenali setelah "Surat/Surah/QS"). Yang belum disetujui tetap pelafalan Indonesia (kamus pelafalan).
    Persetujuan: halaman admin → "Cek Pelafalan Nama Surat" (klip `public/nama-surat/<nomor>.mp3`, dibuat sinkron/`node scripts/klip-nama-surat.mjs`) →
    disimpan lewat jembatan Apps Script (`namaSuratList`/`namaSuratSet`) + `disetujui` di berkas; sinkron menggabungkan keduanya lalu membuat ulang audio yang terdampak.
  - Istilah Inggris di audio diganti padanan Indonesia lewat `content/pelafalan.json` → `manual` ("Golden Sentence" → "Kalimat kunci", dll.). Callout golden dibacakan "Kalimat kunci ayat …".
  - "Ikuti bacaan": tiap segmen audio diberi indeks blok (`b`); `renderAudio` mencatat `marks` [blok, detik] ke audio.json.
    Tab Baca (`components/ReadAlong.tsx`) menyorot blok `[data-b]` yang sedang dibacakan, gulir otomatis, ketuk paragraf = lompat.
    Audio diputar oleh satu pemutar global (`components/AudioContext.tsx`) + pemutar mini, tetap jalan saat pindah halaman.
  - Penghitung publik baca/dengar/tonton per surat: `/api/stats` (GET semua, POST {slug, kind}) → jembatan Apps Script
    aksi `hit`/`stats` (Script Properties). Ditampilkan oleh `components/Stats.tsx` di header surat & kartu beranda.
    Dibaca = tiap buka tab Baca, didengar = tiap mulai putar audio, ditonton = tiap putar video (orang sama bisa terhitung berkali-kali).
  - Status (gagal/peringatan, video tak cocok, waktu sinkron) ditulis ke branch `status` → dibaca halaman `/admin`.
- **Jembatan Google**: `apps-script/Code.gs` (Google Apps Script milik pemilik) untuk Drive, YouTube, dan Google Sheet pendaftar.
  Kunci rahasianya TIDAK ada di repo (repo ini publik).

- **Tab Ringkas** (`/surat/<slug>`): lapisan pertama untuk pembaca awam: inti pesan, peta surat, Golden Sentence tiap ayat/kelompok ayat (diberi nomor ayat; pemilik minta istilah "Golden Sentence", bukan "kalimat emas"), penutup + golden sentence penutup.
  Naskah lengkap pindah ke `/surat/<slug>/baca` (tab Baca). Kalau ringkasan tak tersedia (butuh minimal inti pesan + penutup), `/surat/<slug>` menampilkan Baca seperti dulu dan tab Ringkas disembunyikan.
  - Isi Ringkas TIDAK ditulis ulang: `lib/ringkas.ts` (`buatRingkas`) mengambilnya otomatis dari `content/surat/<slug>.json` (callout `key`, h2 "Peta Surat"/"Penutup", callout `golden` di Bedah Surat (per ayat) dan di Penutup). Tampilan: `components/Ringkas.tsx`.
  - `content/peta/<slug>.json` = peta berbentuk kartu (ayat kunci, bagian bergaya tangga/puncak/pasangan-akhir/daftar, benang warna). DITULIS TANGAN, tidak disentuh sinkron. Tanpa file ini peta tampil sebagai gambar dari naskah.
  - **Peta Surat** (di Ringkas, setelah Inti pesan): `buatPetaSurat` di `lib/ringkas.ts` → surat sebelumnya (kalimat hubungan) → kelompok ayat surat ini (peta tulisan tangan `content/peta/` atau judul ayat Bedah Surat) → surat sesudahnya.
    Kalimat hubungan diringkas otomatis dari "Hubungan dengan Surat Sebelum dan Sesudah"; perbaikan tulisan tangan: `content/peta-ringkas/<slug>.json` (`sebelum`/`sesudah`/`ini` `{kalimat}`; `ini` = penjelasan surat ini di bawah namanya, juga dari materi hubungan; `kelompok` `[{ayat,kalimat}]`, `dicek: true` = sudah diperiksa pemilik).
    Surat yang disusun dari judul ayat ditandai "Peta perlu dicek" di halaman admin.
  - Draf peta dari naskah: `node scripts/buat-draf-peta.mjs` → `content/peta/_draf/` (+ `DAFTAR.md`). Tidak dipakai web; pindahkan ke `content/peta/` hanya setelah pemilik setuju.
  - Cek ringkasan semua surat: `node scripts/cek-ringkas.mjs` (Node 22.18+).

- **Gaya halaman depan (Des 2026, ala apple.com/id, disetujui pemilik lewat mockup)**: layar 1 (logo, Story, pembuka abu + القرآن) JANGAN diubah. Pita "Juz … sudah lengkap" DILEPAS, lalu bagian "Baru Terbit" (`components/BaruTerbit.tsx`, kini tidak dipakai) JUGA DILEPAS (pemilik 28 Des 2026, mockup Opsi E): penandanya pindah ke "Surat tersedia" (`SuratSearch`): tombol **Terbaru** (bawaan aktif) mengurutkan kartu menurut `content/ditambahkan.json` (terbaru paling depan) dan kartu pertama diberi label "BARU/TERBARU · Hari ini/Kemarin/n hari lalu/tanggal" (`kapanTayang`, CSS `.urut-btn`, `.shelf-terbaru`); pilih juz = urut nomor. Menu juz tetap menandai tiap juz "✓ Lengkap" atau "n dari m". `scripts/terbitkan-dari-docx.mjs` kini juga mencatat waktu tayang surat baru di `content/ditambahkan.json` (format ISO UTC). Sesudahnya selang-seling terang/gelap, tiap bagian beda bentuk tulisan (CSS `.bv-*` di akhir `app/globals.css`):
  Surat tersedia = pengantar tengah "SURAT TERSEDIA / Pilih satu. Pahami utuh." (kartu tetap); Peta Surat = hitam bercahaya biru, rata kiri, "dulu." bergradasi (`bv-a`); Peta Hubungan = abu, tulisan "PETA HUBUNGAN / Tersambung." di ATAS kartu (pilihan pemilik), lalu cari/juz dan kartu (`bv-b`);
  Surat Pilihan = judul besar rata kiri + ubin navy/terang/hitam (`bv-c`); Video = hitam, video terbaru besar dengan judul di atas gambar (`bv-d`, `components/VideoTerbaru.tsx`); Tentang = angka "5" rujukan (`bv-e`); Langganan = biru tua (`SubscribeForm`, semua halaman).
- **Halaman depan** (`components/Beranda.tsx`, urutan pilihan pemilik Des 2026): Story → pembuka abu "Quran Inspiration" (TANPA tombol; jarak kaligrafi jangan dirapatkan) → daftar "Surat tersedia" (`SuratSearch`, dikirim lewat prop `daftar` dari `app/page.tsx`) → Peta Surat → Peta Hubungan → Surat Pilihan bertema → Video terbaru → Tentang.
  Blok sorotan juz/slide surat terbaru DIHAPUS (pemilik: sudah tercakup di daftar surat). Surat Pilihan = kartu tema ("Mulai dari yang kamu rasakan."): isi di `content/beranda.json` → `tematik` `[{judul, keterangan, surat:[slug]}]` (belum bisa diubah dari admin).
  Peta Surat & Peta Hubungan punya kolom "Cari surat" (nama/nomor) + menu tarik-turun "Semua juz" (`components/PetaGeser.tsx` prop `juzList`; kartu dibungkus `.peta-item` ber-`data-cari`/`data-juz`). Di bawah kartu ada titik geser ala apple.com (maks. 5 titik, aktif memanjang, ujung mengecil; bisa diketuk) MENGGANTIKAN tombol panah kiri/kanan (pilihan pemilik); komponen `components/TitikGeser.tsx`. Peta Surat & Peta Hubungan: titik di ATAS kartu (di bawah cari/juz, ukuran kecil `.peta-titik-atas`) karena kartunya panjang; "Surat tersedia": titik di BAWAH kartu (pilihan pemilik). Di HP (<760px) kartu "Surat tersedia" bergeser ala kartu "aplikasi terbaru": kartu tengah utuh, tetangga mengecil/meredup di belakang (efek di `SuratSearch`, kelas `.shelf-geser`; pilihan pemilik Des 2026). Peta Surat di beranda juga begitu (`PetaGeser` prop `geser`, kelas `.peta-geser`), plus kartu dipendekkan: gambar dipotong 330px dengan pudar + pil "Ketuk untuk lihat penuh" (GambarZoom), kalimat inti 2 baris (`.peta-pendek`). Peta Hubungan tetap seperti semula.
  Catatan lama: tiga blok berwarna ala apple.com (pembuka abu, sorotan juz navy, surat pilihan putih). Isi blok sorotan & surat pilihan
  bisa diganti pemilik di `/admin` → "Blok Halaman Depan"; disimpan di jembatan Apps Script (aksi `berandaGet`/`berandaSet`, Script Properties), bawaan di `content/beranda.json`.
  Butuh Code.gs terbaru ter-deploy. Tombol "Selengkapnya" mengirim event `qi-juz` ke `SuratSearch` (penyaring juz).
  Blok kedua (setelah pembuka) "Peta Surat" (abu, kartu geser `components/PetaGeser.tsx`): otomatis dari naskah ber-Peta Surat format baru ("Inti surat ini:" + sub-judul "Bagian-Bagian Surat" bergambar), `lib/petaBeranda.ts`, urut nomor surat; kartu: gambar/nama → `/surat/<slug>/baca#bagian-bagian-surat`; kartu `KartuPetaItem` hanya berisi peta. Tepat di bawahnya bagian terpisah "PETA HUBUNGAN / Lihat sambungannya." (gaya kepala sama, pilihan pemilik): kartu `KartuHubungan` memakai GAMBAR diagram hubungan asli dari naskah (sub-judul "Hubungan dengan Surat Sebelum dan Sesudah", `gambarHub` di `lib/petaBeranda.ts`; pemilik minta persis sama dengan naskah, jangan dibuat ulang; gambar Peta Surat dan Peta Hubungan bisa diketuk untuk diperbesar layar penuh: `components/GambarZoom.tsx`), cadangan diagram teks bila gambar tak ada (`components/KartuPeta.tsx`) → `#hubungan-dengan-surat-sebelum-dan-sesudah`. Gambar peta di `public/img` dirapikan (pinggir putih dipotong) supaya besar di HP.

- **1 Menit Memahami (Story)** `/story/<slug>` (`lib/story.ts`, `components/Story.tsx`): isi HANYA dari materi di web (Inti Pesan, Golden Sentence per ayat maks. 6 layar, Golden Sentence penutup), dikutip persis.
  Tiap kalimat dicocokkan lagi dengan materi (`verifikasi`); lolos = tayang otomatis, selain itu = draf di `/admin` ("Draf Story perlu dicek", tombol Setujui → Apps Script `storyList`/`storySetuju`, berlaku untuk hash materi itu).
  Sinkron memperbarui `content/story-status.json` (`scripts/sync/story-status.mjs`) untuk daftar "tayang otomatis 24 jam terakhir" di admin.

- **Pelacak pembaca**: `lib/tracker.ts` (klien) → `/api/track` → Apps Script `track` (lembar "Statistik" per hari-surat dan "StatistikTotal"; tanpa data pribadi, "unik" = perangkat pertama hari itu, ditentukan di sisi perangkat).
  Penghitung lama (`hit`, Script Properties `stat:<slug>:<jenis>`) disatukan ke lembar StatistikTotal sekali saja (`ensureMigrasi_` di Code.gs): angka lama jadi angka awal baca/dengar/tonton, cadangan di lembar "StatistikLama" + `content/cadangan/`; sesudahnya web berhenti mengirim `hit` (flag `satu` dari `/api/stats`).
  Metrik: Ringkas/Baca/Tonton/Dengarkan + Story per layar dan klik. Tampil ke publik lewat `/api/stats` (`components/Stats.tsx`), sakelar "Tampilkan jumlah pembaca di web" di `/admin`. Dasbor: `components/AdminDasbor.tsx` (Apps Script `trackReport`). Butuh Code.gs terbaru.

- **Pratinjau sebelum terbit**: naskah BARU dari Drive tidak langsung tayang. Sinkron menaruhnya di `content/pratinjau/<slug>.json` (+ `content/pratinjau-status.json`, audio di `content/audio-pratinjau.json`).
  Naskah yang sudah terbit lalu diubah: versi lama tetap tayang, versi baru masuk Pratinjau. Pratinjau tidak ikut `getDocs()` (beranda, menu, pencarian, Story, sitemap), alamatnya `/surat/pratinjau--<slug>` (dan `/story/…`, `/api/audio/…`)
  hanya terbuka bagi admin yang sudah login (`middleware.ts`, cookie `qi_adm` dipasang oleh `/api/admin`), `noindex`. Admin: bagian "Pratinjau" (tombol Terbitkan / Tahan dulu / Catatan → `/api/admin/pratinjau` → Apps Script `pratinjauList`/`pratinjauSet`).
  Sinkron berikutnya memindahkan pratinjau yang diterbitkan ke `content/surat` (`terbitkanPratinjau` di `scripts/sync/index.mjs`), memberi penanda BARU (surat baru) dan membawa audio yang sudah jadi.
  Kalau pemilik menyetujui lewat chat ("langsung terbitkan"), isi `content/terbit-langsung.json` (`{"<slug>": "<id file Drive>"}`): pratinjau dari file itu langsung tayang (`scripts/sync/terbit.mjs`), lalu slug-nya dihapus. Tanpa menunggu sinkron: `node scripts/terbitkan-langsung.mjs` lalu commit. Kalau file .docx yang sama persis dengan yang di Drive ada di tangan (mis. baru diunggah Claude): `node scripts/terbitkan-dari-docx.mjs <file.docx> <idFileDrive> <namaFile> <modifiedTime>` langsung menulis `content/surat` (sinkron berikutnya melihatnya "Tidak berubah"). Opsional: env `GH_DISPATCH_TOKEN` di Vercel (token GitHub, izin Actions) supaya Terbitkan langsung menjalankan sinkron.
- **Story antarsurat**: baris Story di paling atas beranda (`components/StoryRail.tsx`). "Story Hari Ini" (pilihan pemilik Des 2026): hanya 7 lingkaran, surat terbaru selalu ada + 6 lainnya bergilir tiap hari (WIB), lalu lingkaran "+n Lihat semua" yang membuka semua Story di baris yang sama. belum dilihat (cincin biru) di depan, sudah dilihat sampai layar penutup (hash isi sama) di ujung kanan, disimpan di perangkat (`lib/storySeen.ts`). Ketuk kanan di layar penutup / geser kiri → Story berikutnya sesuai urutan baris.

## Konten Instagram
- **Karosel "Peta Surat"** (pola disetujui pemilik Des 2026): `python3 scripts/karosel/peta.py <slug> <folder>/project <url_blob_gambar_peta> <Prefix>` membuat artboard 1080x1350 untuk kanvas Design: sampul = gambar Peta Surat asli (gambar ke-2 di `public/img/surat/<slug>/`, diunggah dulu sebagai aset kanvas), satu slide per paragraf "Bagian-Bagian Surat", hubungan surat sebelum/sesudah, penutup Golden Sentence + QR ke `/surat/<slug>`. Semua kalimat dikutip persis.
- **Karosel Harian Juz 30** (peta, kanvas `c18ecb83-906b-4f38-82c6-5cdfa2823dfc`): tugas terjadwalnya DIHENTIKAN pemilik 28 Des 2026.
- **Karosel "1 Menit Memahami"** (format lama, pilihan pemilik 28 Des 2026): `python3 scripts/karosel/menit.py <slug> <folder>/project <Prefix>`: sampul, esensi (callout key), slide per ayat = judul ayat + terjemahan Kemenag + label INSPIRASI + Golden Sentence (TANPA tulisan Arab ayat), penutup + QR. Kanvas harian: `a720ea62-af2e-4898-bf84-3328818cacb4` (https://claude.ai/artifact/MdzPWS9Wxzn3z3rbTtQtRH), mulai Al-Lahab (111) lalu MUNDUR satu surat per hari (±04.55 WIB, tugas terjadwal) sampai An-Naba' (78). An-Nas, Al-Falaq, Al-Ikhlas sudah dibuat pemilik sendiri.
## Rahasia (secret)
- GitHub Actions secrets: `BRIDGE_KEY` (wajib), opsional `BRIDGE_URL` (default: `content/config.json` → `bridgeUrl`) dan `VERCEL_DEPLOY_HOOK`.
- Vercel env: `BRIDGE_KEY`, `ADMIN_PASSWORD` (URL jembatan dibaca dari `content/config.json`).
Jangan pernah menulis nilai rahasia ke file repo, commit, atau chat.

## Tugas umum
- **Persetujuan**: DIMATIKAN atas permintaan pemilik (`content/persetujuan.json` → `wajib: false`). Pemilik sendiri yang mengontrol surat mana yang ditaruh di folder Drive; semua naskah di sana langsung tayang. Ubah `wajib` ke `true` untuk mengaktifkan lagi (hanya slug di `disetujui` yang tayang).
- Menambah surat: cukup taruh naskah di folder Drive "Inspirasi Quran" dengan nama surat di nama file. Tunggu sampai sinkron berikutnya (2x sehari).
  Untuk mempercepat: jalankan workflow "Sinkron otomatis" (tab Actions → Run workflow), atau `gh workflow run sync.yml`.
- Mengubah tampilan: `app/globals.css` (warna brand teal #1A7A6E, oranye #C45000), komponen di `components/`.
- Menambah alias nama surat: `data/surah.tsv` lalu `node scripts/gen-surah-data.mjs`.
- Uji: `npm install && npm run build`. Uji parser: lihat `scripts/sync/fixtures/`.
