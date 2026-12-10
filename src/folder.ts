// Letak bahan surah di folder public/
export const folderSurah = (nomor: number, sumber?: string) =>
  `surah/${String(nomor).padStart(3, '0')}${sumber && sumber !== 'alafasy' ? `-${sumber}` : ''}`;
