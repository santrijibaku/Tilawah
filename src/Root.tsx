import { getAudioDurationInSeconds } from '@remotion/media-utils';
import { CalculateMetadataFunction, Composition, staticFile } from 'remotion';
import { Tilawah } from './Tilawah';
import { DataSurah, PropsTilawah } from './types';

export const FPS = 30;

const folderSurah = (n: number) => `surah/${String(n).padStart(3, '0')}`;

// Sebelum video dibuat: baca data surah, lalu ukur panjang tiap audio ayat.
// Durasi tampilan tiap ayat = panjang audionya.
const hitungDurasi: CalculateMetadataFunction<PropsTilawah> = async ({ props }) => {
  const folder = folderSurah(props.nomorSurah);
  const res = await fetch(staticFile(`${folder}/data.json`));
  if (!res.ok) {
    throw new Error(
      `Data surah ${props.nomorSurah} belum ada. Jalankan: npm run siapkan -- ${props.nomorSurah}`,
    );
  }
  const data: DataSurah = await res.json();

  for (const ayat of data.ayat) {
    const detik = await getAudioDurationInSeconds(staticFile(`${folder}/${ayat.audio}`));
    ayat.durasiFrame = Math.ceil(detik * FPS);
  }

  const total = data.ayat.reduce((s, a) => s + (a.durasiFrame ?? 0), 0);
  return { durationInFrames: Math.max(1, total), props: { ...props, data } };
};

export const RemotionRoot: React.FC = () => (
  <Composition
    id="Tilawah"
    component={Tilawah}
    width={1920}
    height={1080}
    fps={FPS}
    durationInFrames={FPS}
    defaultProps={{ nomorSurah: 1 } as PropsTilawah}
    calculateMetadata={hitungDurasi}
  />
);
