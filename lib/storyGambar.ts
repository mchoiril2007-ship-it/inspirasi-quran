// Membuat gambar tegak 1080x1920 dari layar Story untuk dibagikan ke Story Instagram/WhatsApp.
export type IsiGambar = { label: string; teks: string; nama: string; arab: string; url: string };

function bungkus(ctx: CanvasRenderingContext2D, teks: string, lebar: number): string[] {
  const kata = teks.split(/\s+/);
  const baris: string[] = [];
  let skrg = '';
  for (const k of kata) {
    const coba = skrg ? skrg + ' ' + k : k;
    if (ctx.measureText(coba).width > lebar && skrg) {
      baris.push(skrg);
      skrg = k;
    } else skrg = coba;
  }
  if (skrg) baris.push(skrg);
  return baris;
}

export async function buatGambarStory(isi: IsiGambar): Promise<Blob | null> {
  const W = 1080, H = 1920, M = 110;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  try { await document.fonts?.ready; } catch {}
  const font = getComputedStyle(document.body).fontFamily || 'sans-serif';

  const g = ctx.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, '#0A1A3F');
  g.addColorStop(0.6, '#163478');
  g.addColorStop(1, '#2A55B0');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // kepala: Q + 1 Menit Memahami
  ctx.fillStyle = '#ffffff';
  ctx.textBaseline = 'alphabetic';
  ctx.font = `800 84px ${font}`;
  ctx.fillText('Q', M, 230);
  ctx.font = `600 34px ${font}`;
  ctx.fillStyle = 'rgba(255,255,255,.75)';
  ctx.fillText('1 Menit Memahami', M + 80, 220);

  // label
  ctx.font = `600 38px ${font}`;
  ctx.fillStyle = '#A8C1FF';
  const lb = bungkus(ctx, isi.label, W - 2 * M);
  // kalimat utama: ukuran menyesuaikan panjang
  let ukuran = 84;
  let baris: string[] = [];
  for (; ukuran >= 46; ukuran -= 4) {
    ctx.font = `700 ${ukuran}px ${font}`;
    baris = bungkus(ctx, isi.teks, W - 2 * M);
    if (baris.length * ukuran * 1.28 < 900) break;
  }
  const tinggiTeks = baris.length * ukuran * 1.28;
  let y = Math.max(560, (H - tinggiTeks) / 2 - 20);
  ctx.font = `600 38px ${font}`;
  ctx.fillStyle = '#A8C1FF';
  for (const b of lb) {
    ctx.fillText(b, M, y - 70);
    y += 0;
  }
  ctx.font = `700 ${ukuran}px ${font}`;
  ctx.fillStyle = '#ffffff';
  for (const b of baris) {
    y += ukuran * 1.28;
    ctx.fillText(b, M, y);
  }

  // kaki: nama surat + arab + alamat
  ctx.font = `700 52px ${font}`;
  ctx.fillStyle = '#ffffff';
  ctx.fillText('Surat ' + isi.nama, M, H - 300);
  if (isi.arab) {
    ctx.font = `64px Amiri, serif`;
    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(255,255,255,.8)';
    ctx.fillText(isi.arab, W - M, H - 296);
    ctx.textAlign = 'left';
  }
  ctx.font = `500 34px ${font}`;
  ctx.fillStyle = 'rgba(255,255,255,.7)';
  ctx.fillText(isi.url.replace(/^https?:\/\//, ''), M, H - 230);

  return await new Promise((r) => c.toBlob((b) => r(b), 'image/png'));
}
