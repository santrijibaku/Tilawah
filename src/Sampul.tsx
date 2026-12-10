import '@fontsource/amiri-quran/arabic-400.css';
import '@fontsource/amiri/400.css';
import { AbsoluteFill } from 'remotion';
import { BAYANGAN, HURUF_ARAB, HURUF_LATIN, WARNA_EMAS } from './gaya';
import { ambilInfo, PENGATURAN } from './infoSurah';
import { Latar } from './latar/Latar';
import { PropsTilawah } from './types';

// (E) Gambar sampul (thumbnail) YouTube 1280x720.
// Digambar di 1920x1080 lalu diperkecil saat disimpan.
export const Sampul: React.FC<PropsTilawah> = (props) => {
  const { data } = props;
  if (!data) return null;
  const info = ambilInfo(data);
  return (
    <AbsoluteFill>
      <Latar {...props} />
      <AbsoluteFill style={{ background: 'rgba(0,0,0,0.25)' }} />
      <AbsoluteFill style={{ justifyContent: 'center', alignItems: 'center' }}>
        <div
          dir="rtl"
          style={{
            fontFamily: HURUF_ARAB,
            fontSize: 240,
            lineHeight: 1.4,
            color: WARNA_EMAS,
            textShadow: BAYANGAN,
          }}
        >
          {data.namaArab}
        </div>
        <div
          style={{
            fontFamily: HURUF_LATIN,
            fontSize: 150,
            fontWeight: 700,
            color: '#fff',
            textShadow: '0 6px 30px rgba(0,0,0,0.9)',
            lineHeight: 1.1,
            marginTop: 40,
          }}
        >
          {info.nama.toUpperCase()}
        </div>
        <div
          style={{
            fontFamily: HURUF_LATIN,
            fontSize: 62,
            color: '#fff',
            marginTop: 30,
            padding: '8px 40px',
            background: 'rgba(0,0,0,0.55)',
            borderRadius: 14,
            border: `2px solid ${WARNA_EMAS}`,
          }}
        >
          {data.qari ?? PENGATURAN.qari} · Arab & Terjemah
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
