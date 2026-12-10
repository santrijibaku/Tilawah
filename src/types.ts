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
  ayat: Ayat[];
};

export type PropsTilawah = {
  nomorSurah: number;
  data?: DataSurah;
};
