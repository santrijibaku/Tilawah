import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { BAYANGAN, HURUF_ARAB, HURUF_LATIN, WARNA_EMAS, WARNA_TERJEMAH } from './gaya';
import { PENGATURAN } from './infoSurah';
import { DataSurah } from './types';

// (C) Kartu penutup: shadaqallahul 'azhim, sumber, dan ajakan berlangganan
export const KartuPenutup: React.FC<{ data: DataSurah; durasi: number }> = ({ data, durasi }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const muncul = (mulai: number) =>
    interpolate(frame, [mulai, mulai + fps], [0, 1], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });
  const hilang = interpolate(frame, [durasi - fps, durasi], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const channel = PENGATURAN.namaChannel.trim();

  return (
    <AbsoluteFill style={{ justifyContent: 'center', alignItems: 'center', opacity: hilang }}>
      <div
        dir="rtl"
        style={{
          fontFamily: HURUF_ARAB,
          fontSize: 130,
          color: WARNA_EMAS,
          textShadow: BAYANGAN,
          opacity: muncul(0),
          lineHeight: 1.7,
          marginBottom: 24,
        }}
      >
        صَدَقَ ٱللَّهُ ٱلْعَظِيمُ
      </div>
      <div
        style={{
          fontFamily: HURUF_LATIN,
          fontSize: 40,
          color: '#fff',
          opacity: muncul(fps * 0.7),
          textShadow: BAYANGAN,
        }}
      >
        Maha Benar Allah dengan segala firman-Nya
      </div>
      <div
        style={{
          width: 300,
          height: 2,
          margin: '50px 0',
          background: `linear-gradient(90deg, transparent, ${WARNA_EMAS}, transparent)`,
          opacity: muncul(fps * 1.2),
        }}
      />
      <div
        style={{
          fontFamily: HURUF_LATIN,
          fontSize: 32,
          lineHeight: 1.7,
          color: WARNA_TERJEMAH,
          textAlign: 'center',
          opacity: muncul(fps * 1.5),
          textShadow: '0 2px 10px rgba(0,0,0,0.8)',
        }}
      >
        Tilawah: {data.qari ?? PENGATURAN.qari} ({data.sumberAudio ?? 'everyayah.com'})
        <br />
        Teks Arab: alquran.cloud · Terjemah: Kementerian Agama RI
      </div>
      <div
        style={{
          fontFamily: HURUF_LATIN,
          fontSize: 44,
          color: WARNA_EMAS,
          marginTop: 50,
          opacity: muncul(fps * 2.5),
          textShadow: BAYANGAN,
        }}
      >
        {channel
          ? `Berlangganan ${channel} untuk tilawah surah lainnya`
          : 'Jangan lupa berlangganan & bagikan, semoga menjadi amal jariyah'}
      </div>
    </AbsoluteFill>
  );
};
