/**
 * Jembatan Web "Quran Inspiration" <-> Google Drive, Google Sheets, YouTube.
 * Dijalankan sebagai akun Google pemilik. Tidak pernah memindahkan atau menghapus naskah.
 *
 * Aksi:
 *  GET  ?key=..&action=ping
 *  GET  ?key=..&action=list                 -> daftar naskah di folder "Inspirasi Quran"
 *  GET  ?key=..&action=download&id=FILE_ID  -> isi .docx (base64); Google Docs diekspor ke .docx
 *  GET  ?key=..&action=videos&handle=..     -> semua video channel YouTube
 *  GET  ?key=..&action=subscribers          -> isi Google Sheet pendaftar
 *  POST {key, action:'subscribe', name, email, whatsapp, page}
 *  POST {key, action:'uploadAudio', name, base64}  -> simpan ke subfolder "Audio"
 *  POST {key, action:'hit', slug, kind}  -> tambah hitungan baca/dengar/tonton
 *  GET  ?key=..&action=stats              -> semua hitungan
 *  GET  ?key=..&action=comments&slug=..   -> komentar satu surat (terbaru di atas)
 *  GET  ?key=..&action=allComments        -> semua komentar (untuk halaman admin)
 *  POST {key, action:'addComment', slug, name, text, ipHash}  -> tambah komentar (langsung tampil)
 *  POST {key, action:'deleteComment', id}  -> hapus komentar
 *  POST {key, action:'addSuggestion', name, contact, type, text, ipHash}  -> simpan saran (hanya terlihat di admin)
 *  GET  ?key=..&action=allSuggestions     -> semua saran (untuk halaman admin)
 *  POST {key, action:'setSuggestionStatus', id, status}  -> Baru / Sudah dibaca / Sudah ditanggapi
 *  POST {key, action:'deleteSuggestion', id}  -> hapus saran
 *  GET  ?key=..&action=pratinjauList     -> keputusan pemilik atas surat di Pratinjau ({setuju, tahan, catatan} per surat)
 *  POST {key, action:'pratinjauSet', slug, aksi, versi, catatan} -> aksi: terbitkan | tahan | catatan
 *  POST {key, action:'track', slug, m, u, p?} -> pelacak pembaca (tanpa data pribadi): tambah hitungan metrik m (u=1 bila unik hari itu)
 *  GET  ?key=..&action=trackReport&hari=N -> data pelacak N hari terakhir (untuk dasbor admin)
 *  GET  ?key=..&action=storyList          -> Story "1 Menit Memahami" draf yang sudah disetujui pemilik ({slug: hash})
 *  POST {key, action:'storySetuju', slug, hash, batal?} -> setujui (atau batalkan) Story draf untuk materi dengan hash itu
 *  GET  ?key=..&action=berandaGet         -> isi blok halaman depan (JSON) yang diatur dari halaman admin
 *  POST {key, action:'berandaSet', data} -> simpan isi blok halaman depan
 *  GET  ?key=..&action=namaSuratList      -> nomor surat yang nama Arabnya sudah disetujui pemilik
 *  POST {key, action:'namaSuratSet', number, approved}  -> setujui / batalkan pelafalan nama surat
 */

var KEY = 'GANTI_DENGAN_KUNCI_RAHASIA';
var FOLDER_ID = '1-1ZW84uj74cpH4s7Hq6HdzPzq7y4PitP'; // folder "Inspirasi Quran"
var SHEET_NAME = 'Pendaftar Web Quran Inspiration';

function doGet(e) {
  return handle_(e.parameter || {});
}

function doPost(e) {
  var body = {};
  try {
    body = JSON.parse(e.postData.contents);
  } catch (err) {
    return json_({ ok: false, error: 'JSON tidak valid' });
  }
  return handle_(body);
}

