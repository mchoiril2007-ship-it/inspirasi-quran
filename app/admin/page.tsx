'use client';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import AdminDasbor from '@/components/AdminDasbor';

type Row = { time: string; name: string; email: string; whatsapp: string; page: string };
type Item = { file?: string; slug?: string; status: string; message: string };
const TARGET = 200;
const dt = (s?: string) => (s ? new Date(s).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Jakarta' }) + ' WIB' : '-');

function toCsv(rows: Row[]) {
  const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  return ['Waktu,Nama,Email,WhatsApp,Halaman', ...rows.map((r) => [r.time, r.name, r.email, r.whatsapp, r.page].map(esc).join(','))].join('\n');
}

type Bf = { tampilkanPembaca: boolean; sorotan: { aktif: boolean; label: string; judul: string; kalimat: string; juz: number; tombolSelengkapnya: string; tombolDengarkan: string; slugDengarkan: string; daftarSurat: string }; pilihan: { slug: string; tema: string } };

function BerandaForm({ pw, awal, docs }: { pw: string; awal: Bf; docs: { slug: string; name: string; number: number }[] }) {
  const [f, setF] = useState<Bf>(awal);
  const [msg, setMsg] = useState('');
  const [ok, setOk] = useState(true);
  const [busy, setBusy] = useState(false);
  const s = f.sorotan;
  const setS = (k: keyof Bf['sorotan'], v: string | number) => setF((c) => ({ ...c, sorotan: { ...c.sorotan, [k]: v } }));
  async function simpan(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg('');
    try {
      const r = await fetch('/api/admin/beranda', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: pw, data: f }) });
      const d = await r.json();
      if (!d.ok) throw new Error(d.error);
      setF(d.data);
      setOk(true);
      setMsg('Tersimpan. Halaman depan ikut berubah dalam ±1 menit.');
    } catch (er: any) {
      setOk(false);
      setMsg(er.message || 'Gagal menyimpan');
    } finally {
      setBusy(false);
    }
  }
  return (
    <form onSubmit={simpan} className="list" style={{ padding: 16 }}>
      <label style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 16, marginBottom: 14 }}>
        <input type="checkbox" checked={f.tampilkanPembaca !== false} onChange={(e) => setF((c) => ({ ...c, tampilkanPembaca: e.target.checked }))} style={{ width: 20, height: 20 }} />
        Tampilkan jumlah pembaca di web
      </label>
      <b>Blok sorotan (biru tua)</b>
      <div className="field">
        <label htmlFor="b-mode">Isi blok sorotan</label>
        <select id="b-mode" value={s.aktif ? 'pengumuman' : 'terbaru'} onChange={(e) => setF((c) => ({ ...c, sorotan: { ...c.sorotan, aktif: e.target.value === 'pengumuman' } }))}>
          <option value="pengumuman">Pengumuman aktif (isi di bawah)</option>
          <option value="terbaru">Tampilkan surat terbaru otomatis</option>
        </select>
      </div>
      <div className="field">
        <label htmlFor="b-label">Label kecil</label>
        <input id="b-label" value={s.label} onChange={(e) => setS('label', e.target.value)} maxLength={30} />
      </div>
      <div className="field">
        <label htmlFor="b-judul">Judul</label>
        <input id="b-judul" value={s.judul} onChange={(e) => setS('judul', e.target.value)} maxLength={60} required />
      </div>
      <div className="field">
        <label htmlFor="b-kal">Kalimat (tulis {'{jumlah}'} untuk jumlah surat otomatis)</label>
        <input id="b-kal" value={s.kalimat} onChange={(e) => setS('kalimat', e.target.value)} maxLength={200} required />
      </div>
      <div className="field">
        <label htmlFor="b-juz">Juz yang disorot (1–30; kosongkan untuk semua juz). Tombol "Selengkapnya" menyaring daftar ke juz ini</label>
        <input id="b-juz" type="number" min={1} max={30} value={s.juz || ''} onChange={(e) => setS('juz', e.target.value === '' ? 0 : Number(e.target.value))} />
      </div>
      <div className="field">
        <label htmlFor="b-daftar">Surat yang ditampilkan di visual (opsional, pisahkan koma, contoh: al-qadr, al-asr). Kosong = semua surat di juz itu</label>
        <input id="b-daftar" value={s.daftarSurat} onChange={(e) => setS('daftarSurat', e.target.value)} maxLength={400} />
      </div>
      <div className="field">
        <label htmlFor="b-t1">Tulisan tombol terisi</label>
        <input id="b-t1" value={s.tombolSelengkapnya} onChange={(e) => setS('tombolSelengkapnya', e.target.value)} maxLength={30} />
      </div>
      <div className="field">
        <label htmlFor="b-t2">Tulisan tombol "Dengarkan"</label>
        <input id="b-t2" value={s.tombolDengarkan} onChange={(e) => setS('tombolDengarkan', e.target.value)} maxLength={30} />
      </div>
      <div className="field">
        <label htmlFor="b-sd">Tombol "Dengarkan" membuka surat</label>
        <select id="b-sd" value={s.slugDengarkan} onChange={(e) => setS('slugDengarkan', e.target.value)}>
          <option value="">Otomatis (surat pertama yang disorot)</option>
          {docs.map((d) => (
            <option key={d.slug} value={d.slug}>
              {d.number}. {d.name}
            </option>
          ))}
        </select>
      </div>
      <b style={{ marginTop: 12, display: 'block' }}>Blok surat pilihan (putih)</b>
      <div className="field">
        <label htmlFor="b-pil">Surat pilihan</label>
        <select id="b-pil" value={f.pilihan.slug} onChange={(e) => setF((c) => ({ ...c, pilihan: { ...c.pilihan, slug: e.target.value } }))}>
          {docs.map((d) => (
            <option key={d.slug} value={d.slug}>
              {d.number}. {d.name}
            </option>
          ))}
        </select>
      </div>
      <div className="field">
        <label htmlFor="b-tema">Judul tema (kosongkan untuk memakai judul dari naskah)</label>
        <input id="b-tema" value={f.pilihan.tema} onChange={(e) => setF((c) => ({ ...c, pilihan: { ...c.pilihan, tema: e.target.value } }))} maxLength={160} />
      </div>
      <button className="btn btn-teal" disabled={busy}>
        {busy ? 'Menyimpan…' : 'Simpan blok halaman depan'}
      </button>
      {msg ? <p className={`form-msg ${ok ? '' : 'err'}`}>{msg}</p> : null}
    </form>
  );
}

