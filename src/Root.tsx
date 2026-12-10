import { getAudioDurationInSeconds, getVideoMetadata } from '@remotion/media-utils';
import { CalculateMetadataFunction, Composition, staticFile } from 'remotion';
import { folderSurah } from './folder';
import { Sampul } from './Sampul';
import { DETIK_PEMBUKA, DETIK_PENUTUP, Tilawah } from './Tilawah';
import { DataSurah, JenisLatar, PropsTilawah } from './types';

// Tema latar bawaan per surah. Surah yang tidak ada di sini memakai latar hijau polos.
// Jika ada file public/surah/<nomor>/latar.mp4, file video itu yang dipakai.
export const TEMA_SURAH: Record<number, JenisLatar> = {
  18: 'gua', // Al-Kahfi (Gua)
};

export const FPS = 30;


// Sebelum video dibuat: baca data surah, lalu ukur panjang tiap audio ayat.
// Durasi tampilan tiap ayat = panjang audionya.
const hitungDurasi: CalculateMetadataFunction<PropsTilawah> = async ({ props }) => {
  const folder = folderSurah(props.nomorSurah, props.sumber);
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

  // Pilih latar
  let latar = props.latar;
  let durasiVideoLatar: number | undefined;
  const fileLatar = staticFile(`${folderSurah(props.nomorSurah)}/latar.mp4`);
  const adaVideo = await fetch(fileLatar, { method: 'HEAD' }).then((r) => r.ok, () => false);
  if (!latar) latar = adaVideo ? 'video' : (TEMA_SURAH[props.nomorSurah] ?? 'polos');
  if (latar === 'video') {
    if (!adaVideo) throw new Error(`File ${folder}/latar.mp4 tidak ditemukan`);
    const { durationInSeconds } = await getVideoMetadata(fileLatar);
    durasiVideoLatar = Math.max(1, Math.floor(durationInSeconds * FPS));
  }

  const total = data.ayat.reduce((s, a) => s + (a.durasiFrame ?? 0), 0);
  return {
    durationInFrames: total + (DETIK_PEMBUKA + DETIK_PENUTUP) * FPS,
    props: { ...props, data, latar, durasiVideoLatar },
  };
};

export const RemotionRoot: React.FC = () => (
  <>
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
  <Composition
    id="Sampul"
    component={Sampul}
    width={1920}
    height={1080}
    fps={FPS}
    durationInFrames={1}
    defaultProps={{ nomorSurah: 1 } as PropsTilawah}
    calculateMetadata={async (arg) => ({ ...(await hitungDurasi(arg)), durationInFrames: 1 })}
  />
  </>
);