function handle_(p) {
  if (p.key !== KEY) return json_({ ok: false, error: 'Kunci salah' });
  try {
    switch (p.action) {
      case 'ping':
        return json_({ ok: true, folder: DriveApp.getFolderById(FOLDER_ID).getName() });
      case 'list':
        return json_({ ok: true, files: listNaskah_() });
      case 'download':
        return json_(download_(p.id));
      case 'videos':
        return json_(videos_(p.handle));
      case 'subscribe':
        return json_(subscribe_(p));
      case 'subscribers':
        return json_(subscribers_());
      case 'hit':
        return json_(hit_(p.slug, p.kind));
      case 'stats':
        return json_({ ok: true, stats: stats_(), satu: migrasiSelesai_() });
      case 'comments':
        return json_(comments_(p.slug));
      case 'allComments':
        return json_(allComments_());
      case 'addComment':
        return json_(addComment_(p));
      case 'deleteComment':
        return json_(deleteComment_(p.id));
      case 'addSuggestion':
        return json_(addSuggestion_(p));
      case 'allSuggestions':
        return json_(allSuggestions_());
      case 'setSuggestionStatus':
        return json_(setSuggestionStatus_(p.id, p.status));
      case 'deleteSuggestion':
        return json_(deleteSuggestion_(p.id));
      case 'pratinjauList':
        return json_(pratinjauList_());
      case 'pratinjauSet':
        return json_(pratinjauSet_(p.slug, p.aksi, p.versi, p.catatan));
      case 'track':
        return json_(track_(p.slug, p.m, p.u, p.p));
      case 'trackReport':
        return json_(trackReport_(p.hari));
      case 'storyList':
        return json_(storyList_());
      case 'storySetuju':
        return json_(storySetuju_(p.slug, p.hash, p.batal));
      case 'berandaGet':
        return json_(berandaGet_());
      case 'berandaSet':
        return json_(berandaSet_(p.data));
      case 'namaSuratList':
        return json_(namaSuratList_());
      case 'namaSuratSet':
        return json_(namaSuratSet_(p.number, p.approved));
      case 'uploadAudio':
        return json_(uploadAudio_(p.name, p.base64));
      default:
        return json_({ ok: false, error: 'Aksi tidak dikenal' });
    }
  } catch (err) {
    return json_({ ok: false, error: String(err && err.message ? err.message : err) });
  }
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

var NASKAH_TYPES = [
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.google-apps.document',
];

function listNaskah_() {
  var folder = DriveApp.getFolderById(FOLDER_ID);
  var out = [];
  var it = folder.getFiles();
  while (it.hasNext()) {
    var f = it.next();
    if (NASKAH_TYPES.indexOf(f.getMimeType()) < 0) continue;
    out.push({ id: f.getId(), name: f.getName(), mimeType: f.getMimeType(), modifiedTime: f.getLastUpdated().toISOString(), size: f.getSize() });
  }
  return out;
}

function download_(id) {
  var f = DriveApp.getFileById(id);
  // Pastikan file memang berada di folder naskah
  var parents = f.getParents();
  var inside = false;
  while (parents.hasNext()) if (parents.next().getId() === FOLDER_ID) inside = true;
  if (!inside) return { ok: false, error: 'File bukan bagian dari folder Inspirasi Quran' };
  var blob;
  if (f.getMimeType() === 'application/vnd.google-apps.document') {
    var url = 'https://docs.google.com/document/d/' + id + '/export?format=docx';
    blob = UrlFetchApp.fetch(url, { headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() } }).getBlob();
  } else {
    blob = f.getBlob();
  }
  return { ok: true, name: f.getName(), modifiedTime: f.getLastUpdated().toISOString(), base64: Utilities.base64Encode(blob.getBytes()) };
}

function videos_(handle) {
  handle = String(handle || '').replace(/^@/, '');
  var ch = YouTube.Channels.list('snippet,contentDetails', { forHandle: handle });
  if (!ch.items || !ch.items.length) {
    var search = YouTube.Search.list('snippet', { q: handle, type: 'channel', maxResults: 5 });
    return {
      ok: false,
      error: 'Channel @' + handle + ' tidak ditemukan',
      suggestions: (search.items || []).map(function (s) {
        return { id: s.snippet.channelId, title: s.snippet.channelTitle };
      }),
    };
  }
  var channel = ch.items[0];
  var uploads = channel.contentDetails.relatedPlaylists.uploads;
  var videos = [];
  var token;
  do {
    var res = YouTube.PlaylistItems.list('snippet,contentDetails,status', { playlistId: uploads, maxResults: 50, pageToken: token });
    (res.items || []).forEach(function (it) {
      if (it.status && it.status.privacyStatus === 'private') return;
      videos.push({
        id: it.contentDetails.videoId,
        title: it.snippet.title,
        description: String(it.snippet.description || '').slice(0, 2000),
        publishedAt: it.contentDetails.videoPublishedAt || it.snippet.publishedAt,
        thumbnail: it.snippet.thumbnails && (it.snippet.thumbnails.high || it.snippet.thumbnails.medium || it.snippet.thumbnails.default || {}).url,
      });
    });
    token = res.nextPageToken;
  } while (token && videos.length < 2000);
  // Tag video (diambil per 50 video)
  var byId = {};
  videos.forEach(function (v) {
    byId[v.id] = v;
  });
  for (var i = 0; i < videos.length; i += 50) {
    var ids = videos.slice(i, i + 50).map(function (v) {
      return v.id;
    });
    var vr = YouTube.Videos.list('snippet', { id: ids.join(','), maxResults: 50 });
    (vr.items || []).forEach(function (x) {
      if (byId[x.id]) byId[x.id].tags = (x.snippet.tags || []).slice(0, 40);
    });
  }
  // Playlist milik channel beserta isinya
  var playlists = [];
  var pt;
  do {
    var pl = YouTube.Playlists.list('snippet', { channelId: channel.id, maxResults: 50, pageToken: pt });
    (pl.items || []).forEach(function (p) {
      playlists.push({ id: p.id, title: p.snippet.title, videoIds: [] });
    });
    pt = pl.nextPageToken;
  } while (pt && playlists.length < 300);
  playlists.forEach(function (p) {
    var t;
    do {
      var r = YouTube.PlaylistItems.list('contentDetails', { playlistId: p.id, maxResults: 50, pageToken: t });
      (r.items || []).forEach(function (it) {
        p.videoIds.push(it.contentDetails.videoId);
      });
      t = r.nextPageToken;
    } while (t && p.videoIds.length < 1000);
  });
  return { ok: true, channel: { id: channel.id, title: channel.snippet.title, handle: channel.snippet.customUrl }, videos: videos, playlists: playlists };
}

