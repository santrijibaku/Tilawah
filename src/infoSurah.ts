import info from './info-surah.json';
import pengaturan from '../pengaturan.json';
import { DataSurah } from './types';

type Info = { nama: string; arti: string; ringkasan?: string };

export const ambilInfo = (data: DataSurah): Info => {
  const i = (info as unknown as Record<string, Info>)[String(data.nomor)];
  return i ?? { nama: data.namaLatin, arti: '' };
};

export const PENGATURAN = pengaturan as { namaChannel: string; qari: string };
