'use client';
import { useRef, useState, type FormEvent } from 'react';

const JENIS = ['Surat berikutnya', 'Tampilan', 'Isi', 'Lainnya'];

export default function SaranForm() {
  const [state, setState] = useState<'idle' | 'sending' | 'ok' | 'err'>('idle');
  const [msg, setMsg] = useState('');
  const startedAt = useRef(Date.now());

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setState('sending');
    setMsg('');
    try {
      const res = await fetch('/api/saran', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: fd.get('name'), contact: fd.get('contact'), type: fd.get('type'), text: fd.get('text'), website: fd.get('website'), elapsed: Date.now() - startedAt.current }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok || !d.ok) throw new Error(d.error || 'Saran belum bisa dikirim.');
      setState('ok');
    } catch (err: any) {
      setState('err');
      setMsg(err?.message || 'Saran belum bisa dikirim.');
    }
  }

  if (state === 'ok') {
    return (
      <div className="sr-done" role="status">
        <span className="sr-check" aria-hidden="true">
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 12.5l4.5 4.5L19 7.5" />
          </svg>
        </span>
        <p>Terima kasih, saran Anda sudah kami terima.</p>
      </div>
    );
  }

  return (
    <form className="cm-form sr-form" onSubmit={onSubmit}>
      <label htmlFor="sr-name" className="cm-label">
        Nama <span className="sr-opt">(opsional)</span>
      </label>
      <input id="sr-name" name="name" className="cm-input" maxLength={60} autoComplete="name" placeholder="Nama Anda" />
      <label htmlFor="sr-contact" className="cm-label">
        Email atau WhatsApp <span className="sr-opt">(opsional, untuk dibalas)</span>
      </label>
      <input id="sr-contact" name="contact" className="cm-input" maxLength={100} autoComplete="email" placeholder="nama@email.com atau 08xx xxxx xxxx" />
      <label htmlFor="sr-type" className="cm-label">
        Jenis saran
      </label>
      <select id="sr-type" name="type" className="cm-input sr-select" defaultValue="Surat berikutnya">
        {JENIS.map((j) => (
          <option key={j}>{j}</option>
        ))}
      </select>
      <label htmlFor="sr-text" className="cm-label">
        Saran
      </label>
      <textarea id="sr-text" name="text" className="cm-input cm-area" required maxLength={2000} rows={6} placeholder="Tulis saran Anda" />
      <div className="hp" aria-hidden="true">
        <label htmlFor="sr-web">Website</label>
        <input id="sr-web" name="website" tabIndex={-1} autoComplete="off" />
      </div>
      <div className="cm-actions">
        <button type="submit" className="cm-send" disabled={state === 'sending'}>
          {state === 'sending' ? 'Mengirim…' : 'Kirim'}
        </button>
      </div>
      {state === 'err' ? (
        <p className="cm-msg err" role="alert">
          {msg}
        </p>
      ) : null}
    </form>
  );
}
