/** Bagian "Tentang Quran Inspiration" di bawah halaman depan: misi, cara memakai, rujukan (angka besar), penulis. */
const RUJUKAN = [
  'Tafsir Ibnu Katsir',
  "Tafsir Fi Zhilalil Qur'an, Sayyid Quthb",
  'Tafsir Al-Azhar, Buya Hamka',
  'Tafsir Al-Mishbah, Quraish Shihab',
  'Bayyinah Institute, Nouman Ali Khan',
];

export default function Tentang() {
  return (
    <section className="tentang bv-e" aria-labelledby="tentang-judul">
      <div className="tentang-isi">
        <span className="blok-label blok-label-biru">TENTANG QURAN INSPIRATION</span>
        <h2 id="tentang-judul" className="tentang-judul">
          Memahami satu surat secara utuh, dengan bahasa sehari-hari.
        </h2>
        <p className="tentang-cara">
          <b>Ringkas</b> untuk gambaran singkat, <b>Baca</b> untuk naskah lengkap, <b>Dengarkan</b> saat di perjalanan, <b>Tonton</b> untuk videonya.
        </p>
        <div className="tentang-stat">
          <b className="bv-gradL">{RUJUKAN.length}</b>
          <span>rujukan tafsir yang dipakai dalam setiap naskah</span>
        </div>
        <p className="tentang-ruj">
          {RUJUKAN.join(' · ')}
          <span className="tentang-catatan">serta terjemahan Kementerian Agama RI.</span>
        </p>
        <p className="tentang-penulis">
          Ditulis oleh <b>M. Choiril Alam</b>
          <span className="tentang-tautan">
            <a href="https://www.instagram.com/quran.insp/" target="_blank" rel="noopener noreferrer">
              Instagram ›
            </a>
            <a href="https://www.youtube.com/@QuranInspiration" target="_blank" rel="noopener noreferrer">
              YouTube ›
            </a>
          </span>
        </p>
      </div>
    </section>
  );
}
