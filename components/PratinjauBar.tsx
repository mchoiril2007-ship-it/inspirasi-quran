'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';

/** Pita kuning "PRATINJAU" + tombol Terbitkan / Tahan dulu + Catatan. Hanya muncul di halaman pratinjau (admin). */
export default function PratinjauBar({ slug, versi, baruSurat }: { slug: string; versi: string; baruSurat: boolean }) {
  const [pw, setPw] = useState('');
  const [catatan, setCatatan] = useState('');
  const [status, setStatus] = useState('');
  const [msg, setMsg] = useState('');
  const [ok, setOk] = useState(true);
  const [busy, setBusy] = useState(false);

  async function panggil(aksi: 'info' | 'terbitkan' | 'tahan' | 'catatan', password = pw) {
    const r = await fetch('/api/admin/pratinjau', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password, slug, aksi, versi, catatan }) });
    const d = await r.json();
    if (!d.ok) throw new Error(d.error || 'Gagal');
    return d;
  }

  useEffect(() => {
    let saved = '';
    try {
      saved = sessionStorage.getItem('qi-admin') || '';
    } catch {}
    setPw(saved);
    if (saved) panggil('info', saved).then((d) => { setCatatan(d.catatan || ''); setStatus(d.status || ''); }).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function aksi(a: 'terbitkan' | 'tahan' | 'catatan') {
    if (!pw) {
      setOk(false);
      setMsg('Masuk dulu lewat halaman admin supaya tombol ini aktif.');
      return;
    }
    setBusy(true);
    setMsg('');
    try {
      const d = await panggil(a);
      setOk(true);
      setMsg(d.pesan || 'Tersimpan.');
      if (d.status) setStatus(d.status);
    } catch (e: any) {
      setOk(false);
      setMsg(e.message || 'Gagal');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="pratinjau-bar">
      <div className="pratinjau-pita">
        <b>PRATINJAU – belum terbit</b>
        <span>{baruSurat ? 'Surat baru' : 'Versi baru dari surat yang sudah terbit'}{status ? ` · ${status}` : ''}</span>
        <Link href="/admin#pratinjau">Daftar pratinjau</Link>
      </div>
      <details className="pratinjau-aksi">
        <summary>Terbitkan atau tahan</summary>
        <label htmlFor="pr-catatan">Catatan koreksi</label>
        <textarea id="pr-catatan" value={catatan} onChange={(e) => setCatatan(e.target.value)} rows={3} maxLength={500} placeholder="Mis. pelafalan ayat 3 perlu dicek" />
        <div className="pratinjau-tombol">
          <button type="button" className="kapsul kapsul-isi" disabled={busy} onClick={() => aksi('terbitkan')}>
            Terbitkan
          </button>
          <button type="button" className="kapsul kapsul-garis" disabled={busy} onClick={() => aksi('tahan')}>
            Tahan dulu
          </button>
          <button type="button" className="kapsul kapsul-garis" disabled={busy} onClick={() => aksi('catatan')}>
            Simpan catatan
          </button>
        </div>
        {msg ? <p className={`form-msg ${ok ? '' : 'err'}`}>{msg}</p> : null}
      </details>
    </div>
  );
}
