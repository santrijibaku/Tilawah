import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { BAYANGAN, HURUF_ARAB, HURUF_LATIN, WARNA_EMAS, WARNA_TERJEMAH } from './gaya';
import { ambilInfo } from './infoSurah';
import { DataSurah } from './types';

// (A) Kartu pembuka: nama surah, arti, jumlah ayat, dan ringkasan isi
export const KartuPembuka: React.FC<{ data: DataSurah; durasi: number }> = ({ data, durasi }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const info = ambilInfo(data);
  const muncul = (mulai: number) =>
    interpolate(frame, [mulai, mulai + fps * 0.8], [0, 1], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });
  const hilang = interpolate(frame, [durasi - fps * 0.8, durasi], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill
      style={{ justifyContent: 'center', alignItems: 'center', opacity: hilang, padding: 160 }}
    >
      <div
        dir="rtl"
        style={{
          fontFamily: HURUF_ARAB,
          fontSize: 150,
          color: WARNA_EMAS,
          textShadow: BAYANGAN,
          opacity: muncul(0),
          lineHeight: 1.6,
        }}
      >
        {data.namaArab}
      </div>
      <div
        style={{
          fontFamily: HURUF_LATIN,
          fontSize: 72,
          color: '#fff',
          textShadow: BAYANGAN,
          opacity: muncul(fps * 0.6),
        }}
      >
        Surah {info.nama}
        {info.arti ? <span style={{ color: WARNA_TERJEMAH }}> ({info.arti})</span> : null}
      </div>
      <div
        style={{
          fontFamily: HURUF_LATIN,
          fontSize: 38,
          color: WARNA_EMAS,
          marginTop: 18,
          letterSpacing: 2,
          opacity: muncul(fps * 1.1),
        }}
      >
        Surah ke-{data.nomor} · {data.jumlahAyat} ayat · {data.jenis}
      </div>
      {info.ringkasan ? (
        <div
          style={{
            fontFamily: HURUF_LATIN,
            fontSize: 40,
            lineHeight: 1.5,
            color: WARNA_TERJEMAH,
            textAlign: 'center',
            maxWidth: 1350,
            marginTop: 50,
            textShadow: '0 2px 10px rgba(0,0,0,0.8)',
            opacity: muncul(fps * 1.8),
          }}
        >
          {info.ringkasan}
        </div>
      ) : null}
    </AbsoluteFill>
  );
};
