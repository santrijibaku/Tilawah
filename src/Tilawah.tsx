import '@fontsource/amiri-quran/arabic-400.css';
import '@fontsource/amiri/400.css';
import {
  AbsoluteFill,
  Audio,
  interpolate,
  Sequence,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { folderSurah } from './folder';
import { ambilInfo } from './infoSurah';
import { KartuPembuka } from './KartuPembuka';
import { KartuPenutup } from './KartuPenutup';
import { Latar } from './latar/Latar';
import { LatarPolos } from './latar/LatarPolos';
import { Ayat, DataSurah, PropsTilawah } from './types';

// ====== Pengaturan tampilan (boleh diubah) ======
const WARNA_EMAS = '#d4b26a';
const WARNA_TEKS = '#ffffff';
const WARNA_TERJEMAH = '#e6efe9';
// ================================================

const angkaArab = (n: number) =>
  String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[Number(d)]);

// Ukuran huruf mengecil otomatis untuk ayat yang panjang agar tetap muat.
const ukuranArab = (teks: string) =>
  Math.round(Math.min(110, Math.sqrt(1_000_000 / (teks.length * 0.8))));
const ukuranTerjemah = (teks: string) =>
  Math.round(Math.min(46, Math.sqrt(380_000 / (teks.length * 0.7))));

const TampilanAyat: React.FC<{ ayat: Ayat }> = ({ ayat }) => {
  const frame = useCurrentFrame();
  const durasi = ayat.durasiFrame ?? 1;
  const pudar = Math.min(10, Math.floor(durasi / 4));
  const opacity = interpolate(
    frame,
    [0, pudar, durasi - pudar, durasi],
    [0, 1, 1, 0],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' },
  );
  const naik = interpolate(frame, [0, pudar * 2], [20, 0], {
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill
      style={{
        justifyContent: 'center',
        alignItems: 'center',
        padding: '150px 140px 120px',
        opacity,
        transform: `translateY(${naik}px)`,
      }}
    >
      <div
        dir="rtl"
        lang="ar"
        style={{
          fontFamily: "'Amiri Quran', serif",
          fontSize: ukuranArab(ayat.arab),
          lineHeight: 1.9,
          color: WARNA_TEKS,
          textAlign: 'center',
          textShadow: '0 4px 18px rgba(0,0,0,0.6), 0 0 40px rgba(0,0,0,0.5)',
        }}
      >
        {ayat.arab}
        {ayat.nomorAyat > 0 ? (
          <span style={{ color: WARNA_EMAS }}> ﴿{angkaArab(ayat.nomorAyat)}﴾</span>
        ) : null}
      </div>
      <div
        style={{
          width: 260,
          height: 2,
          margin: '28px 0',
          background: `linear-gradient(90deg, transparent, ${WARNA_EMAS}, transparent)`,
        }}
      />
      <div
        style={{
          fontFamily: "'Amiri', serif",
          fontSize: ukuranTerjemah(ayat.terjemah),
          lineHeight: 1.45,
          color: WARNA_TERJEMAH,
          textAlign: 'center',
          maxWidth: 1500,
          textShadow: '0 2px 10px rgba(0,0,0,0.8)',
        }}
      >
        {ayat.nomorAyat > 0 ? `${ayat.nomorAyat}. ` : ''}
        {ayat.terjemah}
      </div>
    </AbsoluteFill>
  );
};

const Judul: React.FC<{ data: DataSurah }> = ({ data }) => {
  const { fps } = useVideoConfig();
  const frame = useCurrentFrame();
  const opacity = interpolate(frame, [0, fps], [0, 1], { extrapolateRight: 'clamp' });
  return (
    <div
      style={{
        position: 'absolute',
        top: 48,
        width: '100%',
        textAlign: 'center',
        color: WARNA_EMAS,
        fontFamily: "'Amiri', serif",
        fontSize: 34,
        letterSpacing: 1,
        opacity,
        textShadow: '0 2px 10px rgba(0,0,0,0.8)',
      }}
    >
      <span style={{ fontFamily: "'Amiri Quran', serif", fontSize: 40 }}>{data.namaArab}</span>
      {'  ·  '}
      Surah {ambilInfo(data).nama} ({data.nomor})
    </div>
  );
};

// Lama kartu pembuka & penutup (detik)
export const DETIK_PEMBUKA = 8;
export const DETIK_PENUTUP = 10;

export const Tilawah: React.FC<PropsTilawah> = (props) => {
  const { nomorSurah, data } = props;
  const { fps } = useVideoConfig();
  const folder = folderSurah(nomorSurah, props.sumber);
  if (!data) return <LatarPolos />;

  const pembuka = DETIK_PEMBUKA * fps;
  const penutup = DETIK_PENUTUP * fps;
  let mulai = pembuka;
  return (
    <AbsoluteFill>
      <Latar {...props} />
      {/* Bingkai emas tipis */}
      <AbsoluteFill
        style={{
          inset: 28,
          width: 'auto',
          height: 'auto',
          border: `2px solid ${WARNA_EMAS}`,
          borderRadius: 18,
          opacity: 0.45,
        }}
      />
      <Sequence durationInFrames={pembuka}>
        <KartuPembuka data={data} durasi={pembuka} />
      </Sequence>
      {data.ayat.map((ayat) => {
        const dari = mulai;
        const durasi = ayat.durasiFrame ?? 1;
        mulai += durasi;
        return (
          <Sequence key={ayat.audio} from={dari} durationInFrames={durasi}>
            <Audio src={staticFile(`${folder}/${ayat.audio}`)} />
            <TampilanAyat ayat={ayat} />
          </Sequence>
        );
      })}
      <Sequence from={pembuka} durationInFrames={mulai - pembuka}>
        <Judul data={data} />
      </Sequence>
      <Sequence from={mulai} durationInFrames={penutup}>
        <KartuPenutup data={data} durasi={penutup} />
      </Sequence>
    </AbsoluteFill>
  );
};