function sheet_() {
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty('SHEET_ID');
  var ss = null;
  if (id) {
    try {
      ss = SpreadsheetApp.openById(id);
    } catch (e) {
      ss = null;
    }
  }
  if (!ss) {
    ss = SpreadsheetApp.create(SHEET_NAME);
    ss.getSheets()[0].appendRow(['Waktu', 'Nama', 'Email', 'WhatsApp', 'Halaman']);
    ss.getSheets()[0].setFrozenRows(1);
    props.setProperty('SHEET_ID', ss.getId());
  }
  return ss.getSheets()[0];
}

function subscribe_(p) {
  var name = String(p.name || '').trim().slice(0, 100);
  var email = String(p.email || '').trim().toLowerCase().slice(0, 150);
  var wa = String(p.whatsapp || '').trim().slice(0, 30);
  if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, error: 'Nama atau email tidak valid' };
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var sh = sheet_();
    var last = sh.getLastRow();
    if (last > 1) {
      var emails = sh.getRange(2, 3, last - 1, 1).getValues();
      for (var i = 0; i < emails.length; i++) {
        if (String(emails[i][0]).toLowerCase() === email) return { ok: true, duplicate: true };
      }
    }
    // Awali dengan apostrof bila diawali + atau = agar tidak dibaca sebagai rumus
    var safe = function (s) {
      return /^[=+\-@]/.test(s) ? "'" + s : s;
    };
    sh.appendRow([new Date(), safe(name), safe(email), safe(wa), safe(String(p.page || '').slice(0, 200))]);
    return { ok: true };
  } finally {
    lock.releaseLock();
  }
}

function subscribers_() {
  var sh = sheet_();
  var values = sh.getDataRange().getValues();
  var rows = values.slice(1).map(function (r) {
    return { time: r[0] instanceof Date ? r[0].toISOString() : String(r[0]), name: r[1], email: r[2], whatsapp: r[3], page: r[4] };
  });
  return { ok: true, sheetUrl: sh.getParent().getUrl(), rows: rows };
}

function audioFolder_() {
  var parent = DriveApp.getFolderById(FOLDER_ID);
  var it = parent.getFoldersByName('Audio');
  return it.hasNext() ? it.next() : parent.createFolder('Audio');
}

function uploadAudio_(name, base64) {
  if (!/^[a-z0-9\-]+\.mp3$/.test(name || '')) return { ok: false, error: 'Nama file audio tidak valid' };
  var folder = audioFolder_();
  var blob = Utilities.newBlob(Utilities.base64Decode(base64), 'audio/mpeg', name);
  var existing = folder.getFilesByName(name);
  if (existing.hasNext()) {
    var f = existing.next();
    Drive.Files.update({}, f.getId(), blob);
    return { ok: true, id: f.getId(), updated: true };
  }
  var created = folder.createFile(blob);
  return { ok: true, id: created.getId() };
}

