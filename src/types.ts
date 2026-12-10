export type Ayat = {
  nomorAyat: number; // 0 = basmalah pembuka
  arab: string;
  terjemah: string;
  audio: string;
  durasiFrame?: number; // dihitung otomatis dari panjang audio
};

export type DataSurah = {
  nomor: number;
  namaArab: string;
  namaLatin: string;
  qari?: string;
  sumberAudio?: string;
  jenis?: string; // Makkiyah / Madaniyah
  jumlahAyat?: number;
  ayat: Ayat[];
};

export type JenisLatar = 'polos' | 'gua' | 'video';

export type PropsTilawah = {
  nomorSurah: number;
  sumber?: 'alafasy' | 'cfs'; // sumber suara qari
  latar?: JenisLatar; // kosongkan = dipilih otomatis
  data?: DataSurah;
  durasiVideoLatar?: number; // dalam frame, untuk latar video sendiri
};