function PratinjauItem({ x, pw }: { x: any; pw: string }) {
  const [catatan, setCatatan] = useState<string>(x.catatan || '');
  const [label, setLabel] = useState<string>(x.label);
  const [msg, setMsg] = useState('');
  const [ok, setOk] = useState(true);
  const [busy, setBusy] = useState(false);
  async function aksi(a: 'terbitkan' | 'tahan' | 'catatan') {
    setBusy(true);
    setMsg('');
    try {
      const r = await fetch('/api/admin/pratinjau', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: pw, slug: x.slug, aksi: a, versi: x.versi, catatan }) });
      const d = await r.json();
      if (!d.ok) throw new Error(d.error);
      if (d.status) setLabel(d.status);
      setOk(true);
      setMsg(d.pesan || 'Tersimpan.');
    } catch (e: any) {
      setOk(false);
      setMsg(e.message || 'Gagal');
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="row story-draf-row">
      <b>
        {x.number}. {x.name}
      </b>
      <small>
        {x.baruSurat ? 'Surat baru' : 'Versi baru dari surat yang sudah terbit'} · masuk {dt(x.masuk)} · {label} · {x.audio === 'siap' ? 'Audio siap' : 'Audio sedang dibuat'}
      </small>
      <p style={{ margin: '8px 0' }}>
        <a href={x.tautan} target="_blank" rel="noreferrer">
          Buka pratinjau ›
        </a>
      </p>
      <textarea value={catatan} onChange={(e) => setCatatan(e.target.value)} rows={2} maxLength={500} placeholder="Catatan koreksi (opsional)" style={{ width: '100%', borderRadius: 12, border: '1px solid var(--line)', padding: '10px 12px', font: 'inherit', background: 'var(--card)', color: 'var(--text)' }} />
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>
        <button className="btn btn-teal" disabled={busy} onClick={() => aksi('terbitkan')}>
          Terbitkan
        </button>
        <button className="btn" disabled={busy} onClick={() => aksi('tahan')}>
          Tahan dulu
        </button>
        <button className="btn" disabled={busy} onClick={() => aksi('catatan')}>
          Simpan catatan
        </button>
      </div>
      {msg ? <p className={`form-msg ${ok ? '' : 'err'}`}>{msg}</p> : null}
    </div>
  );
}