// Penghitung baca/dengar/tonton per surat (disimpan di Script Properties)
function hit_(slug, kind) {
  if (!/^[a-z0-9\-]{2,40}$/.test(slug || '') || ['baca', 'dengar', 'tonton'].indexOf(kind) < 0) return { ok: false, error: 'Data tidak valid' };
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var props = PropertiesService.getScriptProperties();
    var k = 'stat:' + slug + ':' + kind;
    var n = (parseInt(props.getProperty(k) || '0', 10) || 0) + 1;
    props.setProperty(k, String(n));
    return { ok: true, count: n };
  } finally {
    lock.releaseLock();
  }
}

function stats_() {
  ensureMigrasi_();
  var satu = migrasiSelesai_();
  var all = PropertiesService.getScriptProperties().getProperties();
  var out = {};
  if (!satu) {
    Object.keys(all).forEach(function (k) {
      var m = k.match(/^stat:([a-z0-9\-]+):(baca|dengar|tonton)$/);
      if (!m) return;
      out[m[1]] = out[m[1]] || { baca: 0, dengar: 0, tonton: 0 };
      out[m[1]][m[2]] = parseInt(all[k], 10) || 0;
    });
  }
  // tambahan dari pelacak: Ringkas dibuka & Story dibuka (jumlah total sepanjang waktu)
  var sh = trackSheet_('StatistikTotal');
  var vals = sh.getDataRange().getValues();
  var iR = 2 + TRACK_METRICS.indexOf('r') * 2;
  var iS = 2 + TRACK_METRICS.indexOf('so') * 2;
  for (var i = 1; i < vals.length; i++) {
    var slug = String(vals[i][1] || '');
    if (!slug) continue;
    out[slug] = out[slug] || { baca: 0, dengar: 0, tonton: 0 };
    if (satu) {
      // satu sistem: baca/dengar/tonton juga dari lembar pelacak (sudah berisi angka lama sebagai angka awal)
      out[slug].baca = Number(vals[i][2 + TRACK_METRICS.indexOf('b') * 2]) || 0;
      out[slug].dengar = Number(vals[i][2 + TRACK_METRICS.indexOf('d') * 2]) || 0;
      out[slug].tonton = Number(vals[i][2 + TRACK_METRICS.indexOf('t') * 2]) || 0;
    }
    out[slug].ringkas = Number(vals[i][iR]) || 0;
    out[slug].story = Number(vals[i][iS]) || 0;
  }
  return out;
}

// ---------- Pelacak pembaca (tanpa data pribadi; disimpan di lembar "Statistik" dan "StatistikTotal") ----------
// Metrik: r=Ringkas dibuka, b=Baca dibuka, bs=Baca sampai akhir, t=video diputar, d=audio diputar, ds=audio selesai,
// so=Story dibuka, sl=Story sampai layar terakhir, p0..p7=pembaca tiap layar Story, ka/kl/kd/kb=klik Baca ayatnya/Baca lengkap/Dengarkan/Bagikan.
// Tiap metrik punya dua kolom: total dan unik (satu perangkat sekali per hari; ditentukan di sisi pengunjung, server tidak menyimpan ID perangkat).
var TRACK_METRICS = ['r', 'b', 'bs', 't', 'd', 'ds', 'so', 'sl', 'p0', 'p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'p7', 'ka', 'kl', 'kd', 'kb'];

function trackSheet_(name) {
  var ss = sheet_().getParent();
  var sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    var head = ['Tanggal', 'Surat'];
    TRACK_METRICS.forEach(function (m) {
      head.push(m + ' total', m + ' unik');
    });
    sh.appendRow(head);
    sh.setFrozenRows(1);
  }
  return sh;
}

function trackBump_(sh, tgl, slug, idx, u) {
  var last = sh.getLastRow();
  var row = -1;
  if (last > 1) {
    var keys = sh.getRange(2, 1, last - 1, 2).getValues();
    for (var i = keys.length - 1; i >= 0; i--) {
      if (Number(keys[i][0]) === tgl && keys[i][1] === slug) {
        row = i + 2;
        break;
      }
    }
  }
  if (row < 0) {
    var z = [tgl, slug];
    for (var j = 0; j < TRACK_METRICS.length * 2; j++) z.push(0);
    sh.appendRow(z);
    row = sh.getLastRow();
  }
  var rng = sh.getRange(row, 3 + idx * 2, 1, 2);
  var v = rng.getValues()[0];
  rng.setValues([[(Number(v[0]) || 0) + 1, (Number(v[1]) || 0) + (u ? 1 : 0)]]);
}

