import type { Metadata } from 'next';
import SaranForm from '@/components/SaranForm';

export const metadata: Metadata = {
  title: 'Kirim Saran',
  description: 'Ada masukan, atau surat yang ingin dibahas berikutnya? Kami senang mendengarnya.',
  robots: { index: false },
};

export default function SaranPage() {
  return (
    <section className="read saran-page">
      <h1 className="sr-title">Kirim Saran</h1>
      <p className="sr-lead">Ada masukan, atau surat yang ingin dibahas berikutnya? Kami senang mendengarnya.</p>
      <SaranForm />
    </section>
  );
}
