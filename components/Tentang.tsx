/** Bagian "Tentang Quran Inspiration" di bawah halaman depan: misi, cara memakai, rujukan, penulis. */
const RUJUKAN = [
  "Tafsir Al-Qur'an Al-'Azhim, Ibnu Katsir",
  "Tafsir Fi Zhilalil Qur'an, Sayyid Quthb",
  'Tafsir Al-Azhar, Buya Hamka',
  'Tafsir Al-Mishbah, M. Quraish Shihab',
  'Bayyinah Institute, Ustadz Nouman Ali Khan',
];

export default function Tentang() {
  return (
    <section className="tentang" aria-labelledby="tentang-judul">
      <div className="tentang-isi">
        <h2 id="tentang-judul" className="tentang-judul">
          Tentang Quran Inspiration
        </h2>
        <p className="tentang-misi">Mengajak kita memahami satu surat secara utuh, dengan bahasa yang dekat dengan hidup sehari-hari.</p>
        <p className="tentang-cara">
          <b>Ringkas</b> untuk gambaran singkat, <b>Baca</b> untuk naskah lengkap, <b>Dengarkan</b> saat di perjalanan, <b>Tonton</b> untuk videonya.
        </p>
        <div className="tentang-rujukan">
          <span className="tentang-label">Merujuk pada</span>
          <ul>
            {RUJUKAN.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
          <span className="tentang-catatan">serta terjemahan Kementerian Agama RI.</span>
        </div>
        <p className="tentang-penulis">
          Ditulis oleh <b>M. Choiril Alam</b>
        </p>
        <div className="tentang-tautan">
          <a href="https://www.instagram.com/quran.insp/" target="_blank" rel="noopener noreferrer" className="kapsul kapsul-garis">
            Instagram
          </a>
          <a href="https://www.youtube.com/@QuranInspiration" target="_blank" rel="noopener noreferrer" className="kapsul kapsul-garis">
            YouTube
          </a>
        </div>
      </div>
    </section>
  );
}
