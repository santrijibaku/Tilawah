// Ringkasan Asbab al-Nuzul dalam bahasa Indonesia sederhana.
// Ditulis dengan kalimat sendiri (bukan salinan teks Inggris Al-Wahidi).
//
// ⚠️ PERLU DIPERIKSA: ringkasan dan terjemah di file ini dibuat otomatis
// dan BELUM diperiksa oleh ustadz/ahli. Mohon periksa sebelum dipublikasikan,
// lalu ubah `perluDiperiksa` menjadi false.

export type Ringkasan = {
  /** Maksimal 4 kalimat pendek, tampil satu per satu. */
  kalimat: string[];
  /** Satu pelajaran singkat. */
  pelajaran: string;
  perluDiperiksa: boolean;
};

export const ringkasan: Record<string, Ringkasan> = {
  "2:144": {
    kalimat: [
      "Setelah hijrah ke Madinah, Nabi ﷺ dan para sahabat shalat menghadap Baitul Maqdis sekitar 16 bulan.",
      "Nabi ﷺ sangat berharap kiblat dipindah ke Ka'bah, kiblat Nabi Ibrahim.",
      "Beliau sering menengadah ke langit, menanti wahyu dari Allah.",
      "Lalu turunlah ayat ini: hadapkan wajahmu ke Masjidil Haram.",
    ],
    pelajaran:
      "Allah tahu harapan di hati kita. Teruslah berdoa dengan sabar dan taat.",
    perluDiperiksa: true,
  },
};