function StoryDraf({ x, pw, onDone }: { x: any; pw: string; onDone: () => void }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  async function setujui() {
    setBusy(true);
    setErr('');
    try {
      const r = await fetch('/api/admin/story', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: pw, slug: x.slug, hash: x.hash }) });
      const d = await r.json();
      if (!d.ok) throw new Error(d.error);
      onDone();
    } catch (e: any) {
      setErr(e.message || 'Gagal menyimpan');
    } finally {
      setBusy(false);
    }
  }
  const ins = x.layar.filter((l: any) => l.tipe === 'inspirasi');
  const pen = x.layar.find((l: any) => l.tipe === 'penutup');
  return (
    <div className="row story-draf-row">
      <b>
        {x.number}. {x.name}
      </b>
      <ul className="story-masalah">
        {x.masalah.map((m: any, i: number) => (
          <li key={i}>
            <b>{m.bagian}:</b> {m.pesan}
          </li>
        ))}
      </ul>
      <div className="story-banding">
        <div>
          <small>Story (yang akan tayang)</small>
          <p><i>Esensi</i> {x.esensi.length ? x.esensi.join(' ') : '(kosong)'}</p>
          {ins.length ? ins.map((l: any, i: number) => <p key={i}><i>Ayat {l.ayat}</i> {l.teks}</p>) : <p><i>Inspirasi</i> (kosong)</p>}
          <p><i>Penutup</i> {pen?.teks || '(kosong)'}</p>
        </div>
        <div>
          <small>Sumber di web (tab Baca)</small>
          <p><i>Inti Pesan</i> {x.sumber.inti || '(tidak ditemukan)'}</p>
          {x.sumber.golden.length ? x.sumber.golden.map((g: any, i: number) => <p key={i}><i>Ayat {g.ayat}</i> {g.teks}</p>) : <p><i>Golden Sentence ayat</i> (tidak ditemukan)</p>}
          <p><i>Golden penutup</i> {x.sumber.penutup || '(tidak ditemukan)'}</p>
        </div>
      </div>
      <button className="btn btn-teal" onClick={setujui} disabled={busy}>
        {busy ? 'Menyimpan…' : 'Setujui'}
      </button>
      {err ? <p className="form-msg err">{err}</p> : null}
    </div>
  );
}