// ---------- Satukan penghitung lama (baca/dengar/tonton) ke pelacak baru ----------
// Sekali saja: angka lama menjadi angka awal "total" di lembar StatistikTotal (menimpa, bukan menambah, supaya tidak dihitung dua kali
// karena sampai saat ini tiap kejadian terkirim ke penghitung lama DAN pelacak). Cadangan angka lama disimpan di lembar "StatistikLama";
// data lama di Script Properties (stat:*) tidak dihapus. Sesudahnya web berhenti mengirim ke penghitung lama.
function migrasiSelesai_() {
  return PropertiesService.getScriptProperties().getProperty('statSatu') === '1';
}

function trackSet_(sh, tgl, slug, idx, nilai) {
  var last = sh.getLastRow();
  var row = -1;
  if (last > 1) {
    var keys = sh.getRange(2, 1, last - 1, 2).getValues();
    for (var i = keys.length - 1; i >= 0; i--) {
      if (Number(keys[i][0]) === tgl && keys[i][1] === slug) {
        row = i + 2;
        break;
      }
    }
  }
  if (row < 0) {
    var z = [tgl, slug];
    for (var j = 0; j < TRACK_METRICS.length * 2; j++) z.push(0);
    sh.appendRow(z);
    row = sh.getLastRow();
  }
  sh.getRange(row, 3 + idx * 2).setValue(nilai);
}

function ensureMigrasi_() {
  if (migrasiSelesai_()) return;
  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    if (migrasiSelesai_()) return;
    var props = PropertiesService.getScriptProperties();
    var all = props.getProperties();
    var lama = {};
    Object.keys(all).forEach(function (k) {
      var m = k.match(/^stat:([a-z0-9\-]+):(baca|dengar|tonton)$/);
      if (!m) return;
      lama[m[1]] = lama[m[1]] || { baca: 0, dengar: 0, tonton: 0 };
      lama[m[1]][m[2]] = parseInt(all[k], 10) || 0;
    });
    var waktu = new Date().toISOString();
    var ss = sheet_().getParent();
    var cad = ss.getSheetByName('StatistikLama');
    if (!cad) {
      cad = ss.insertSheet('StatistikLama');
      cad.appendRow(['Surat', 'Baca', 'Dengar', 'Tonton', 'Dipulihkan']);
      cad.setFrozenRows(1);
    }
    var tot = trackSheet_('StatistikTotal');
    Object.keys(lama).forEach(function (slug) {
      cad.appendRow([slug, lama[slug].baca, lama[slug].dengar, lama[slug].tonton, waktu]);
      trackSet_(tot, 0, slug, TRACK_METRICS.indexOf('b'), lama[slug].baca);
      trackSet_(tot, 0, slug, TRACK_METRICS.indexOf('d'), lama[slug].dengar);
      trackSet_(tot, 0, slug, TRACK_METRICS.indexOf('t'), lama[slug].tonton);
    });
    props.setProperty('statSatuWaktu', waktu);
    props.setProperty('statSatu', '1');
  } finally {
    lock.releaseLock();
  }
}

function track_(slug, m, u, p) {
  if (!/^[a-z0-9\-]{2,40}$/.test(slug || '')) return { ok: false, error: 'Data tidak valid' };
  var key = m === 'sp' ? 'p' + parseInt(p, 10) : String(m || '');
  var idx = TRACK_METRICS.indexOf(key);
  if (idx < 0) return { ok: false, error: 'Data tidak valid' };
  var unik = u === true || u === 1 || u === '1' || u === 'true';
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    var tgl = Number(Utilities.formatDate(new Date(), 'Asia/Jakarta', 'yyyyMMdd'));
    trackBump_(trackSheet_('Statistik'), tgl, slug, idx, unik);
    trackBump_(trackSheet_('StatistikTotal'), 0, slug, idx, unik);
    return { ok: true };
  } finally {
    lock.releaseLock();
  }
}

function trackReport_(hari) {
  var n = Math.max(1, Math.min(120, parseInt(hari, 10) || 70));
  var batas = Number(Utilities.formatDate(new Date(Date.now() - n * 86400000), 'Asia/Jakarta', 'yyyyMMdd'));
  var sh = trackSheet_('Statistik');
  var vals = sh.getDataRange().getValues();
  var rows = [];
  for (var i = 1; i < vals.length; i++) {
    if (Number(vals[i][0]) >= batas) rows.push(vals[i].map(function (x, k) { return k === 1 ? x : Number(x) || 0; }));
  }
  var tot = trackSheet_('StatistikTotal').getDataRange().getValues();
  var total = [];
  for (var j = 1; j < tot.length; j++) total.push(tot[j].map(function (x, k) { return k === 1 ? x : Number(x) || 0; }));
  var awal = [];
  var cad = PropertiesService.getScriptProperties().getProperty('statSatu') === '1' ? sheet_().getParent().getSheetByName('StatistikLama') : null;
  if (cad) {
    var cv = cad.getDataRange().getValues();
    for (var c = 1; c < cv.length; c++) awal.push({ slug: cv[c][0], baca: Number(cv[c][1]) || 0, dengar: Number(cv[c][2]) || 0, tonton: Number(cv[c][3]) || 0, waktu: String(cv[c][4]) });
  }
  return { ok: true, metrik: TRACK_METRICS, rows: rows, total: total, awal: awal };
}

