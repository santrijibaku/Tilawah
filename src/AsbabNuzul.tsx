import {
  AbsoluteFill,
  Audio,
  Easing,
  interpolate,
  Sequence,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { z } from "zod";
import { loadFont } from "@remotion/fonts";

// Font disimpan di public/fonts agar render tidak bergantung internet.
loadFont({ family: "Amiri Quran", url: staticFile("fonts/AmiriQuran.woff2") });
loadFont({
  family: "Plus Jakarta Sans",
  url: staticFile("fonts/PlusJakartaSans.woff2"),
  weight: "200 800",
});
const fontArab = "'Amiri Quran', serif";
// Amiri Quran sebagai cadangan untuk simbol ﷺ.
const fontLatin = "'Plus Jakarta Sans', 'Amiri Quran', sans-serif";

// ---------- Pengaturan durasi (30 fps, maksimal 55 detik) ----------
const MAKS_FRAMES = 55 * 30; // 1650
const JUDUL = 45;
const RINGKASAN = 240;
const PELAJARAN = 96;
const PENUTUP = 57;
const JEDA_SETELAH_AUDIO = 6;

export function hitungDurasi(framesAudio: number) {
  const tetap = JUDUL + RINGKASAN + PELAJARAN + PENUTUP;
  // Bila audio terlalu panjang, bagian ayat dipotong agar total <= 55 detik.
  const ayat = Math.min(framesAudio + JEDA_SETELAH_AUDIO, MAKS_FRAMES - tetap);
  return { ayat, total: tetap + ayat };
}

// ---------- Warna & area aman ----------
const HIJAU_TUA = "#0b3b2c";
const HIJAU_GELAP = "#05231a";
const EMAS = "#e2c275";
const PUTIH = "#f5f1e6";

// Teks dijauhkan dari tepi atas dan 20% bagian bawah layar.
const AMAN_ATAS = 260;
const AMAN_BAWAH = Math.round(1920 * 0.2) + 40; // 424 px
const AMAN_SAMPING = 80;

export const asbabNuzulSchema = z.object({
  surah: z.number(),
  ayat: z.number(),
  namaSurah: z.string(),
  arab: z.string(),
  audio: z.string(),
  kalimat: z.array(z.string()).max(4),
  pelajaran: z.string(),
  framesAyat: z.number(),
});

export type AsbabNuzulProps = z.infer<typeof asbabNuzulSchema>;
type Props = AsbabNuzulProps;

// Muncul halus + memudar di akhir bagian.
const useMasukKeluar = (durasi: number, masuk = 12, keluar = 10) => {
  const frame = useCurrentFrame();
  const opacity = interpolate(
    frame,
    [0, masuk, durasi - keluar, durasi],
    [0, 1, 1, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
  );
  const y = interpolate(frame, [0, masuk], [24, 0], {
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic),
  });
  return { opacity, transform: `translateY(${y}px)` };
};

const AreaAman: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <AbsoluteFill
    style={{
      paddingTop: AMAN_ATAS,
      paddingBottom: AMAN_BAWAH,
      paddingLeft: AMAN_SAMPING,
      paddingRight: AMAN_SAMPING,
      justifyContent: "center",
      alignItems: "center",
      textAlign: "center",
      color: PUTIH,
      fontFamily: fontLatin,
    }}
  >
    {children}
  </AbsoluteFill>
);

const Label: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div
    style={{
      color: EMAS,
      fontSize: 34,
      fontWeight: 700,
      letterSpacing: 6,
      textTransform: "uppercase",
      marginBottom: 36,
    }}
  >
    {children}
  </div>
);

const Garis: React.FC = () => (
  <div style={{ width: 140, height: 4, background: EMAS, borderRadius: 2, margin: "36px auto" }} />
);

// ---------- Bagian-bagian ----------
const Judul: React.FC<Props> = ({ namaSurah, ayat }) => {
  const gaya = useMasukKeluar(JUDUL, 10, 8);
  return (
    <AreaAman>
      <div style={gaya}>
        <Label>Asbabun Nuzul</Label>
        <div style={{ fontSize: 76, fontWeight: 800, lineHeight: 1.2 }}>
          Kisah turunnya
          <br />
          <span style={{ color: EMAS }}>
            QS {namaSurah}
            <br />
            ayat {ayat}
          </span>
        </div>
      </div>
    </AreaAman>
  );
};

