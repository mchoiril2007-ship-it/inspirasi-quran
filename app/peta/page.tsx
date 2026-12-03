import type { Metadata } from 'next';
import KartuPetaItem from '@/components/KartuPeta';
import { getDocs, getSurah } from '@/lib/content';
import { kartuPeta } from '@/lib/petaBeranda';

export const revalidate = 60;

export const metadata: Metadata = {
  title: 'Peta Surat',
  description: 'Lihat bentuk tiap surat sekilas: bagian-bagiannya dan bagaimana bagian itu saling menjawab.',
};

export default function PetaPage() {
  const kartu = kartuPeta(getDocs());
  return (
    <section className="peta-halaman">
      <div className="peta-halaman-kepala">
        <span className="blok-label blok-label-biru">PETA SURAT</span>
        <h1 className="blok-judul">Lihat bentuk suratnya dulu.</h1>
        <p className="blok-kalimat">Setiap surat punya susunan. Satu gambar menunjukkan bagian-bagiannya dan bagaimana bagian itu saling menjawab.</p>
      </div>
      <div className="peta-kisi">
        {kartu.map((k) => {
          const s = getSurah(k.slug);
          return <KartuPetaItem key={k.slug} k={k} nama={s?.name || k.slug} arab={s?.arabic} />;
        })}
      </div>
    </section>
  );
}