// ---------- Komentar (disimpan di lembar "Komentar" pada Google Sheet yang sama) ----------
var LINK_RE = /(https?:\/\/|www\.|\b[a-z0-9][a-z0-9-]*\.(com|net|org|id|io|co|me|xyz|info|biz|ly|link|site|online|shop|store|app|dev|tv|cc|top|club|vip)\b|\bt\.me\/|\bwa\.me\/|bit\.ly|\bdot\s*(com|net|org)\b)/i;

function commentsSheet_() {
  var ss = sheet_().getParent();
  var sh = ss.getSheetByName('Komentar');
  if (!sh) {
    sh = ss.insertSheet('Komentar');
    sh.appendRow(['ID', 'Waktu', 'Surat', 'Nama', 'Komentar']);
    sh.setFrozenRows(1);
  }
  return sh;
}

function readComments_() {
  var values = commentsSheet_().getDataRange().getValues();
  var out = [];
  for (var i = 1; i < values.length; i++) {
    var r = values[i];
    if (!r[0]) continue;
    out.push({ id: String(r[0]), time: r[1] instanceof Date ? r[1].toISOString() : String(r[1]), slug: String(r[2]), name: String(r[3]), text: String(r[4]) });
  }
  out.sort(function (a, b) {
    return a.time < b.time ? 1 : a.time > b.time ? -1 : 0;
  });
  return out;
}

function comments_(slug) {
  if (!/^[a-z0-9\-]{2,40}$/.test(slug || '')) return { ok: false, error: 'Surat tidak valid' };
  var all = readComments_().filter(function (c) {
    return c.slug === slug;
  });
  return { ok: true, total: all.length, comments: all.slice(0, 300) };
}

function allComments_() {
  var all = readComments_();
  return { ok: true, total: all.length, comments: all.slice(0, 500) };
}

function addComment_(p) {
  var slug = String(p.slug || '');
  var name = String(p.name || '').replace(/[\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60);
  var text = String(p.text || '').replace(/[\u0000-\u0009\u000b-\u001f]/g, '').replace(/\n{3,}/g, '\n\n').trim().slice(0, 1000);
  if (!/^[a-z0-9\-]{2,40}$/.test(slug)) return { ok: false, error: 'Surat tidak valid' };
  if (!name || !text) return { ok: false, error: 'Nama dan komentar wajib diisi' };
  if (LINK_RE.test(name + ' ' + text)) return { ok: false, error: 'Komentar yang berisi tautan tidak bisa dikirim' };
  // Batas kiriman per perangkat: 3 per menit
  var cache = CacheService.getScriptCache();
  var rk = 'rl:' + String(p.ipHash || 'x').slice(0, 64);
  var now = Date.now();
  var hist = [];
  try {
    hist = JSON.parse(cache.get(rk) || '[]').filter(function (t) {
      return now - t < 60000;
    });
  } catch (e) {
    hist = [];
  }
  if (hist.length >= 3) return { ok: false, error: 'Terlalu cepat. Tunggu sebentar lalu kirim lagi.', limited: true };
  hist.push(now);
  cache.put(rk, JSON.stringify(hist), 90);
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var safe = function (v) {
      return /^[=+\-@]/.test(v) ? "'" + v : v;
    };
    var c = { id: Utilities.getUuid(), time: new Date().toISOString(), slug: slug, name: name, text: text };
    commentsSheet_().appendRow([c.id, new Date(c.time), slug, safe(name), safe(text)]);
    return { ok: true, comment: c };
  } finally {
    lock.releaseLock();
  }
}

function deleteComment_(id) {
  if (!/^[a-f0-9\-]{36}$/.test(id || '')) return { ok: false, error: 'ID tidak valid' };
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var sh = commentsSheet_();
    var ids = sh.getRange(1, 1, Math.max(1, sh.getLastRow()), 1).getValues();
    for (var i = ids.length - 1; i >= 1; i--) {
      if (String(ids[i][0]) === id) {
        sh.deleteRow(i + 1);
        return { ok: true };
      }
    }
    return { ok: true, missing: true };
  } finally {
    lock.releaseLock();
  }
}