export default function Admin() {
  const [pw, setPw] = useState('');
  const [data, setData] = useState<any>(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const [removing, setRemoving] = useState('');
  const [savingS, setSavingS] = useState('');
  const [savingN, setSavingN] = useState(0);
  const [playN, setPlayN] = useState(0);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  async function load(password: string) {
    setBusy(true);
    setErr('');
    try {
      const r = await fetch('/api/admin', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password }) });
      const d = await r.json();
      if (!d.ok) throw new Error(d.error);
      setData(d);
      sessionStorage.setItem('qi-admin', password);
      const lanjut = new URLSearchParams(window.location.search).get('lanjut');
      if (lanjut && lanjut.startsWith('/')) window.location.href = lanjut;
    } catch (e: any) {
      setErr(e.message || 'Gagal memuat');
      sessionStorage.removeItem('qi-admin');
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    const saved = sessionStorage.getItem('qi-admin');
    if (saved) {
      setPw(saved);
      load(saved);
    }
  }, []);

  if (!data) {
    return (
      <div className="wrap admin">
        <form
          className="login"
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            load(pw);
          }}
        >
          <h1>Admin</h1>
          <div className="field">
            <label htmlFor="pw">Kata sandi</label>
            <input id="pw" type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="current-password" required />
          </div>
          <button className="btn btn-teal" disabled={busy}>
            {busy ? 'Memuat…' : 'Masuk'}
          </button>
          {err ? <p className="form-msg err">{err}</p> : null}
        </form>
      </div>
    );
  }

  const rows: Row[] = data.subscribers?.rows || [];
  const comments: { id: string; time: string; slug: string; name: string; text: string }[] = data.comments?.comments || [];
  type Sg = { id: string; time: string; name: string; contact: string; type: string; text: string; status: string };
  const sugg: Sg[] = data.suggestions?.suggestions || [];
  const baru = sugg.filter((x) => x.status === 'Baru').length;
  async function saranOp(x: Sg, op: 'status' | 'delete', status?: string) {
    if (op === 'delete' && !window.confirm(`Hapus saran${x.name ? ` dari "${x.name}"` : ''}? Saran hilang permanen dan tidak bisa dikembalikan.`)) return;
    setSavingS(x.id);
    try {
      const r = await fetch('/api/admin/saran', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: pw, id: x.id, op, status }) });
      const d = await r.json();
      if (!d.ok) throw new Error(d.error);
      setData((cur: any) => {
        const list = cur.suggestions.suggestions;
        return { ...cur, suggestions: { ...cur.suggestions, total: op === 'delete' ? Math.max(0, (cur.suggestions.total || 1) - 1) : cur.suggestions.total, suggestions: op === 'delete' ? list.filter((y: Sg) => y.id !== x.id) : list.map((y: Sg) => (y.id === x.id ? { ...y, status } : y)) } };
      });
    } catch (e: any) {
      window.alert(e.message || 'Gagal menyimpan. Coba lagi.');
    } finally {
      setSavingS('');
    }
  }
  type Ns = { number: number; slug: string; latin: string; arab: string; klip: string | null; disetujui: boolean };
  const namaSurat: Ns[] = data.namaSurat || [];
  const nsOk = namaSurat.filter((x) => x.disetujui).length;
  function putar(x: Ns) {
    if (!x.klip) return;
    audioRef.current?.pause();
    if (playN === x.number) {
      setPlayN(0);
      return;
    }
    const a = new Audio(x.klip);
    audioRef.current = a;
    a.onended = () => setPlayN(0);
    a.onerror = () => setPlayN(0);
    setPlayN(x.number);
    a.play().catch(() => setPlayN(0));
  }
  async function setujuiNama(x: Ns, approved: boolean) {
    setSavingN(x.number);
    try {
      const r = await fetch('/api/admin/nama-surat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: pw, number: x.number, approved }) });
      const d = await r.json();
      if (!d.ok) throw new Error(d.error);
      setData((cur: any) => ({ ...cur, namaSurat: cur.namaSurat.map((y: Ns) => (y.number === x.number ? { ...y, disetujui: approved } : y)) }));
    } catch (e: any) {
      window.alert(e.message || 'Gagal menyimpan. Coba lagi.');
    } finally {
      setSavingN(0);
    }
  }
  const nameOf = (slug: string) => data.docs.find((d: any) => d.slug === slug)?.name || slug;
  async function removeComment(c: { id: string; name: string }) {
    if (!window.confirm(`Hapus komentar dari "${c.name}"? Komentar langsung hilang dari web dan tidak bisa dikembalikan.`)) return;
    setRemoving(c.id);
    try {
      const r = await fetch('/api/admin/comments', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: pw, id: c.id }) });
      const d = await r.json();
      if (!d.ok) throw new Error(d.error);
      setData((cur: any) => ({ ...cur, comments: { ...cur.comments, total: Math.max(0, (cur.comments.total || 1) - 1), comments: cur.comments.comments.filter((x: any) => x.id !== c.id) } }));
    } catch (e: any) {
      window.alert(e.message || 'Komentar gagal dihapus. Coba lagi.');
    } finally {
      setRemoving('');
    }
  }
  const st = data.status;
  const problems: Item[] = [...(st?.naskah || []), ...(st?.audio || [])].filter((x: Item) => x.status !== 'ok');
  const download = () => {
    const blob = new Blob(['﻿' + toCsv(rows)], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `pendaftar-quran-inspiration-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
  };

  return (
    <div className="wrap admin">
      <h1>Admin Quran Inspiration</h1>
      {(data.storyDraf || []).length || (data.pratinjau || []).some((x: any) => x.keputusan !== 'diterbitkan') ? (
        <div className="story-status warn story-status-banyak">
          {(data.pratinjau || []).filter((x: any) => x.keputusan !== 'diterbitkan').length ? (
            <a href="#pratinjau">
              <b>{(data.pratinjau || []).filter((x: any) => x.keputusan !== 'diterbitkan').length} surat menunggu pratinjau</b>
              <span>Lihat daftar ›</span>
            </a>
          ) : null}
          {(data.storyDraf || []).length ? (
            <a href="#story-draf">
              <b>{(data.storyDraf || []).length} draf Story perlu dicek</b>
              <span>Lihat daftar ›</span>
            </a>
          ) : null}
        </div>
      ) : (
        <div className="story-status ok">
          <b>Tidak ada draf Story dan pratinjau. Semua sudah tayang.</b>
        </div>
      )}
      <div className="story-auto">
        <small>Story tayang otomatis dalam 24 jam terakhir</small>
        {(data.storyOtomatis || []).length ? (
          <ul>
            {(data.storyOtomatis || []).map((x: any) => (
              <li key={x.slug}>
                <a href={`/story/${x.slug}`}>{x.name}</a>
              </li>
            ))}
          </ul>
        ) : (
          <p>Belum ada.</p>
        )}
      </div>
      <a className={`saran-pill${baru ? ' has' : ''}`} href="#saran">
        {baru ? `${baru} saran baru` : 'Tidak ada saran baru'}
      </a>
      <div className="stats">
        <div className="stat">
          <b>{rows.length}</b>
          <span>pendaftar dari target {TARGET}</span>
          <div className="bar">
            <i style={{ width: Math.min(100, (rows.length / TARGET) * 100) + '%' }} />
          </div>
        </div>
        <div className="stat">
          <b>{data.docs.length}</b>
          <span>surat tayang</span>
        </div>
        <div className="stat">
          <b>{data.unmatchedVideos.length}</b>
          <span>video belum cocok</span>
        </div>
        <div className="stat">
          <b style={{ fontSize: 18 }}>{dt(st?.lastSync)}</b>
          <span>sinkron terakhir</span>
        </div>
      </div>

      <h2>Pendaftar</h2>
      {data.subscribers?.ok === false ? <p className="form-msg err">{data.subscribers.error}</p> : null}
      <div className="actions">
        <button className="btn btn-orange" onClick={download} disabled={!rows.length}>
          Unduh CSV (Excel)
        </button>
        {data.subscribers?.sheetUrl ? (
          <a className="btn btn-ghost" style={{ display: 'inline-flex', alignItems: 'center' }} href={data.subscribers.sheetUrl} target="_blank" rel="noopener">
            Buka di Google Sheets
          </a>
        ) : null}
      </div>
      <div className="scroll-x list">
        <table>
          <thead>
            <tr>
              <th>Waktu</th>
              <th>Nama</th>
              <th>Email</th>
              <th>WhatsApp</th>
              <th>Halaman</th>
            </tr>
          </thead>
          <tbody>
            {rows
              .slice()
              .reverse()
              .map((r, i) => (
                <tr key={i}>
                  <td>{dt(r.time)}</td>
                  <td>{r.name}</td>
                  <td>{r.email}</td>
                  <td>{r.whatsapp}</td>
                  <td>{r.page}</td>
                </tr>
              ))}
            {!rows.length ? (
              <tr>
                <td colSpan={5}>Belum ada pendaftar.</td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>

      <h2 id="saran">
        Saran ({data.suggestions?.total ?? sugg.length}){baru ? ` · ${baru} baru` : ''}
      </h2>
      {data.suggestions?.ok === false ? <p className="form-msg err">Saran belum bisa dimuat. {data.suggestions.error || ''}</p> : null}
      <div className="list">
        {sugg.map((x) => (
          <div className={`sr-admin-item${x.status === 'Baru' ? ' baru' : ''}`} key={x.id}>
            <div className="sr-admin-meta">
              <span>{dt(x.time)}</span>
              <b>{x.name || 'Tanpa nama'}</b>
              <span>{x.contact || 'Tanpa kontak'}</span>
              <span className="sr-type">{x.type}</span>
            </div>
            <p className="sr-admin-text">{x.text}</p>
            <div className="sr-admin-actions">
              <select className="sr-status" aria-label="Status saran" value={x.status} disabled={savingS === x.id} onChange={(e) => saranOp(x, 'status', e.target.value)}>
                <option>Baru</option>
                <option>Sudah dibaca</option>
                <option>Sudah ditanggapi</option>
              </select>
              <button className="cm-del" onClick={() => saranOp(x, 'delete')} disabled={savingS === x.id}>
                Hapus
              </button>
            </div>
          </div>
        ))}
        {data.suggestions?.ok !== false && !sugg.length ? <div className="row">Belum ada saran.</div> : null}
      </div>

      <h2 id="pratinjau">Pratinjau ({(data.pratinjau || []).length})</h2>
      <p style={{ color: 'var(--text-2)', fontSize: 16, marginTop: 0 }}>
        Naskah baru dari Drive masuk ke sini dulu dan belum tayang. Buka pratinjau untuk memeriksa tampilan, Story, dan audionya, lalu tekan "Terbitkan" atau "Tahan dulu".
      </p>
      {data.pratinjauInfo ? <p className="form-msg err">Keputusan belum terbaca dari jembatan Google: {data.pratinjauInfo}</p> : null}
      <div className="list">
        {(data.pratinjau || []).map((x: any) => (
          <PratinjauItem key={x.slug} x={x} pw={pw} />
        ))}
        {!(data.pratinjau || []).length ? <div className="row">Tidak ada surat yang menunggu. ✓</div> : null}
      </div>

      <h2 id="pembaca">Dasbor Pembaca</h2>
      <AdminDasbor laporan={data.pembaca} docs={data.docs} layar={data.layarStory || {}} />

      <h2 id="story-draf">Draf Story perlu dicek ({(data.storyDraf || []).length})</h2>
      <p style={{ color: 'var(--text-2)', fontSize: 16, marginTop: 0 }}>Story ini belum tayang karena ada kalimat yang tidak persis sama dengan materi di web, atau ada bagian yang tidak ditemukan. Bandingkan, lalu tekan "Setujui" kalau sudah sesuai.</p>
      <div className="list">
        {(data.storyDraf || []).map((x: any) => (
          <StoryDraf key={x.slug} x={x} pw={pw} onDone={() => setData((cur: any) => ({ ...cur, storyDraf: cur.storyDraf.filter((y: any) => y.slug !== x.slug) }))} />
        ))}
        {!(data.storyDraf || []).length ? <div className="row">Tidak ada draf Story. ✓</div> : null}
      </div>

      <h2 id="beranda">Blok Halaman Depan</h2>
      <p style={{ color: 'var(--text-2)', fontSize: 16, marginTop: 0 }}>Atur blok sorotan (misalnya pengumuman juz) dan surat pilihan yang tampil di halaman depan.</p>
      <BerandaForm pw={pw} awal={data.beranda} docs={data.docs} />

      <h2 id="nama-surat">Cek Pelafalan Nama Surat</h2>
      <p style={{ color: 'var(--text-2)', fontSize: 16, marginTop: 0 }}>
        Dengarkan tiap nama surat yang dibacakan suara AI Arab (didahului kata &quot;Surat&quot;). Tekan <b>Setujui</b> kalau pelafalannya benar. Nama yang belum disetujui tetap dibacakan dengan pelafalan Indonesia. Setelah disetujui, audio surat yang menyebut nama itu dibuat ulang otomatis pada sinkron berikutnya.
      </p>
      {data.namaSuratInfo ? <p className="form-msg err">Status persetujuan belum terbaca dari jembatan Google: {data.namaSuratInfo}</p> : null}
      <p className="ns-ringkas">
        <b>{nsOk}</b> dari {namaSurat.length} nama disetujui
      </p>
      <div className="list ns-list">
        {namaSurat.map((x) => (
          <div className="ns-row" key={x.number}>
            <span className="ns-no">{x.number}</span>
            <span className="ns-latin">{x.latin}</span>
            <span className="ns-arab" lang="ar" dir="rtl">
              {x.arab}
            </span>
            <button className="ns-play" onClick={() => putar(x)} disabled={!x.klip} aria-label={`${playN === x.number ? 'Hentikan' : 'Putar'} nama surat ${x.latin}`}>
              {playN === x.number ? '■' : '▶'}
            </button>
            {x.disetujui ? (
              <button className="ns-ok" onClick={() => setujuiNama(x, false)} disabled={savingN === x.number} title="Klik untuk membatalkan persetujuan">
                ✓ Disetujui
              </button>
            ) : (
              <button className="ns-setuju" onClick={() => setujuiNama(x, true)} disabled={savingN === x.number || !x.klip}>
                {savingN === x.number ? 'Menyimpan…' : x.klip ? 'Setujui' : 'Klip belum ada'}
              </button>
            )}
          </div>
        ))}
        {!namaSurat.length ? <div className="row">Belum ada surat.</div> : null}
      </div>

      <h2>Komentar ({data.comments?.total ?? comments.length})</h2>
      {data.comments?.ok === false ? <p className="form-msg err">Komentar belum bisa dimuat. {data.comments.error || ''}</p> : null}
      <div className="list cm-admin">
        {comments.map((c) => (
          <div className="cm-admin-item" key={c.id}>
            <div className="cm-admin-main">
              <div className="cm-admin-meta">
                <b style={{ color: 'var(--text)' }}>{c.name}</b> · <a href={`/surat/${c.slug}#komentar`}>{nameOf(c.slug)}</a> · {dt(c.time)}
              </div>
              <p className="cm-admin-text">{c.text}</p>
            </div>
            <button className="cm-del" onClick={() => removeComment(c)} disabled={removing === c.id}>
              {removing === c.id ? 'Menghapus…' : 'Hapus'}
            </button>
          </div>
        ))}
        {data.comments?.ok !== false && !comments.length ? <div className="row">Belum ada komentar.</div> : null}
      </div>

      <h2>Naskah atau audio yang gagal diproses</h2>
      {!st ? <p>Belum ada data sinkron. Sinkron pertama berjalan otomatis setiap jam.</p> : null}
      {st?.errors?.length ? (
        <div className="list" style={{ marginBottom: 12 }}>
          {st.errors.map((e: string, i: number) => (
            <div className="row" key={i}>
              <span className="tag error">Error</span>
              {e}
            </div>
          ))}
        </div>
      ) : null}
      {st ? (
        problems.length ? (
          <div className="list">
            {problems.map((p, i) => (
              <div className="row" key={i}>
                <span className={`tag ${p.status}`}>{p.status === 'error' ? 'Gagal' : 'Catatan'}</span>
                {p.file || p.slug}
                <small>{p.message}</small>
              </div>
            ))}
          </div>
        ) : (
          <p>Semua naskah dan audio aman. ✓</p>
        )
      ) : null}

      <h2>Video YouTube yang belum cocok dengan surat ({data.unmatchedVideos.length})</h2>
      <p style={{ color: 'var(--text-2)', fontSize: 16 }}>
        Channel: {data.channel ? `${data.channel.title} ${data.channel.handle || ''}` : st?.youtube?.message || 'belum terbaca'}. Tambahkan nama surat di judul video (misalnya &quot;Al-Ikhlas&quot;), maka
        video akan muncul otomatis pada sinkron berikutnya.
      </p>
      {st?.youtube?.suggestions?.length ? (
        <p className="form-msg err">Mungkin maksudnya: {st.youtube.suggestions.map((s: any) => s.title).join(', ')}</p>
      ) : null}
      <div className="list">
        {data.unmatchedVideos.slice(0, showAll ? undefined : 30).map((v: any) => (
          <div className="row" key={v.id}>
            <a href={`https://www.youtube.com/watch?v=${v.id}`} target="_blank" rel="noopener">
              {v.title}
            </a>
            <small>{dt(v.publishedAt)}</small>
          </div>
        ))}
        {!data.unmatchedVideos.length ? <div className="row">Tidak ada. ✓</div> : null}
      </div>
      {data.unmatchedVideos.length > 30 && !showAll ? (
        <div className="actions">
          <button className="btn btn-ghost" onClick={() => setShowAll(true)}>
            Tampilkan semua ({data.unmatchedVideos.length})
          </button>
        </div>
      ) : null}

      <h2>Surat yang tayang</h2>
      <div className="list">
        {data.docs.map((d: any) => (
          <div className="row" key={d.slug}>
            <a href={`/surat/${d.slug}`}>
              {d.number}. {d.name}
            </a>
            <small>
              {d.file} · {d.videos} video · {d.audio ? 'audio siap' : 'audio belum ada'}
            </small>
          </div>
        ))}
      </div>
      <p style={{ color: 'var(--text-3)', fontSize: 14, marginTop: 30 }}>
        Statistik pengunjung: buka vercel.com → proyek ini → tab Analytics.{data.repo ? ` Repository: github.com/${data.repo}` : ''}
      </p>
    </div>
  );
}