const Ayat: React.FC<Props> = ({ arab, surah, ayat, namaSurah, framesAyat }) => {
  const gaya = useMasukKeluar(framesAyat, 15, 12);
  const panjang = arab.length;
  const ukuran = panjang > 320 ? 52 : panjang > 200 ? 58 : 66;
  return (
    <AreaAman>
      <div style={gaya}>
        <Label>
          QS {namaSurah} ({surah}): {ayat}
        </Label>
        <div
          dir="rtl"
          lang="ar"
          style={{ fontFamily: fontArab, fontSize: ukuran, lineHeight: 2.05, color: PUTIH }}
        >
          {arab}
        </div>
        <div style={{ marginTop: 32, fontSize: 28, opacity: 0.7, fontWeight: 500 }}>
          Murattal: Mishary Rashid Alafasy
        </div>
      </div>
    </AreaAman>
  );
};

const Ringkasan: React.FC<Props> = ({ kalimat }) => {
  const frame = useCurrentFrame();
  const jarak = Math.floor((RINGKASAN - 40) / Math.max(kalimat.length, 1));
  const keluar = interpolate(frame, [RINGKASAN - 10, RINGKASAN], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  return (
    <AreaAman>
      <div style={{ opacity: keluar, width: "100%" }}>
        <Label>Kisahnya</Label>
        {kalimat.map((k, i) => {
          const mulai = i * jarak;
          const op = interpolate(frame, [mulai, mulai + 12], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          });
          const y = interpolate(frame, [mulai, mulai + 12], [20, 0], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: Easing.out(Easing.cubic),
          });
          // Kalimat terbaru paling terang, kalimat sebelumnya sedikit redup.
          const aktif = frame < mulai + jarak || i === kalimat.length - 1;
          return (
            <div
              key={i}
              style={{
                opacity: op * (aktif ? 1 : 0.55),
                transform: `translateY(${y}px)`,
                fontSize: 44,
                fontWeight: 700,
                lineHeight: 1.35,
                marginBottom: 34,
                textAlign: "left",
                display: "flex",
                gap: 22,
              }}
            >
              <span style={{ color: EMAS, minWidth: 40 }}>{i + 1}.</span>
              <span>{k}</span>
            </div>
          );
        })}
      </div>
    </AreaAman>
  );
};

const Pelajaran: React.FC<Props> = ({ pelajaran }) => {
  const gaya = useMasukKeluar(PELAJARAN);
  return (
    <AreaAman>
      <div style={gaya}>
        <Label>Pelajaran</Label>
        <div
          style={{
            fontSize: 56,
            fontWeight: 800,
            lineHeight: 1.3,
            padding: "48px 44px",
            border: `3px solid ${EMAS}`,
            borderRadius: 28,
            background: "rgba(0,0,0,0.18)",
          }}
        >
          {pelajaran}
        </div>
      </div>
    </AreaAman>
  );
};

const Penutup: React.FC = () => {
  const gaya = useMasukKeluar(PENUTUP, 10, 1);
  return (
    <AreaAman>
      <div style={gaya}>
        <div style={{ fontSize: 40, opacity: 0.8, fontWeight: 500 }}>Sumber:</div>
        <Garis />
        <div style={{ fontSize: 52, fontWeight: 800, color: EMAS, lineHeight: 1.3 }}>
          Al-Wahidi,
          <br />
          Asbab al-Nuzul
        </div>
      </div>
    </AreaAman>
  );
};

// ---------- Komposisi utama ----------
export const AsbabNuzul: React.FC<Props> = (props) => {
  const { framesAyat } = props;
  const { durationInFrames } = useVideoConfig();
  const mulaiAyat = JUDUL;
  const mulaiRingkasan = mulaiAyat + framesAyat;
  const mulaiPelajaran = mulaiRingkasan + RINGKASAN;
  const mulaiPenutup = mulaiPelajaran + PELAJARAN;

  return (
    <AbsoluteFill
      style={{
        background: `radial-gradient(ellipse at 50% 35%, ${HIJAU_TUA} 0%, ${HIJAU_GELAP} 100%)`,
      }}
    >
      <Sequence durationInFrames={JUDUL} name="Judul">
        <Judul {...props} />
      </Sequence>
      <Sequence from={mulaiAyat} durationInFrames={framesAyat} name="Ayat + audio">
        <Audio
          src={staticFile(props.audio)}
          // Memudar di akhir bila audio terpotong batas 55 detik.
          volume={(f) =>
            interpolate(f, [framesAyat - 10, framesAyat], [1, 0], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            })
          }
        />
        <Ayat {...props} />
      </Sequence>
      <Sequence from={mulaiRingkasan} durationInFrames={RINGKASAN} name="Ringkasan">
        <Ringkasan {...props} />
      </Sequence>
      <Sequence from={mulaiPelajaran} durationInFrames={PELAJARAN} name="Pelajaran">
        <Pelajaran {...props} />
      </Sequence>
      <Sequence
        from={mulaiPenutup}
        durationInFrames={durationInFrames - mulaiPenutup}
        name="Penutup"
      >
        <Penutup />
      </Sequence>
    </AbsoluteFill>
  );
};