// ---------- Saran (lembar "Saran" pada Google Sheet yang sama; tidak pernah ditampilkan ke publik) ----------
var SARAN_TYPES = ['Surat berikutnya', 'Tampilan', 'Isi', 'Lainnya'];
var SARAN_STATUS = ['Baru', 'Sudah dibaca', 'Sudah ditanggapi'];

function suggestionsSheet_() {
  var ss = sheet_().getParent();
  var sh = ss.getSheetByName('Saran');
  if (!sh) {
    sh = ss.insertSheet('Saran');
    sh.appendRow(['ID', 'Waktu', 'Nama', 'Kontak', 'Jenis', 'Saran', 'Status']);
    sh.setFrozenRows(1);
  }
  return sh;
}

function allSuggestions_() {
  var values = suggestionsSheet_().getDataRange().getValues();
  var out = [];
  for (var i = 1; i < values.length; i++) {
    var r = values[i];
    if (!r[0]) continue;
    out.push({ id: String(r[0]), time: r[1] instanceof Date ? r[1].toISOString() : String(r[1]), name: String(r[2]), contact: String(r[3]), type: String(r[4]), text: String(r[5]), status: String(r[6] || 'Baru') });
  }
  out.sort(function (a, b) {
    return a.time < b.time ? 1 : a.time > b.time ? -1 : 0;
  });
  return { ok: true, total: out.length, suggestions: out.slice(0, 500) };
}

function addSuggestion_(p) {
  var one = function (v, n) {
    return String(v || '').replace(/[\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
  };
  var name = one(p.name, 60);
  var contact = one(p.contact, 100);
  var type = SARAN_TYPES.indexOf(p.type) >= 0 ? p.type : 'Lainnya';
  var text = String(p.text || '').replace(/[\u0000-\u0009\u000b-\u001f]/g, '').replace(/\n{3,}/g, '\n\n').trim().slice(0, 2000);
  if (!text) return { ok: false, error: 'Saran wajib diisi' };
  var cache = CacheService.getScriptCache();
  var rk = 'rs:' + String(p.ipHash || 'x').slice(0, 64);
  var now = Date.now();
  var hist = [];
  try {
    hist = JSON.parse(cache.get(rk) || '[]').filter(function (t) {
      return now - t < 60000;
    });
  } catch (e) {
    hist = [];
  }
  if (hist.length >= 3) return { ok: false, error: 'Terlalu cepat. Tunggu sebentar lalu kirim lagi.', limited: true };
  hist.push(now);
  cache.put(rk, JSON.stringify(hist), 90);
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var safe = function (v) {
      return /^[=+\-@]/.test(v) ? "'" + v : v;
    };
    var id = Utilities.getUuid();
    suggestionsSheet_().appendRow([id, new Date(), safe(name), safe(contact), type, safe(text), 'Baru']);
    return { ok: true, id: id };
  } finally {
    lock.releaseLock();
  }
}

function setSuggestionStatus_(id, status) {
  if (!/^[a-f0-9\-]{36}$/.test(id || '') || SARAN_STATUS.indexOf(status) < 0) return { ok: false, error: 'Data tidak valid' };
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var sh = suggestionsSheet_();
    var ids = sh.getRange(1, 1, Math.max(1, sh.getLastRow()), 1).getValues();
    for (var i = 1; i < ids.length; i++) {
      if (String(ids[i][0]) === id) {
        sh.getRange(i + 1, 7).setValue(status);
        return { ok: true };
      }
    }
    return { ok: false, error: 'Saran tidak ditemukan' };
  } finally {
    lock.releaseLock();
  }
}

function deleteSuggestion_(id) {
  if (!/^[a-f0-9\-]{36}$/.test(id || '')) return { ok: false, error: 'ID tidak valid' };
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var sh = suggestionsSheet_();
    var ids = sh.getRange(1, 1, Math.max(1, sh.getLastRow()), 1).getValues();
    for (var i = ids.length - 1; i >= 1; i--) {
      if (String(ids[i][0]) === id) {
        sh.deleteRow(i + 1);
        return { ok: true };
      }
    }
    return { ok: true, missing: true };
  } finally {
    lock.releaseLock();
  }
}

