'use client';
// Pita pengumuman "Juz … sudah lengkap" di paling atas beranda, di bawah menu (pilihan pemilik Des 2026, mockup A).
// Ketuk → gulir ke "Surat tersedia" dan buka menu juz (yang menandai juz Lengkap).
export default function PitaJuz({ juz }: { juz: number[] }) {
  if (!juz.length) return null;
  const nama = juz.length === 1 ? `Juz ${juz[0]}` : `${juz.slice(0, -1).map((j) => `Juz ${j}`).join(', ')} dan Juz ${juz[juz.length - 1]}`;
  return (
    <a
      href="#daftar-surat"
      className="pita-juz"
      onClick={(e) => {
        e.preventDefault();
        document.getElementById('daftar-surat')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        setTimeout(() => window.dispatchEvent(new Event('qi-buka-juz')), 650);
      }}
    >
      <span className="pita-cek" aria-hidden="true">✓</span>
      <span className="pita-teks">
        <b>{nama} sudah lengkap.</b> Semua suratnya bisa dibaca.
      </span>
      <span className="pita-lihat">Lihat →</span>
    </a>
  );
}
