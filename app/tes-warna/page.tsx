import type { Metadata } from 'next';
import TesWarna from './TesWarna';

export const metadata: Metadata = { title: 'Tes warna', robots: { index: false } };

export default function Page() {
  return <TesWarna />;
}