// ---------- Pratinjau naskah baru: keputusan Terbitkan / Tahan + catatan ----------
function pratinjauList_() {
  var all = PropertiesService.getScriptProperties().getProperties();
  var out = { setuju: {}, tahan: {}, catatan: {} };
  Object.keys(all).forEach(function (k) {
    var m = k.match(/^pr:(setuju|tahan|catatan):([a-z0-9-]{1,60})$/);
    if (m) out[m[1]][m[2]] = all[k];
  });
  return { ok: true, setuju: out.setuju, tahan: out.tahan, catatan: out.catatan };
}

function pratinjauSet_(slug, aksi, versi, catatan) {
  if (!/^[a-z0-9-]{1,60}$/.test(String(slug || ''))) return { ok: false, error: 'Slug tidak valid' };
  var props = PropertiesService.getScriptProperties();
  if (aksi === 'catatan') {
    var c = String(catatan || '').slice(0, 500);
    if (c) props.setProperty('pr:catatan:' + slug, c);
    else props.deleteProperty('pr:catatan:' + slug);
    return pratinjauList_();
  }
  if (aksi !== 'terbitkan' && aksi !== 'tahan') return { ok: false, error: 'Aksi tidak dikenal' };
  var v = String(versi || '').slice(0, 60);
  if (!v) return { ok: false, error: 'Versi kosong' };
  if (aksi === 'terbitkan') {
    props.setProperty('pr:setuju:' + slug, v);
    props.deleteProperty('pr:tahan:' + slug);
  } else {
    props.setProperty('pr:tahan:' + slug, v);
    props.deleteProperty('pr:setuju:' + slug);
  }
  var c2 = String(catatan || '').slice(0, 500);
  if (c2) props.setProperty('pr:catatan:' + slug, c2);
  return pratinjauList_();
}

// ---------- Persetujuan Story "1 Menit Memahami" draf ----------
function storyList_() {
  var all = PropertiesService.getScriptProperties().getProperties();
  var out = {};
  Object.keys(all).forEach(function (k) {
    var m = k.match(/^story:([a-z0-9-]{1,60})$/);
    if (m) out[m[1]] = all[k];
  });
  return { ok: true, disetujui: out };
}

function storySetuju_(slug, hash, batal) {
  if (!/^[a-z0-9-]{1,60}$/.test(String(slug || ''))) return { ok: false, error: 'Slug tidak valid' };
  var props = PropertiesService.getScriptProperties();
  if (batal === true || batal === 'true') props.deleteProperty('story:' + slug);
  else {
    if (!/^[a-f0-9]{6,40}$/.test(String(hash || ''))) return { ok: false, error: 'Hash tidak valid' };
    props.setProperty('story:' + slug, String(hash));
  }
  return storyList_();
}

// ---------- Blok halaman depan (diatur dari halaman admin) ----------
function berandaGet_() {
  var raw = PropertiesService.getScriptProperties().getProperty('beranda');
  var data = null;
  try {
    data = raw ? JSON.parse(raw) : null;
  } catch (e) {
    data = null;
  }
  return { ok: true, data: data };
}

function berandaSet_(data) {
  var obj = typeof data === 'string' ? JSON.parse(data) : data;
  if (!obj || typeof obj !== 'object') return { ok: false, error: 'Data tidak valid' };
  var str = JSON.stringify(obj);
  if (str.length > 8000) return { ok: false, error: 'Data terlalu panjang' };
  PropertiesService.getScriptProperties().setProperty('beranda', str);
  return { ok: true, data: obj };
}

// ---------- Persetujuan pelafalan nama surat (suara Arab) ----------
function namaSuratList_() {
  var all = PropertiesService.getScriptProperties().getProperties();
  var out = [];
  Object.keys(all).forEach(function (k) {
    var m = k.match(/^nama:(\d{1,3})$/);
    if (m && all[k] === '1') out.push(parseInt(m[1], 10));
  });
  out.sort(function (a, b) {
    return a - b;
  });
  return { ok: true, disetujui: out };
}

function namaSuratSet_(number, approved) {
  var n = parseInt(number, 10);
  if (!(n >= 1 && n <= 114)) return { ok: false, error: 'Nomor surat tidak valid' };
  var props = PropertiesService.getScriptProperties();
  if (approved === true || approved === 'true' || approved === 1 || approved === '1') props.setProperty('nama:' + n, '1');
  else props.deleteProperty('nama:' + n);
  return namaSuratList_();
}

/** Jalankan sekali dari editor untuk memberi izin akses (tombol Run). */
function izinkanAkses() {
  Logger.log(DriveApp.getFolderById(FOLDER_ID).getName());
  Logger.log(sheet_().getParent().getUrl());
  Logger.log((YouTube.Channels.list('snippet', { mine: true }).items || []).length);
}
