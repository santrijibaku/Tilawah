import React from 'react';
import {AbsoluteFill, Audio, Img, CalculateMetadataFunction, staticFile, Easing, interpolate, Sequence, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import data from './hadist.json';
import {ARABIC_FONT, loadFonts, SERIF_FONT} from './fonts';
import {
  AlasGelap, ApiUnggun, CelahBukit, Sandal, Sisir, Kendi, KainPutih, Jubah, Gelas, Pancuran, TiangJamrah, Sufrah, Batu, BukitArafah, JalanBercabang, KupuKupu, MutiaraNaik, Unta, Bunga, GelombangSuara, HatiTerbang, MasjidSederhana, TokohDuduk, Kios, Lilin, PiringKurma, SinarPagi, Cahaya, Jendela, Kolam, Partikel, PohonIman, H, HORIZON, Kambing, Kemah, Lentera, Langit, Matahari, PohonKurma, Rumah, Sumur, Suasana, Tanah, Tokoh, W,
  NurSosok,
} from './ilustrasi';
import {Gerak2DCtx, gerak2D, latarNiat} from './adeganNiat';
import {latarTaubat} from './adeganTaubat';
import {latarIso, PETA_ISO_45} from './adeganIso';

// mode uji isometrik: latar lama diganti adegan isometrik
const IsoCtx = React.createContext(false);
// mode 3D: latar digambar lapisan 3D di bawahnya; di sini hanya teks, kartu, label, suara
const TanpaLatarCtx = React.createContext(false);

loadFonts();

// Video gaya "kisah": ilustrasi + teks muncul kata per kata.
// Seluruh naskah diambil dari src/hadist.json -> hadist[index].video

const FPS = 30;
const s = (detik: number) => Math.round(detik * FPS);

const EMAS = '#F2C46D';
const KRIM = '#FBF3E2';
const KARTU = '#F7F0E1';
const HIJAU = '#2F5D3A';
const COKLAT = '#7A5A3A';

type Adegan = {
  latar_per_kalimat?: string[];
  jenis: string;
  mulai: number;
  selesai: number;
  badge?: string;
  latar?: string;
  suasana?: Suasana;
  label_kartu?: string;
  gelembung?: {mulai: number; selesai: number; isi: string; oleh: string; kecil?: boolean}[];
  cahaya_mulai?: number;
  follow_mulai?: number;
};
type Teks = {mulai: number; selesai: number; isi: string; lama_ucap?: number};
type Label = {mulai: number; selesai: number; isi: string; x: number; y: number; warna?: string; silang?: boolean};
type Video = {
  durasi: number;
  adegan: Adegan[];
  teks: Teks[];
  label: Label[];
  // Folder suara per kalimat (dibuat oleh scripts/narasi.py): public/<narasi>/<urutan>.wav
  narasi?: string;
  // ATAU satu rekaman suara utuh, misalnya "narasi/rekaman-hadist-1.m4a"
  rekaman?: string;
  // Musik latar pelan (opsional)
  musik?: string;
  // Bacaan Arab sabda (detik global): kata = waktu mulai tiap kata sabda_arab
  arab?: {mulai: number; selesai: number; kata: number[]};
};
type Hadist = (typeof data.hadist)[number] & {
  video?: Video;
  sabda_arab?: string;
  sabda_arti?: string;
  sabda_sumber?: string;
  sabda_label_perawi?: string;
  bab_singkat?: string;
  nomor_kitab?: number;
  sabda_penutup?: string;
  pelajaran?: string[];
};

export type HadistProps = {index: number; iso?: boolean; tanpaLatar?: boolean};
export const hadistDefaults: HadistProps = {index: 0};

const ambil = (index: number): Hadist => (data.hadist[index] ?? data.hadist[0]) as Hadist;

export const hitungDurasi: CalculateMetadataFunction<HadistProps> = ({props}) => {
  const v = ambil(props.index).video;
  return {durationInFrames: s(v?.durasi ?? 30)};
};

/* ---------- Teks kata per kata ---------- */

type Potong = {teks: string; emas: boolean};
const pecah = (isi: string) => {
  // Setiap kata (dipisah spasi) bisa berisi bagian emas: "*kata emas*" -> warna emas.
  // Tanda baca tetap menempel pada kata, tanpa spasi tambahan.
  const kata: Potong[][] = [];
  let emas = false;
  for (const token of isi.split(/\s+/).filter(Boolean)) {
    const potong: Potong[] = [];
    for (const bagian of token.split(/(\*)/)) {
      if (bagian === '*') emas = !emas;
      else if (bagian) potong.push({teks: bagian, emas});
    }
    if (potong.length) kata.push(potong);
  }
  return kata;
};

// Warna hex -> rgba, supaya teks redup tanpa 'opacity' (opacity per kata bikin kedip saat render)
const alfa = (hex: string, a: number) => {
  const h = hex.replace('#', '').slice(0, 6);
  const n = parseInt(h, 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a.toFixed(3)})`;
};

const Kalimat: React.FC<{isi: string; durasi: number; lamaUcap?: number}> = ({isi, durasi, lamaUcap}) => {
  const f = useCurrentFrame();
  const kata = pecah(isi);
  // Ikuti kecepatan ucapan narator bila diketahui
  const lamaMuncul = lamaUcap !== undefined ? s(lamaUcap) * 0.9 : Math.min(durasi * 0.65, kata.length * 7);
  const keluar = interpolate(f, [durasi - 8, durasi], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const kotak = React.useContext(TanpaLatarCtx) && kata.length > 0;
  const isi2 = (
    <div
      style={{
        position: kotak ? 'relative' : 'absolute',
        top: kotak ? 0 : 1420,
        left: 110,
        right: 110,
        textAlign: 'center',
        fontFamily: SERIF_FONT,
        fontWeight: 700,
        fontSize: 58,
        lineHeight: 1.35,
        opacity: kotak ? 1 : keluar,
        ...(kotak ? {left: 0, right: 0} : {}),
      }}
    >
      {kata.map((k, i) => {
        const t = (i / Math.max(1, kata.length)) * lamaMuncul;
        const nyala = interpolate(f, [t, t + 6], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
        return (
          <span
            key={i}
            style={{
              display: 'inline-block',
              position: 'relative',
              top: Math.round((1 - nyala) * 8),
              marginRight: '0.25em',
              textShadow: `0 3px 18px rgba(0,0,0,${(0.85 * (0.18 + 0.82 * nyala)).toFixed(3)}), 0 1px 3px rgba(0,0,0,${(0.9 * (0.18 + 0.82 * nyala)).toFixed(3)})`,
            }}
          >
            {k.map((p, j) => (
              <span key={j} style={{color: alfa(p.emas ? EMAS : KRIM, 0.18 + 0.82 * nyala)}}>
                {p.teks}
              </span>
            ))}
          </span>
        );
      })}
    </div>
  );
  if (!kotak) return isi2;
  return (
    <div style={{position: 'absolute', top: 1400, left: 70, right: 70, display: 'flex', justifyContent: 'center', opacity: keluar}}>
      <div style={{position: 'relative', padding: '20px 34px', borderRadius: 34, background: 'rgba(24,16,10,0.55)', boxShadow: '0 12px 40px rgba(0,0,0,0.25)'}}>{isi2}</div>
    </div>
  );
};

/* ---------- Label kecil (pil) ---------- */

const Pil: React.FC<{isi: string; durasi: number; x: number; y: number; warna?: string; silang?: boolean; kecil?: boolean}> = ({
  isi, durasi, x, y, warna, silang, kecil,
}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const pop = spring({frame: f, fps, config: {damping: 12, stiffness: 160}});
  const keluar = interpolate(f, [durasi - 8, durasi], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const latar = silang ? '#6B2430' : warna === 'emas' ? '#3A2A14' : '#1E2440';
  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        transform: `translate(-50%, -50%) scale(${pop})`,
        opacity: keluar,
        background: latar,
        color: warna === 'emas' ? EMAS : KRIM,
        border: `3px solid ${warna === 'emas' ? EMAS : '#ffffff40'}`,
        borderRadius: 999,
        padding: kecil ? '8px 26px' : '12px 34px',
        fontFamily: SERIF_FONT,
        fontWeight: 700,
        fontSize: kecil ? 30 : 38,
        whiteSpace: 'nowrap',
        boxShadow: '0 8px 24px #00000040',
      }}
    >
      {silang ? '✗ ' : ''}
      {isi}
    </div>
  );
};

/* ---------- Gelembung ucapan ---------- */

const Gelembung: React.FC<{isi: string; durasi: number; x: number; y: number; ekorKe: 'kiri' | 'kanan'; kecil?: boolean}> = ({
  isi, durasi, x, y, ekorKe, kecil,
}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const pop = spring({frame: f, fps, config: {damping: 13}});
  const keluar = interpolate(f, [durasi - 8, durasi], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (
    <div style={{position: 'absolute', left: x, top: y, transform: `translate(-50%, -100%) scale(${pop})`, opacity: keluar}}>
      <div
        style={{
          background: kecil ? '#5E5A6E' : KARTU,
          color: kecil ? KRIM : '#2E2418',
          border: kecil ? 'none' : `4px solid ${HIJAU}`,
          borderRadius: kecil ? 999 : 26,
          padding: kecil ? '8px 24px' : '22px 34px',
          fontFamily: SERIF_FONT,
          fontWeight: 700,
          fontSize: kecil ? 30 : 42,
          whiteSpace: 'nowrap',
          boxShadow: '0 10px 30px #00000035',
        }}
      >
        {isi}
      </div>
      {!kecil && (
        <div
          style={{
            position: 'absolute',
            bottom: -26,
            [ekorKe === 'kiri' ? 'left' : 'right']: 120,
            width: 0,
            height: 0,
            borderLeft: '18px solid transparent',
            borderRight: '18px solid transparent',
            borderTop: `28px solid ${HIJAU}`,
          }}
        />
      )}
    </div>
  );
};

/* ---------- Pemandangan (SVG) ---------- */

const Kamera: React.FC<{durasi: number; children: React.ReactNode; dari?: number; ke?: number}> = ({durasi, children, dari = 1, ke = 1.07}) => {
  const f = useCurrentFrame();
  const g = gerak2D(React.useContext(Gerak2DCtx), f, durasi);
  const z = interpolate(f, [0, durasi], [dari, ke], {easing: Easing.inOut(Easing.quad)}) * g.z;
  const geser = interpolate(f, [0, durasi], [-18, 18]) + g.x;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} style={{position: 'absolute'}}>
      <g transform={`translate(${540 + geser} ${1050 + g.y}) rotate(${g.r}) scale(${z}) translate(-540 -1050)`}>{children}</g>
    </svg>
  );
};

const PemandanganPembuka: React.FC<{durasi: number}> = ({durasi}) => (
  <Kamera durasi={durasi} dari={1.12} ke={1}>
    <Langit suasana="senja" />
    <Matahari />
    <Tanah suasana="senja" />
    <PohonKurma x={160} tinggi={420} />
    <PohonKurma x={930} tinggi={340} skala={-1} />
    <Rumah x={330} w={170} h={230} warna="#C08E55" />
    <Rumah x={560} w={200} h={280} warna="#B98449" />
    <Tokoh x={540} masukDari={-120} warna="#3F6A6A" kainKepala="#D8CDB8" menunduk tinggi={330} />
    <Kambing x={820} y={HORIZON + 140} balik />
    <Partikel suasana="senja" />
    <AlasGelap />
  </Kamera>
);

const PemandanganJalan: React.FC<{
  durasi: number;
  cahayaMulai?: number;
  suasana?: Suasana;
  redup?: boolean;
  tokoh?: 'dua' | 'satu' | 'batu' | 'tidak';
  jalanMasuk?: boolean;
}> = ({durasi, cahayaMulai, suasana = 'siang', redup, tokoh = 'dua', jalanMasuk = true}) => (
  <Kamera durasi={durasi}>
    <Langit suasana={suasana} />
    <Tanah suasana={suasana} />
    <Rumah x={40} w={200} h={300} />
    <Rumah x={270} w={160} h={220} warna="#B8905C" />
    <Rumah x={790} w={240} h={330} warna="#BE9662" />
    <PohonKurma x={700} tinggi={460} />
    {(tokoh === 'dua' || tokoh === 'tidak') && <Sumur x={560} />}
    <Kambing x={140} y={HORIZON + 140} />
    <Kambing x={940} y={HORIZON + 130} balik />
    {tokoh === 'dua' && (
      <>
        {/* laki-laki Anshar yang menegur */}
        <Tokoh x={360} masukDari={jalanMasuk ? -150 : undefined} warna="#5C4434" kainKepala="#EDE3D0" gerak="tegur" tinggi={380} />
        {/* saudaranya yang pemalu, sedikit menunduk */}
        <Tokoh x={780} masukDari={jalanMasuk ? 1230 : undefined} warna="#3F6A6A" kainKepala="#D8CDB8" menunduk balik tinggi={350} />
      </>
    )}
    {tokoh === 'satu' && <Tokoh x={500} masukDari={jalanMasuk ? 1200 : undefined} warna="#3F6A6A" kainKepala="#D8CDB8" menunduk tinggi={360} />}
    {tokoh === 'batu' && (
      <>
        <Tokoh x={400} warna="#5C4434" kainKepala="#EDE3D0" menunduk gerak="angkat" tinggi={370} />
        <Batu dariX={520} keX={980} mulai={25} lama={Math.min(90, durasi * 0.5)} />
      </>
    )}
    {cahayaMulai !== undefined && <Cahaya mulai={cahayaMulai} />}
    {redup && <rect x={0} y={0} width={W} height={H} fill="#1A140F" opacity={0.45} />}
    <Partikel suasana={suasana} />
    <AlasGelap />
  </Kamera>
);

const PemandanganKemah: React.FC<{durasi: number; redup?: boolean}> = ({durasi, redup}) => (
  <Kamera durasi={durasi} dari={1} ke={1.08}>
    <Langit suasana="magrib" />
    <Tanah suasana="magrib" />
    <PohonKurma x={150} tinggi={430} />
    <PohonKurma x={950} tinggi={360} skala={-1} />
    <Kemah x={540} warna={['#7A4A4A', '#94605A']} />
    <ApiUnggun x={880} y={HORIZON + 260} />
    {redup && <rect x={0} y={0} width={W} height={H} fill="#1A0F14" opacity={0.3} />}
    <Partikel suasana="magrib" />
    <AlasGelap />
  </Kamera>
);

const PemandanganRumahMalam: React.FC<{durasi: number; redup?: boolean}> = ({durasi, redup}) => (
  <Kamera durasi={durasi} dari={1.06} ke={1}>
    <Langit suasana="malam" />
    <Tanah suasana="malam" />
    <Rumah x={40} w={180} h={250} warna="#3E3448" />
    <Rumah x={330} w={420} h={430} warna="#5A4A5E" />
    <Jendela x={360} y={HORIZON - 320} w={80} h={100} />
    <Jendela x={640} y={HORIZON - 320} w={80} h={100} />
    <Rumah x={860} w={200} h={290} warna="#3E3448" />
    <Lentera x={300} y={HORIZON - 260} />
    <PohonKurma x={800} tinggi={380} />
    {redup && <rect x={0} y={0} width={W} height={H} fill="#0E0B14" opacity={0.3} />}
    <Partikel suasana="malam" />
    <AlasGelap />
  </Kamera>
);

// Oasis pagi: kolam beriak, bunga tumbuh, seorang pemuda berjalan menunduk (hadist no. 2)
const PemandanganOasis: React.FC<{durasi: number; redup?: boolean; tokoh?: boolean}> = ({durasi, redup, tokoh = true}) => (
  <Kamera durasi={durasi} dari={1.08} ke={1}>
    <Langit suasana="pagi" />
    <Tanah suasana="pagi" />
    <PohonKurma x={110} tinggi={520} />
    <PohonKurma x={260} tinggi={400} skala={-1} />
    <PohonKurma x={860} tinggi={480} skala={-1} />
    <PohonKurma x={990} tinggi={380} />
    <Kolam cx={600} cy={HORIZON + 230} rx={330} ry={80} />
    {[[300, 0, '#F28FA0'], [380, 12, '#F6C35C'], [880, 6, '#F28FA0'], [950, 20, '#B98CE0'], [220, 26, '#F6C35C'], [820, 34, '#F6C35C']].map(([x, t, w], i) => (
      <Bunga key={i} x={x as number} y={HORIZON + 330 + (i % 2) * 30} warna={w as string} tunda={(t as number) + 10} />
    ))}
    {tokoh && <Tokoh x={330} masukDari={-140} warna="#3F6A6A" kainKepala="#E9E2D0" menunduk tinggi={360} />}
    {redup && <rect x={0} y={0} width={W} height={H} fill="#0F1A18" opacity={0.3} />}
    <Partikel suasana="pagi" />
    <AlasGelap />
  </Kamera>
);

// Pohon iman di waktu fajar (hadist no. 3)
const PemandanganPohon: React.FC<{durasi: number; redup?: boolean}> = ({durasi, redup}) => (
  <Kamera durasi={durasi} dari={1.1} ke={1}>
    <Langit suasana="pagi" />
    <Tanah suasana="pagi" />
    <PohonIman />
    <Kambing x={180} y={HORIZON + 160} />
    {redup && <rect x={0} y={0} width={W} height={H} fill="#0F1A18" opacity={0.25} />}
    <Partikel suasana="pagi" />
    <AlasGelap />
  </Kamera>
);

// Perkemahan di waktu magrib dengan api unggun (hadist no. 4)
const PemandanganPerkemahan: React.FC<{durasi: number; redup?: boolean}> = ({durasi, redup}) => (
  <Kamera durasi={durasi} dari={1.08} ke={1}>
    <Langit suasana="magrib" />
    <Tanah suasana="magrib" />
    <Kemah x={200} skala={0.55} warna={['#6E4045', '#875452']} />
    <Kemah x={870} skala={0.65} warna={['#7A4A4A', '#94605A']} />
    <Kemah x={530} skala={0.45} warna={['#5E383E', '#764A4C']} />
    <PohonKurma x={60} tinggi={420} />
    <ApiUnggun x={540} y={HORIZON + 300} />
    {redup && <rect x={0} y={0} width={W} height={H} fill="#1A0F14" opacity={0.3} />}
    <Partikel suasana="magrib" />
    <AlasGelap />
  </Kamera>
);

// Pasar Madinah: kios-kios beratap kain (hadist no. 6)
const PemandanganPasar: React.FC<{durasi: number; redup?: boolean; tokoh?: boolean; suasana?: Suasana}> = ({durasi, redup, tokoh = true, suasana = 'siang'}) => (
  <Kamera durasi={durasi} dari={1.08} ke={1}>
    <Langit suasana={suasana} />
    <Tanah suasana={suasana} />
    <Rumah x={0} w={180} h={330} warna="#B98A55" />
    <Rumah x={880} w={200} h={360} warna="#BE9662" />
    <PohonKurma x={540} tinggi={520} />
    <Kios x={60} w={250} warna={['#A8483A', '#EBDDBF']} />
    <Kios x={420} w={230} warna={['#3F6A6A', '#E6DCC2']} barang="#9AA84A" />
    <Kios x={770} w={250} warna={['#8C5A2E', '#EFE1C2']} />
    {tokoh && (
      <>
        <Tokoh x={300} masukDari={-140} warna="#5C4434" kainKepala="#EDE3D0" tinggi={360} />
        <Tokoh x={760} warna="#6B5A3A" kainKepala="#E4D7BC" balik gerak="tegur" tinggi={340} />
      </>
    )}
    {redup && <rect x={0} y={0} width={W} height={H} fill="#1A140F" opacity={0.4} />}
    <Partikel suasana={suasana} />
    <AlasGelap />
  </Kamera>
);

// Kamar di malam hari: jendela bulan, sajadah, lilin (hadist no. 7)
const PemandanganKamar: React.FC<{durasi: number; redup?: boolean; padamMulai?: number}> = ({durasi, redup, padamMulai}) => {
  const f = useCurrentFrame();
  return (
    <Kamera durasi={durasi} dari={1.1} ke={1}>
      <defs>
        <linearGradient id="dinding" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2A2340" />
          <stop offset="1" stopColor="#3B2F45" />
        </linearGradient>
        <linearGradient id="langitJendela" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0F1530" />
          <stop offset="1" stopColor="#2A3361" />
        </linearGradient>
      </defs>
      <rect x={-100} y={-100} width={W + 200} height={H + 200} fill="url(#dinding)" />
      {/* jendela lengkung */}
      <path d="M 340 1000 V 560 A 200 200 0 0 1 740 560 V 1000 Z" fill="url(#langitJendela)" stroke="#5A4A5E" strokeWidth={18} />
      {[[420, 560], [650, 500], [560, 700], [690, 820], [400, 860]].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={3} fill="#FFF3D0" opacity={0.5 + 0.4 * Math.sin(f / 15 + i)} />
      ))}
      <circle cx={600} cy={600} r={60} fill="#F4E6B8" />
      <circle cx={625} cy={585} r={56} fill="#141A38" />
      <path d="M 540 1000 V 380 M 340 760 H 740" stroke="#5A4A5E" strokeWidth={10} />
      {/* cahaya bulan di lantai */}
      <path d="M 340 1000 L 740 1000 L 900 1500 L 180 1500 Z" fill="#B9C3F0" opacity={0.08} />
      {/* lantai */}
      <rect x={-100} y={1150} width={W + 200} height={900} fill="#2B2130" />
      {/* sajadah */}
      <g transform="translate(540 1400) skewX(-8)">
        <rect x={-150} y={-260} width={300} height={420} rx={10} fill="#7A2E38" />
        <rect x={-125} y={-235} width={250} height={370} rx={6} fill="none" stroke="#D9B26A" strokeWidth={6} />
        <path d="M -70 -150 V -200 A 70 70 0 0 1 70 -200 V -150 Z" fill="#D9B26A" opacity={0.85} />
        {[-80, 0, 80].map((x) => (
          <rect key={x} x={x - 4} y={150} width={8} height={30} fill="#D9B26A" />
        ))}
      </g>
      <Lilin x={860} y={1240} padamMulai={padamMulai} />
      {redup && <rect x={0} y={0} width={W} height={H} fill="#0E0B14" opacity={0.3} />}
      <AlasGelap />
    </Kamera>
  );
};

// Kebun kurma: piring kurma, satu kurma dibelah dan diberikan (hadist no. 8)
const PemandanganKebunKurma: React.FC<{durasi: number; redup?: boolean; tokoh?: boolean}> = ({durasi, redup, tokoh = true}) => (
  <Kamera durasi={durasi} dari={1.06} ke={1}>
    <Langit suasana="senja" />
    <Matahari />
    <Tanah suasana="senja" />
    <PohonKurma x={90} tinggi={560} />
    <PohonKurma x={260} tinggi={430} skala={-1} />
    <PohonKurma x={820} tinggi={520} skala={-1} />
    <PohonKurma x={1000} tinggi={420} />
    {tokoh && (
      <>
        <Tokoh x={330} warna="#5C4434" kainKepala="#EDE3D0" gerak="angkat" tinggi={370} />
        <Tokoh x={760} masukDari={1200} warna="#7A6A55" kainKepala="#D8CDB8" menunduk balik tinggi={330} />
      </>
    )}
    <PiringKurma x={545} y={HORIZON + 130} skala={1.5} belahMulai={tokoh ? 50 : 20} />
    {redup && <rect x={0} y={0} width={W} height={H} fill="#1A140F" opacity={0.4} />}
    <Partikel suasana="senja" />
    <AlasGelap />
  </Kamera>
);

// Taman pagi: dua orang bertemu, hati melayang = kata yang baik (hadist no. 9)
const PemandanganSapa: React.FC<{durasi: number; redup?: boolean}> = ({durasi, redup}) => (
  <Kamera durasi={durasi} dari={1.08} ke={1}>
    <Langit suasana="pagi" />
    <Tanah suasana="pagi" />
    <Rumah x={30} w={190} h={280} warna="#C9A271" />
    <Rumah x={860} w={200} h={310} warna="#C29766" />
    <PohonKurma x={250} tinggi={440} />
    <PohonKurma x={840} tinggi={400} skala={-1} />
    <Tokoh x={380} masukDari={-140} warna="#3F6A6A" kainKepala="#E9E2D0" gerak="tegur" tinggi={360} />
    <Tokoh x={700} masukDari={1220} warna="#6B4F7A" kainKepala="#E4DAC8" balik tinggi={350} />
    <HatiTerbang x={540} y={HORIZON - 120} mulai={50} />
    {[[200, 0, '#F28FA0'], [300, 14, '#F6C35C'], [800, 8, '#B98CE0'], [900, 22, '#F28FA0']].map(([x, t, w], i) => (
      <Bunga key={i} x={x as number} y={HORIZON + 330 + (i % 2) * 30} warna={w as string} tunda={(t as number) + 20} />
    ))}
    {redup && <rect x={0} y={0} width={W} height={H} fill="#0F1A18" opacity={0.3} />}
    <Partikel suasana="pagi" />
    <AlasGelap />
  </Kamera>
);

// Fajar: matahari terbit, dua saudara saling menyapa dengan wajah berseri (hadist no. 10)
const PemandanganFajar: React.FC<{durasi: number; redup?: boolean; tokoh?: boolean}> = ({durasi, redup, tokoh = true}) => (
  <Kamera durasi={durasi} dari={1} ke={1.08}>
    <Langit suasana="pagi" />
    <SinarPagi />
    <Tanah suasana="pagi" />
    <Rumah x={20} w={200} h={300} warna="#C9A271" />
    <Rumah x={240} w={150} h={210} warna="#BF9563" />
    <Rumah x={850} w={210} h={320} warna="#C29766" />
    <PohonKurma x={760} tinggi={420} />
    {tokoh && (
      <>
        <Tokoh x={420} masukDari={-140} warna="#5C4434" kainKepala="#EDE3D0" gerak="tegur" tinggi={360} />
        <Tokoh x={660} masukDari={1220} warna="#3F6A6A" kainKepala="#E9E2D0" balik gerak="tegur" tinggi={355} />
      </>
    )}
    {redup && <rect x={0} y={0} width={W} height={H} fill="#0F1A18" opacity={0.3} />}
    <Partikel suasana="pagi" />
    <AlasGelap />
  </Kamera>
);

// Majelis di bawah naungan kurma; Rasulullah ﷺ hanya ditandai cahaya (hadist no. 11 & 15)
const PemandanganMajelis: React.FC<{durasi: number; redup?: boolean; suasana?: Suasana; menunduk?: boolean; cahaya?: boolean}> = ({
  durasi, redup, suasana = 'siang', menunduk, cahaya = true,
}) => (
  <Kamera durasi={durasi} dari={1.08} ke={1}>
    <Langit suasana={suasana} />
    <Tanah suasana={suasana} />
    <Rumah x={760} w={260} h={320} warna="#BE9662" />
    <PohonKurma x={180} tinggi={560} />
    <PohonKurma x={330} tinggi={480} skala={-1} />
    <PohonKurma x={700} tinggi={520} skala={-1} />
    {cahaya && <Cahaya mulai={-60} />}
    {[
      [400, 1.0, '#5C4434'], [560, 0.95, '#3F6A6A'], [720, 1.0, '#6B5A3A'], [880, 0.95, '#4E5B7A'],
      [470, 1.15, '#7A4A4A'], [650, 1.15, '#5C6B3A'], [830, 1.15, '#5C4434'],
    ].map(([x, sk, w], i) => (
      <TokohDuduk key={i} x={x as number} y={HORIZON + (i < 4 ? 140 : 250)} skala={sk as number} warna={w as string} menunduk={menunduk} balik />
    ))}
    {redup && <rect x={0} y={0} width={W} height={H} fill="#1A140F" opacity={0.4} />}
    <Partikel suasana={suasana} />
    <AlasGelap />
  </Kamera>
);

// Masjid sederhana Madinah: jamaah duduk mendengar, atau berdiri dalam shaf (hadist no. 12 & 14)
const PemandanganMasjid: React.FC<{durasi: number; redup?: boolean; shaf?: boolean; suara?: boolean; kosong?: boolean}> = ({durasi, redup, shaf, suara, kosong}) => (
  <Kamera durasi={durasi} dari={1.06} ke={1}>
    <Langit suasana="siang" />
    <Tanah suasana="siang" />
    <MasjidSederhana />
    <Cahaya mulai={-60} />
    {suara && <GelombangSuara x={60} y={HORIZON - 160} />}
    {kosong ? null : shaf
      ? [260, 380, 500, 620, 740, 860].map((x, i) => (
          <Tokoh key={i} x={x} warna={['#5C4434', '#3F6A6A', '#6B5A3A', '#4E5B7A', '#7A4A4A', '#5C6B3A'][i]} kainKepala="#EDE6D8" menunduk tinggi={300} balik />
        ))
      : [
          [380, 1.0, '#5C4434'], [560, 1.0, '#3F6A6A'], [740, 1.0, '#6B5A3A'], [920, 1.0, '#4E5B7A'],
          [470, 1.12, '#7A4A4A'], [660, 1.12, '#5C6B3A'], [850, 1.12, '#5C4434'],
        ].map(([x, sk, w], i) => (
          <TokohDuduk key={i} x={x as number} y={HORIZON + (i < 4 ? 140 : 250)} skala={sk as number} warna={w as string} balik />
        ))}
    {redup && <rect x={0} y={0} width={W} height={H} fill="#1A140F" opacity={0.4} />}
    <Partikel suasana="siang" />
    <AlasGelap />
  </Kamera>
);

// Padang Arafah saat Haji Wada' (hadist no. 13)
const PemandanganArafah: React.FC<{durasi: number; redup?: boolean}> = ({durasi, redup}) => (
  <Kamera durasi={durasi} dari={1.1} ke={1}>
    <Langit suasana="senja" />
    <Matahari />
    <Tanah suasana="senja" />
    <BukitArafah />
    <Kemah x={110} skala={0.4} warna={['#EDE3D0', '#D9CDB4']} />
    <Kemah x={980} skala={0.45} warna={['#EDE3D0', '#D9CDB4']} />
    {redup && <rect x={0} y={0} width={W} height={H} fill="#1A140F" opacity={0.4} />}
    <Partikel suasana="senja" />
    <AlasGelap />
  </Kamera>
);

// Kebun bunga dengan kupu-kupu: senyum Rasulullah ﷺ (hadist no. 16)
const PemandanganKebunBunga: React.FC<{durasi: number; redup?: boolean}> = ({durasi, redup}) => (
  <Kamera durasi={durasi} dari={1.1} ke={1}>
    <Langit suasana="pagi" />
    <Tanah suasana="pagi" />
    <PohonKurma x={120} tinggi={470} />
    <PohonKurma x={960} tinggi={430} skala={-1} />
    <Rumah x={380} w={320} h={260} warna="#C9A271" />
    {Array.from({length: 16}).map((_, i) => (
      <Bunga
        key={i}
        x={70 + i * 62}
        y={HORIZON + 200 + (i % 3) * 45}
        warna={['#F28FA0', '#F6C35C', '#B98CE0', '#F7A07A'][i % 4]}
        tunda={10 + i * 4}
        skala={0.9 + (i % 3) * 0.15}
      />
    ))}
    <KupuKupu x={200} y={HORIZON - 200} />
    <KupuKupu x={600} y={HORIZON - 320} warna="#F28FA0" tunda={60} />
    <KupuKupu x={900} y={HORIZON - 150} warna="#9ED3D0" tunda={120} />
    {redup && <rect x={0} y={0} width={W} height={H} fill="#0F1A18" opacity={0.3} />}
    <Partikel suasana="pagi" />
    <AlasGelap />
  </Kamera>
);

// Menyambut tamu di depan rumah saat magrib (hadist no. 17)
const PemandanganTamu: React.FC<{durasi: number; redup?: boolean; tokoh?: boolean}> = ({durasi, redup, tokoh = true}) => (
  <Kamera durasi={durasi} dari={1.08} ke={1}>
    <Langit suasana="magrib" />
    <Tanah suasana="magrib" />
    <Rumah x={300} w={480} h={420} warna="#8C6A58" />
    <Jendela x={340} y={HORIZON - 300} w={80} h={100} />
    <Jendela x={660} y={HORIZON - 300} w={80} h={100} />
    <Lentera x={250} y={HORIZON - 240} />
    <PohonKurma x={110} tinggi={430} />
    <PohonKurma x={960} tinggi={380} skala={-1} />
    {tokoh && (
      <>
        <Tokoh x={460} warna="#5C4434" kainKepala="#EDE3D0" gerak="angkat" tinggi={360} />
        <Tokoh x={760} masukDari={1220} warna="#6B5A3A" kainKepala="#D8CDB8" balik tinggi={350} />
      </>
    )}
    <PiringKurma x={600} y={HORIZON + 250} skala={1.1} belahMulai={100000} />
    {redup && <rect x={0} y={0} width={W} height={H} fill="#1A0F14" opacity={0.3} />}
    <Partikel suasana="magrib" />
    <AlasGelap />
  </Kamera>
);

// Rumah di Makkah malam hari, mutiara bercahaya melayang (hadist no. 18)
const PemandanganMutiara: React.FC<{durasi: number; redup?: boolean}> = ({durasi, redup}) => (
  <Kamera durasi={durasi} dari={1.06} ke={1}>
    <Langit suasana="malam" />
    <Tanah suasana="malam" />
    <path d={`M -50 ${HORIZON + 20} L 200 ${HORIZON - 260} L 420 ${HORIZON + 20} Z`} fill="#2B2742" />
    <path d={`M 640 ${HORIZON + 20} L 900 ${HORIZON - 300} L 1130 ${HORIZON + 20} Z`} fill="#2B2742" />
    <Rumah x={330} w={420} h={330} warna="#5A4A5E" />
    <Jendela x={380} y={HORIZON - 230} w={80} h={100} />
    <Jendela x={620} y={HORIZON - 230} w={80} h={100} />
    <MutiaraNaik />
    {redup && <rect x={0} y={0} width={W} height={H} fill="#0E0B14" opacity={0.3} />}
    <Partikel suasana="malam" />
    <AlasGelap />
  </Kamera>
);

// Kafilah unta berangkat saat fajar (hadist no. 19)
const PemandanganKafilah: React.FC<{durasi: number; redup?: boolean; tokoh?: boolean}> = ({durasi, redup, tokoh = true}) => (
  <Kamera durasi={durasi} dari={1} ke={1.06}>
    <Langit suasana="pagi" />
    <SinarPagi cx={820} cy={HORIZON - 20} />
    <Tanah suasana="pagi" />
    <Rumah x={20} w={180} h={260} warna="#C9A271" />
    <PohonKurma x={230} tinggi={420} />
    <Unta x={300} y={HORIZON + 40} skala={0.8} muatan="#A8483A" jalan={1.2} />
    <Unta x={560} y={HORIZON + 60} skala={0.9} muatan="#3F6A6A" jalan={1.2} />
    {tokoh && <Tokoh x={160} warna="#5C4434" kainKepala="#EDE3D0" gerak="angkat" tinggi={360} />}
    {redup && <rect x={0} y={0} width={W} height={H} fill="#0F1A18" opacity={0.3} />}
    <Partikel suasana="pagi" />
    <AlasGelap />
  </Kamera>
);

// Pagi hari raya: jalan bercabang, pergi lewat satu jalan, pulang lewat jalan lain (hadist no. 20)
const PemandanganIed: React.FC<{durasi: number; redup?: boolean}> = ({durasi, redup}) => (
  <Kamera durasi={durasi} dari={1.06} ke={1}>
    <Langit suasana="pagi" />
    <SinarPagi cx={540} cy={HORIZON - 60} />
    <Tanah suasana="pagi" />
    <Rumah x={0} w={200} h={300} warna="#C9A271" />
    <Rumah x={880} w={200} h={320} warna="#C29766" />
    <PohonKurma x={540} tinggi={360} />
    <JalanBercabang />
    <Tokoh x={300} masukDari={460} warna="#3F6A6A" kainKepala="#F6F2EA" tinggi={300} />
    <Tokoh x={790} masukDari={640} warna="#7A4A4A" kainKepala="#F6F2EA" balik tinggi={290} />
    {redup && <rect x={0} y={0} width={W} height={H} fill="#0F1A18" opacity={0.3} />}
    <Partikel suasana="pagi" />
    <AlasGelap />
  </Kamera>
);

// Lembah dengan celah atas & bawah menuju Makkah (hadist no. 21)
const PemandanganLembah: React.FC<{durasi: number; redup?: boolean; suasana?: Suasana}> = ({durasi, redup, suasana = 'pagi'}) => (
  <Kamera durasi={durasi} dari={1.08} ke={1}>
    <Langit suasana={suasana} />
    {suasana === 'pagi' && <SinarPagi cx={540} cy={HORIZON - 380} />}
    <Tanah suasana={suasana} />
    <CelahBukit />
    <Unta x={120} y={HORIZON + 150} skala={0.75} muatan="#A8483A" jalan={0.9} />
    <Unta x={-140} y={HORIZON + 190} skala={0.8} muatan="#3F6A6A" jalan={0.9} />
    <PohonKurma x={960} tinggi={380} skala={-1} />
    {redup && <rect x={0} y={0} width={W} height={H} fill="#0F1A18" opacity={0.3} />}
    <Partikel suasana={suasana} />
    <AlasGelap />
  </Kamera>
);

// Ruang dalam rumah, cahaya hangat dari jendela; isi berbeda tiap hadist (no. 22, 23, 24)
const PemandanganRuang: React.FC<{durasi: number; redup?: boolean; isi: 'sisir' | 'wudhu' | 'kain' | 'pakaian'}> = ({durasi, redup, isi}) => {
  const sore = isi === 'kain';
  return (
    <Kamera durasi={durasi} dari={1.08} ke={1}>
      <defs>
        <linearGradient id={`dindingRuang-${isi}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={sore ? '#4A3A44' : '#C9A777'} />
          <stop offset="1" stopColor={sore ? '#5E4A4E' : '#D9BC8C'} />
        </linearGradient>
        <linearGradient id={`langitRuang-${isi}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={sore ? '#E58A5C' : '#9FD0E8'} />
          <stop offset="1" stopColor={sore ? '#F6C38A' : '#E8F3F0'} />
        </linearGradient>
      </defs>
      <rect x={-100} y={-100} width={W + 200} height={H + 200} fill={`url(#dindingRuang-${isi})`} />
      <path d="M 340 980 V 560 A 200 200 0 0 1 740 560 V 980 Z" fill={`url(#langitRuang-${isi})`} stroke={sore ? '#3A2C34' : '#8E6A4A'} strokeWidth={18} />
      <path d="M 540 980 V 380 M 340 740 H 740" stroke={sore ? '#3A2C34' : '#8E6A4A'} strokeWidth={10} />
      <path d="M 340 980 L 740 980 L 940 1500 L 140 1500 Z" fill="#FFF3D0" opacity={sore ? 0.08 : 0.16} />
      <rect x={-100} y={1150} width={W + 200} height={900} fill={sore ? '#3A2C30' : '#8E6A4A'} />
      <rect x={-100} y={1150} width={W + 200} height={14} fill="#000" opacity={0.15} />
      {isi === 'sisir' && (
        <>
          <rect x={100} y={1180} width={360} height={30} rx={8} fill="#6B4A2E" />
          <rect x={140} y={1210} width={20} height={70} fill="#5A3C24" />
          <rect x={440} y={1210} width={20} height={70} fill="#5A3C24" />
          <Sisir x={300} y={1150} />
          <Kendi x={860} y={1110} skala={0.6} tuang={false} />
          <Sandal x={700} y={1250} skala={0.85} mulai={40} />
        </>
      )}
      {isi === 'wudhu' && (
        <>
          <ellipse cx={240} cy={1260} rx={150} ry={40} fill="#7E8C92" />
          <ellipse cx={240} cy={1250} rx={120} ry={26} fill="#9ED3E8" opacity={0.7} />
          <Kendi x={380} y={1010} skala={0.9} mulai={20} />
          <PiringKurma x={800} y={1250} skala={1.1} belahMulai={100000} />
          <text x={240} y={1350} textAnchor="middle" fontSize={34} fontWeight={700} fill="#F6C35C" fontFamily="sans-serif">KANAN</text>
          <text x={800} y={1350} textAnchor="middle" fontSize={34} fontWeight={700} fill="#F6C35C" fontFamily="sans-serif">KANAN</text>
        </>
      )}
      {isi === 'pakaian' && (
        <>
          <Jubah x={190} y={720} skala={1.05} />
          <rect x={560} y={1170} width={420} height={30} rx={8} fill="#6B4A2E" />
          <rect x={580} y={1200} width={20} height={70} fill="#5A3C24" />
          <rect x={940} y={1200} width={20} height={70} fill="#5A3C24" />
          <PiringKurma x={700} y={1150} skala={0.8} belahMulai={100000} />
          <Gelas x={890} y={1085} skala={0.9} />
        </>
      )}
      {isi === 'kain' && (
        <>
          <KainPutih x={540} y={1290} />
          <Kendi x={860} y={1180} skala={0.6} tuang={false} />
          <Lentera x={200} y={900} />
        </>
      )}
      {redup && <rect x={0} y={0} width={W} height={H} fill="#1A140F" opacity={0.3} />}
      <AlasGelap />
    </Kamera>
  );
};

// Teras masjid: sandal dipakai kanan dulu / dilepas kiri dulu (hadist no. 25)
const PemandanganTerasMasjid: React.FC<{durasi: number; redup?: boolean; lepas?: boolean}> = ({durasi, redup, lepas}) => (
  <Kamera durasi={durasi} dari={1.06} ke={1}>
    <Langit suasana="siang" />
    <Tanah suasana="siang" />
    <MasjidSederhana />
    <rect x={-100} y={HORIZON + 120} width={W + 200} height={40} fill="#E9D7B0" opacity={0.7} />
    <Sandal x={540} y={HORIZON + 210} skala={1.1} mulai={40} lepas={lepas} />
    {redup && <rect x={0} y={0} width={W} height={H} fill="#1A140F" opacity={0.35} />}
    <Partikel suasana="siang" />
    <AlasGelap />
  </Kamera>
);

// Tempat wudhu di halaman masjid (hadist no. 27)
const PemandanganTempatWudhu: React.FC<{durasi: number; redup?: boolean}> = ({durasi, redup}) => (
  <Kamera durasi={durasi} dari={1.06} ke={1}>
    <Langit suasana="pagi" />
    <SinarPagi cx={880} cy={HORIZON - 200} />
    <Tanah suasana="pagi" />
    <MasjidSederhana />
    <Pancuran x={170} y={HORIZON + 40} jumlah={5} />
    {redup && <rect x={0} y={0} width={W} height={H} fill="#1A140F" opacity={0.3} />}
    <Partikel suasana="pagi" />
    <AlasGelap />
  </Kamera>
);

// Mina: perkemahan putih dan tiang jamrah (hadist no. 28)
const PemandanganMina: React.FC<{durasi: number; redup?: boolean}> = ({durasi, redup}) => (
  <Kamera durasi={durasi} dari={1.08} ke={1}>
    <Langit suasana="pagi" />
    <SinarPagi cx={540} cy={HORIZON - 320} />
    <path d={`M -60 ${HORIZON + 20} L 160 ${HORIZON - 300} L 380 ${HORIZON + 20} Z`} fill="#A07E5C" />
    <path d={`M 700 ${HORIZON + 20} L 950 ${HORIZON - 340} L 1160 ${HORIZON + 20} Z`} fill="#A07E5C" />
    <path d={`M 260 ${HORIZON + 20} L 560 ${HORIZON - 200} L 820 ${HORIZON + 20} Z`} fill="#B08C66" />
    <Tanah suasana="pagi" />
    {[60, 250, 830, 1020].map((x, i) => (
      <Kemah key={i} x={x} skala={0.32} warna={['#F4EFE4', '#DCD3C0']} />
    ))}
    <Kemah x={150} skala={0.45} warna={['#F4EFE4', '#DCD3C0']} />
    <Kemah x={930} skala={0.45} warna={['#F4EFE4', '#DCD3C0']} />
    <TiangJamrah x={540} y={HORIZON + 160} skala={1.2} />
    {redup && <rect x={0} y={0} width={W} height={H} fill="#1A140F" opacity={0.3} />}
    <Partikel suasana="pagi" />
    <AlasGelap />
  </Kamera>
);

// Hidangan bersama di atas sufrah; malam: tulisan basmalah bercahaya (hadist no. 29 & 30)
const PemandanganHidangan: React.FC<{durasi: number; redup?: boolean; malam?: boolean; tokoh?: boolean}> = ({durasi, redup, malam, tokoh = true}) => {
  const f = useCurrentFrame();
  const bis = interpolate(f, [30, 75], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (
    <Kamera durasi={durasi} dari={1.08} ke={1}>
      <defs>
        <linearGradient id={`dindingHidangan-${malam ? 'm' : 's'}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={malam ? '#2E2638' : '#C9A777'} />
          <stop offset="1" stopColor={malam ? '#43354A' : '#D9BC8C'} />
        </linearGradient>
      </defs>
      <rect x={-100} y={-100} width={W + 200} height={H + 200} fill={`url(#dindingHidangan-${malam ? 'm' : 's'})`} />
      <path d="M 380 900 V 620 A 160 160 0 0 1 700 620 V 900 Z" fill={malam ? '#141A38' : '#9FD0E8'} stroke={malam ? '#5A4A5E' : '#8E6A4A'} strokeWidth={16} />
      {malam && <circle cx={600} cy={640} r={40} fill="#F4E6B8" />}
      {malam && <circle cx={618} cy={630} r={36} fill="#141A38" />}
      <rect x={-100} y={1080} width={W + 200} height={900} fill={malam ? '#2B2130' : '#8E6A4A'} />
      {malam && <Lentera x={170} y={820} />}
      {tokoh && (
        <>
          <TokohDuduk x={150} y={1200} warna="#5C4434" />
          <TokohDuduk x={930} y={1200} warna="#3F6A6A" balik />
          <TokohDuduk x={300} y={1150} warna="#6B5A3A" skala={0.85} />
          <TokohDuduk x={780} y={1150} warna="#7A4A4A" skala={0.85} balik />
        </>
      )}
      <Sufrah x={540} y={1250} skala={0.95} />
      {malam && !redup && (
        <text x={540} y={500} textAnchor="middle" fontFamily={ARABIC_FONT} fontSize={110} fontWeight={700} fill="#F2C46D" opacity={bis} style={{filter: 'drop-shadow(0 0 18px rgba(242,196,109,0.6))'}}>
          بِسْمِ اللَّهِ
        </text>
      )}
      {redup && <rect x={0} y={0} width={W} height={H} fill="#1A140F" opacity={0.3} />}
      <AlasGelap />
    </Kamera>
  );
};

// Deretan rumah Madinah; satu pintu disorot (kisah tanpa tokoh: no. 685, 687)
const PemandanganPintu: React.FC<{durasi: number; redup?: boolean; sorot?: number; suasana?: Suasana}> = ({durasi, redup, sorot, suasana = 'siang'}) => {
  const f = useCurrentFrame();
  const malam = suasana === 'malam';
  const rumah: Array<[number, number, number, string]> = [
    [40, 300, 330, '#C9A271'],
    [380, 320, 380, '#BF915C'],
    [740, 300, 340, '#C9A271'],
  ];
  return (
    <Kamera durasi={durasi} dari={1.06} ke={1}>
      <Langit suasana={suasana} />
      <Tanah suasana={suasana} />
      {rumah.map(([x, w, h, warna], i) => {
        const y = HORIZON + 20 - h;
        const nyala = sorot === i ? 0.55 + 0.25 * Math.sin(f / 9) : 0;
        return (
          <g key={i}>
            <rect x={x} y={y} width={w} height={h} fill={warna} rx={6} />
            <rect x={x - 6} y={y - 10} width={w + 12} height={14} fill={warna} rx={4} opacity={0.85} />
            {/* pintu kayu */}
            <rect x={x + w * 0.34} y={y + h - 170} width={w * 0.32} height={170} rx={w * 0.16} fill="#6E4A2C" />
            <path d={`M ${x + w * 0.5} ${y + h - 165} V ${y + h}`} stroke="#4E3220" strokeWidth={4} />
            <circle cx={x + w * 0.56} cy={y + h - 80} r={5} fill="#D9B26A" />
            {/* jendela */}
            <rect x={x + w * 0.1} y={y + 50} width={34} height={42} rx={17} fill={malam ? '#F6D98B' : '#5B4029'} opacity={malam ? 0.85 : 0.55} />
            <rect x={x + w * 0.9 - 34} y={y + 50} width={34} height={42} rx={17} fill={malam ? '#F6D98B' : '#5B4029'} opacity={malam ? 0.85 : 0.55} />
            {nyala > 0 && (
              <ellipse cx={x + w * 0.5} cy={y + h - 85} rx={w * 0.36} ry={120} fill="#FFE7A3" opacity={nyala * 0.6} />
            )}
          </g>
        );
      })}
      <PohonKurma x={350} tinggi={300} skala={0.8} />
      {malam && <Lentera x={540} y={HORIZON - 260} />}
      {redup && <rect x={0} y={0} width={W} height={H} fill="#1A140F" opacity={0.3} />}
      <Partikel suasana={suasana} />
      <AlasGelap />
    </Kamera>
  );
};

// Ruangan dengan cahaya (Nabi ﷺ hanya ditandai cahaya; tanpa tokoh) — no. 686, 690
const PemandanganRuangCahaya: React.FC<{durasi: number; redup?: boolean; malam?: boolean; cahaya?: boolean; isi?: React.ReactNode}> = ({durasi, redup, malam, cahaya = true, isi}) => {
  const f = useCurrentFrame();
  const denyut = 1 + Math.sin(f / 10) * 0.04;
  const kuat = interpolate(f, [0, 30], [0, 1], {extrapolateRight: 'clamp'});
  return (
    <Kamera durasi={durasi} dari={1.08} ke={1}>
      <defs>
        <linearGradient id={`dindingCahaya-${malam ? 'm' : 's'}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={malam ? '#2A2340' : '#C9A777'} />
          <stop offset="1" stopColor={malam ? '#3B2F45' : '#D9BC8C'} />
        </linearGradient>
        <radialGradient id="nurRuang" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#FFFBEA" stopOpacity="0.95" />
          <stop offset="0.35" stopColor="#FFF0C2" stopOpacity="0.55" />
          <stop offset="1" stopColor="#FFE7A3" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect x={-100} y={-100} width={W + 200} height={H + 200} fill={`url(#dindingCahaya-${malam ? 'm' : 's'})`} />
      <path d="M 120 900 V 560 A 140 140 0 0 1 400 560 V 900 Z" fill={malam ? '#141A38' : '#9FD0E8'} stroke={malam ? '#5A4A5E' : '#8E6A4A'} strokeWidth={14} />
      {malam && <circle cx={300} cy={600} r={40} fill="#F4E6B8" />}
      {malam && <circle cx={318} cy={588} r={37} fill="#141A38" />}
      <rect x={-100} y={1150} width={W + 200} height={900} fill={malam ? '#2B2130' : '#8E6A4A'} />
      {/* bantal duduk & tikar */}
      <rect x={160} y={1190} width={760} height={120} rx={20} fill={malam ? '#5A2E38' : '#7A2E38'} />
      <rect x={185} y={1210} width={710} height={80} rx={14} fill="none" stroke="#D9B26A" strokeWidth={5} />
      {[260, 820].map((x) => (
        <ellipse key={x} cx={x} cy={1160} rx={80} ry={36} fill="#3F6A6A" />
      ))}
      {malam ? <Lentera x={900} y={820} /> : <Kendi x={900} y={1070} skala={0.6} tuang={false} />}
      {isi}
      {cahaya && (
        <NurSosok x={660} y={1170} kuat={kuat} />
      )}
      {redup && <rect x={0} y={0} width={W} height={H} fill="#0E0B14" opacity={0.3} />}
      <AlasGelap />
    </Kamera>
  );
};

// Lapangan tempat anak-anak bermain (tanpa tokoh): bola kain menggelinding, garis permainan di pasir — no. 687
const PemandanganLapangan: React.FC<{durasi: number; redup?: boolean}> = ({durasi, redup}) => {
  const f = useCurrentFrame();
  const bx = 300 + 260 * Math.sin(f / 40);
  const by = HORIZON + 230 - Math.abs(Math.sin(f / 12)) * 60;
  return (
    <Kamera durasi={durasi} dari={1.06} ke={1}>
      <Langit suasana="pagi" />
      <Tanah suasana="pagi" />
      <Rumah x={40} w={220} h={260} warna="#C9A271" />
      <Rumah x={800} w={240} h={300} warna="#BF915C" />
      <PohonKurma x={560} tinggi={380} />
      {/* garis-garis permainan di pasir */}
      {[0, 1, 2, 3].map((k) => (
        <rect key={k} x={330 + k * 110} y={HORIZON + 300} width={90} height={90} fill="none" stroke="#B08C5A" strokeWidth={6} rx={6} />
      ))}
      {/* bola kain */}
      <ellipse cx={bx} cy={HORIZON + 290} rx={38} ry={10} fill="#000" opacity={0.15} />
      <circle cx={bx} cy={by} r={34} fill="#A8483A" />
      <path d={`M ${bx - 30} ${by} Q ${bx} ${by - 20} ${bx + 30} ${by}`} stroke="#F6E7C1" strokeWidth={5} fill="none" />
      <Sandal x={760} y={HORIZON + 260} skala={0.7} mulai={0} />
      {redup && <rect x={0} y={0} width={W} height={H} fill="#1A140F" opacity={0.3} />}
      <Partikel suasana="pagi" />
      <AlasGelap />
    </Kamera>
  );
};

// Dirham: tumpukan uang perak di atas kain, segenggam demi segenggam jatuh — no. 690

/* ---------- Kisah Ma'n bin Yazid (Riyadus Shalihin no. 5): tokoh tanpa wajah ---------- */
const YAZID = {warna: '#5C4434', kainKepala: '#EDE3D0', tinggi: 375};
const MAN = {warna: '#3F6A6A', kainKepala: '#D8CDB8', tinggi: 335};
const LELAKI = {warna: '#6B5A3A', kainKepala: '#E4D7BC', tinggi: 350};

// kantong dinar kecil yang berpindah dari (x1,y1) ke (x2,y2) antara frame mulai..mulai+lama
const Kantong: React.FC<{x1: number; y1: number; x2?: number; y2?: number; mulai?: number; lama?: number}> = ({x1, y1, x2 = x1, y2 = y1, mulai = 0, lama = 30}) => {
  const f = useCurrentFrame();
  const t = interpolate(f, [mulai, mulai + lama], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.quad)});
  const x = x1 + (x2 - x1) * t;
  const y = y1 + (y2 - y1) * t - Math.sin(t * Math.PI) * 50;
  const kilau = 0.6 + Math.sin(f / 6) * 0.25;
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle cx={0} cy={0} r={60} fill="#FFD98A" opacity={0.25 * kilau} />
      <path d="M -26 -6 Q -34 30 0 34 Q 34 30 26 -6 Q 12 -16 0 -14 Q -12 -16 -26 -6 Z" fill="#B88A4A" />
      <path d="M -12 -14 L -6 -26 L 6 -26 L 12 -14" fill="#9C7339" />
      <path d="M -14 -13 H 14" stroke="#F2C46D" strokeWidth={5} strokeLinecap="round" />
      <circle cx={-6} cy={12} r={6} fill="#E8C66A" opacity={0.8} />
    </g>
  );
};

const LatarRumahDinar: React.FC<{durasi: number; children?: React.ReactNode}> = ({durasi, children}) => (
  <Kamera durasi={durasi} dari={1.05} ke={1}>
    <rect x={-100} y={-100} width={W + 200} height={H + 200} fill="#3A2A20" />
    <rect x={-100} y={HORIZON + 120} width={W + 200} height={900} fill="#2B1F18" />
    <rect x={640} y={HORIZON - 420} width={230} height={260} rx={14} fill="#5D7FA3" opacity={0.55} />
    <path d={`M 640 ${HORIZON - 290} H 870 M 755 ${HORIZON - 420} V ${HORIZON - 160}`} stroke="#3A2A20" strokeWidth={10} />
    <Lentera x={150} y={HORIZON - 260} />
    {children}
    <AlasGelap />
  </Kamera>
);

const LatarMasjidTanpaCahaya: React.FC<{durasi: number; children?: React.ReactNode}> = ({durasi, children}) => (
  <Kamera durasi={durasi} dari={1.05} ke={1}>
    <Langit suasana="siang" />
    <Tanah suasana="siang" />
    <MasjidSederhana />
    {children}
    <Partikel suasana="siang" />
    <AlasGelap />
  </Kamera>
);

const yKantong = (tinggi: number) => HORIZON + 150 - tinggi * 0.42;

// 1. Yazid menyisihkan dinar untuk sedekah
const AdeganYazidDinar: React.FC<{durasi: number}> = ({durasi}) => (
  <LatarRumahDinar durasi={durasi}>
    <path d={`M 470 ${HORIZON + 250} L 900 ${HORIZON + 250} L 860 ${HORIZON + 160} L 510 ${HORIZON + 160} Z`} fill="#7A2E38" />
    {[560, 620, 680, 740, 800].map((x, i) => (
      <g key={i}>
        <ellipse cx={x} cy={HORIZON + 205 - (i % 2) * 14} rx={26} ry={9} fill="#8E8E92" />
        <ellipse cx={x} cy={HORIZON + 201 - (i % 2) * 14} rx={26} ry={9} fill="#D8D8DE" />
      </g>
    ))}
    <Tokoh x={360} {...YAZID} menunduk gerak="angkat" />
    <Kantong x1={720} y1={HORIZON + 170} x2={430} y2={yKantong(YAZID.tinggi)} mulai={25} lama={40} />
  </LatarRumahDinar>
);

// 2. Yazid menitipkannya kepada seorang laki-laki di masjid
const AdeganTitipMasjid: React.FC<{durasi: number}> = ({durasi}) => (
  <LatarMasjidTanpaCahaya durasi={durasi}>
    <Tokoh x={380} masukDari={-140} {...YAZID} gerak="angkat" />
    <Tokoh x={720} {...LELAKI} balik />
    <Kantong x1={450} y1={yKantong(YAZID.tinggi)} x2={655} y2={yKantong(LELAKI.tinggi)} mulai={55} lama={35} />
  </LatarMasjidTanpaCahaya>
);

// 3. Ma'n datang, mengambilnya, lalu membawanya kepada ayahnya
const AdeganManAmbil: React.FC<{durasi: number}> = ({durasi}) => (
  <LatarMasjidTanpaCahaya durasi={durasi}>
    <Tokoh x={720} {...LELAKI} balik gerak="angkat" />
    <Tokoh x={400} masukDari={-140} {...MAN} />
    <Kantong x1={655} y1={yKantong(LELAKI.tinggi)} x2={465} y2={yKantong(MAN.tinggi)} mulai={55} lama={35} />
  </LatarMasjidTanpaCahaya>
);

// 4. Yazid: "Demi Allah, bukan kamu yang aku maksud."
const AdeganAyahAnak: React.FC<{durasi: number}> = ({durasi}) => (
  <LatarRumahDinar durasi={durasi}>
    <Tokoh x={360} {...YAZID} gerak="tegur" />
    <Tokoh x={720} {...MAN} balik menunduk />
    <Kantong x1={655} y1={yKantong(MAN.tinggi)} />
  </LatarRumahDinar>
);

const PemandanganDirham: React.FC<{durasi: number; redup?: boolean}> = ({durasi, redup}) => {
  const f = useCurrentFrame();
  const koin = Array.from({length: 42}, (_, i) => ({
    x: 360 + ((i * 97) % 360),
    y: 1240 - Math.floor(i / 7) * 16 - (i % 3) * 6,
    t: 8 + i * 3,
  }));
  return (
    <Kamera durasi={durasi} dari={1.08} ke={1}>
      <rect x={-100} y={-100} width={W + 200} height={H + 200} fill="#3A2A20" />
      <rect x={-100} y={1150} width={W + 200} height={900} fill="#2B1F18" />
      {/* kain alas */}
      <path d="M 200 1300 L 880 1300 L 820 1130 L 260 1130 Z" fill="#7A2E38" />
      <path d="M 225 1285 L 855 1285 L 805 1145 L 275 1145 Z" fill="none" stroke="#D9B26A" strokeWidth={5} />
      {koin.map((k, i) => {
        const jatuh = interpolate(f - k.t, [0, 14], [-500, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.in(Easing.quad)});
        const tampak = f >= k.t ? 1 : 0;
        return (
          <g key={i} opacity={tampak} transform={`translate(0 ${jatuh})`}>
            <ellipse cx={k.x} cy={k.y} rx={30} ry={11} fill="#8E8E92" />
            <ellipse cx={k.x} cy={k.y - 4} rx={30} ry={11} fill="#D8D8DE" />
            <ellipse cx={k.x} cy={k.y - 4} rx={18} ry={6} fill="none" stroke="#A9A9B0" strokeWidth={3} />
          </g>
        );
      })}
      <Lentera x={160} y={760} />
      {redup && <rect x={0} y={0} width={W} height={H} fill="#0E0B14" opacity={0.3} />}
      <AlasGelap />
    </Kamera>
  );
};

const Latar: React.FC<{latar?: string; durasi: number; redup?: boolean}> = ({latar: penuh, durasi, redup}) => {
  if (React.useContext(TanpaLatarCtx)) return null;
  const [latar, gaya2D] = (penuh ?? '').split('@');
  if (gaya2D && !latar.startsWith('iso_')) {
    return <Gerak2DCtx.Provider value={gaya2D}><Latar latar={latar} durasi={durasi} redup={redup} /></Gerak2DCtx.Provider>;
  }
  return <LatarDasar latar={penuh} durasi={durasi} redup={redup} />;
};

const LatarDasar: React.FC<{latar?: string; durasi: number; redup?: boolean}> = ({latar, durasi, redup}) => {
  const iso = React.useContext(IsoCtx);
  const namaIso = latar?.startsWith('iso_') ? latar : iso && latar ? PETA_ISO_45[latar] : undefined;
  if (namaIso) {
    const el = latarIso(namaIso, durasi);
    if (el) return <AbsoluteFill>{el}{redup && <AbsoluteFill style={{background: '#1A140F', opacity: 0.35}} />}</AbsoluteFill>;
  }
  switch (latar) {
    case 'pintu':
      return <PemandanganPintu durasi={durasi} redup={redup} />;
    case 'pintu_kiri':
      return <PemandanganPintu durasi={durasi} redup={redup} sorot={0} />;
    case 'pintu_tengah':
      return <PemandanganPintu durasi={durasi} redup={redup} sorot={1} />;
    case 'pintu_kanan':
      return <PemandanganPintu durasi={durasi} redup={redup} sorot={2} />;
    case 'pintu_malam':
      return <PemandanganPintu durasi={durasi} redup={redup} suasana="malam" />;
    case 'ruang_cahaya':
      return <PemandanganRuangCahaya durasi={durasi} redup={redup} />;
    case 'ruang_cahaya_malam':
      return <PemandanganRuangCahaya durasi={durasi} redup={redup} malam />;
    case 'ruang_kosong_malam':
      return <PemandanganRuangCahaya durasi={durasi} redup={redup} malam cahaya={false} />;
    case 'lapangan':
      return <PemandanganLapangan durasi={durasi} redup={redup} />;
    case 'mengadu_cahaya':
      // Yazid & Ma'n membawa perkara kepada Rasulullah ﷺ (beliau hanya cahaya)
      return (
        <PemandanganRuangCahaya durasi={durasi} redup={redup}
          isi={<><Tokoh x={230} {...MAN} menunduk /><Tokoh x={410} {...YAZID} menunduk /></>} />
      );
    case 'bertanya_cahaya':
      // seorang sahabat bertanya kepada Rasulullah ﷺ (beliau hanya cahaya)
      return <PemandanganRuangCahaya durasi={durasi} redup={redup} isi={<Tokoh x={330} {...LELAKI} gerak="angkat" />} />;
    case 'yazid_dinar':
      return <AdeganYazidDinar durasi={durasi} />;
    case 'titip_masjid':
      return <AdeganTitipMasjid durasi={durasi} />;
    case 'man_ambil':
      return <AdeganManAmbil durasi={durasi} />;
    case 'ayah_anak':
      return <AdeganAyahAnak durasi={durasi} />;
    case 'dirham':
      return <PemandanganDirham durasi={durasi} redup={redup} />;
    case 'ruang_pakaian':
      return <PemandanganRuang durasi={durasi} redup={redup} isi="pakaian" />;
    case 'tempat_wudhu':
      return <PemandanganTempatWudhu durasi={durasi} redup={redup} />;
    case 'mina':
      return <PemandanganMina durasi={durasi} redup={redup} />;
    case 'hidangan':
      return <PemandanganHidangan durasi={durasi} redup={redup} />;
    case 'hidangan_malam':
      return <PemandanganHidangan durasi={durasi} redup={redup} malam />;
    case 'lembah':
      return <PemandanganLembah durasi={durasi} redup={redup} />;
    case 'lembah_senja':
      return <PemandanganLembah durasi={durasi} redup={redup} suasana="senja" />;
    case 'ruang_sisir':
      return <PemandanganRuang durasi={durasi} redup={redup} isi="sisir" />;
    case 'ruang_wudhu':
      return <PemandanganRuang durasi={durasi} redup={redup} isi="wudhu" />;
    case 'ruang_kain':
      return <PemandanganRuang durasi={durasi} redup={redup} isi="kain" />;
    case 'teras_masjid':
      return <PemandanganTerasMasjid durasi={durasi} redup={redup} />;
    case 'teras_masjid_lepas':
      return <PemandanganTerasMasjid durasi={durasi} redup={redup} lepas />;
    case 'kebun_bunga':
      return <PemandanganKebunBunga durasi={durasi} redup={redup} />;
    case 'tamu':
      return <PemandanganTamu durasi={durasi} redup={redup} />;
    case 'tamu_kosong':
      return <PemandanganTamu durasi={durasi} redup={redup} tokoh={false} />;
    case 'mutiara':
      return <PemandanganMutiara durasi={durasi} redup={redup} />;
    case 'kafilah':
      return <PemandanganKafilah durasi={durasi} redup={redup} />;
    case 'kafilah_kosong':
      return <PemandanganKafilah durasi={durasi} redup={redup} tokoh={false} />;
    case 'ied':
      return <PemandanganIed durasi={durasi} redup={redup} />;
    case 'majelis':
      return <PemandanganMajelis durasi={durasi} redup={redup} />;
    case 'majelis_fajar':
      return <PemandanganMajelis durasi={durasi} redup={redup} suasana="pagi" menunduk />;
    case 'majelis_sore':
      return <PemandanganMajelis durasi={durasi} redup={redup} suasana="senja" cahaya={false} />;
    case 'masjid':
      return <PemandanganMasjid durasi={durasi} redup={redup} />;
    case 'masjid_suara':
      return <PemandanganMasjid durasi={durasi} redup={redup} suara />;
    case 'masjid_kosong':
      return <PemandanganMasjid durasi={durasi} redup={redup} kosong />;
    case 'masjid_shaf':
      return <PemandanganMasjid durasi={durasi} redup={redup} shaf />;
    case 'arafah':
      return <PemandanganArafah durasi={durasi} redup={redup} />;
    case 'pasar':
      return <PemandanganPasar durasi={durasi} redup={redup} />;
    case 'pasar_kosong':
      return <PemandanganPasar durasi={durasi} redup={redup} tokoh={false} suasana="magrib" />;
    case 'kamar':
      return <PemandanganKamar durasi={durasi} redup={redup} />;
    case 'kamar_padam':
      return <PemandanganKamar durasi={durasi} redup={redup} padamMulai={Math.round(durasi * 0.35)} />;
    case 'kebun_kurma':
      return <PemandanganKebunKurma durasi={durasi} redup={redup} />;
    case 'kebun_kurma_kosong':
      return <PemandanganKebunKurma durasi={durasi} redup={redup} tokoh={false} />;
    case 'sapa':
      return <PemandanganSapa durasi={durasi} redup={redup} />;
    case 'fajar':
      return <PemandanganFajar durasi={durasi} redup={redup} />;
    case 'fajar_kosong':
      return <PemandanganFajar durasi={durasi} redup={redup} tokoh={false} />;
    case 'oasis':
      return <PemandanganOasis durasi={durasi} redup={redup} />;
    case 'oasis_kosong':
      return <PemandanganOasis durasi={durasi} redup={redup} tokoh={false} />;
    case 'pohon':
      return <PemandanganPohon durasi={durasi} redup={redup} />;
    case 'perkemahan':
      return <PemandanganPerkemahan durasi={durasi} redup={redup} />;
    case 'malam':
      return <PemandanganMalam durasi={durasi} />;
    case 'senja':
      return <PemandanganPembuka durasi={durasi} />;
    case 'kemah':
      return <PemandanganKemah durasi={durasi} redup={redup} />;
    case 'rumah':
      return <PemandanganRumahMalam durasi={durasi} redup={redup} />;
    case 'jalan_kosong':
      return <PemandanganJalan durasi={durasi} tokoh="tidak" redup={redup} jalanMasuk={false} />;
    default: {
      const baru = latarNiat(latar, durasi) ?? latarTaubat(latar, durasi);
      if (baru) return <>{baru}{redup && <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} style={{position: 'absolute'}}><rect x={0} y={0} width={W} height={H} fill="#0E0B14" opacity={0.3} /></svg>}</>;
      return <PemandanganJalan durasi={durasi} cahayaMulai={-60} redup={redup} jalanMasuk={false} />;
    }
  }
};

const PemandanganMalam: React.FC<{durasi: number}> = ({durasi}) => (
  <Kamera durasi={durasi} ke={1.04}>
    <Langit suasana="malam" />
    <Tanah suasana="malam" />
    <Rumah x={60} w={220} h={300} warna="#4A3F55" />
    <Rumah x={800} w={220} h={340} warna="#463B52" />
    <PohonKurma x={620} tinggi={420} />
    <Partikel suasana="malam" />
    <AlasGelap />
  </Kamera>
);

/* ---------- Kartu ---------- */

// Teks Arab sabda: tiap kata menyala saat dibacakan
const TeksArabBerbunyi: React.FC<{teks: string; arab?: {mulai: number; selesai: number; kata: number[]}; mulaiAdegan: number}> = ({
  teks, arab, mulaiAdegan,
}) => {
  const f = useCurrentFrame();
  const kata = teks.split(/\s+/).filter(Boolean);
  if (!arab || arab.kata.length !== kata.length) return <>{teks}</>;
  const t = mulaiAdegan + f / FPS;
  return (
    <>
      {kata.map((k, i) => {
        const mulai = arab.kata[i];
        const akhir = i + 1 < kata.length ? arab.kata[i + 1] : arab.selesai;
        const sudah = t >= mulai;
        const sedang = sudah && t < akhir;
        const sebelumBaca = t < arab.mulai;
        return (
          <span
            key={i}
            style={{
              color: sedang ? '#B5791C' : alfa(HIJAU, sebelumBaca || sudah ? 1 : 0.32),
            }}
          >
            {k}
            {i < kata.length - 1 ? ' ' : ''}
          </span>
        );
      })}
    </>
  );
};

// Teks Arab panjang diperkecil supaya kartu tetap muat
const ukuranArab = (panjang: number) => (panjang <= 45 ? 92 : panjang <= 90 ? 74 : panjang <= 140 ? 60 : 52);

const munculKartu = (f: number, fps: number) => spring({frame: f - 4, fps, config: {damping: 16}});

const Kartu: React.FC<{label: string; children: React.ReactNode; top?: number}> = ({label, children, top = 200}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const m = munculKartu(f, fps);
  return (
    <div
      style={{
        position: 'absolute',
        top: top + 100,
        left: 80,
        right: 80,
        background: KARTU,
        borderRadius: 28,
        padding: '34px 44px 44px',
        boxShadow: '0 24px 60px #00000055',
        opacity: m,
        transform: `translateY(${(1 - m) * 60}px)`,
        textAlign: 'center',
      }}
    >
      <div style={{fontFamily: SERIF_FONT, fontWeight: 700, fontSize: 28, letterSpacing: 3, color: COKLAT, marginBottom: 18}}>
        {label}
      </div>
      {children}
    </div>
  );
};

const Ceklis: React.FC<{isi: string; muncul: number}> = ({isi, muncul}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const m = spring({frame: f - muncul, fps, config: {damping: 14}});
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 22,
        background: '#F6E3B8',
        borderRadius: 16,
        padding: '18px 24px',
        marginTop: 16,
        opacity: m,
        transform: `translateX(${(1 - m) * -40}px)`,
        textAlign: 'left',
      }}
    >
      <div
        style={{
          width: 48, height: 48, borderRadius: 24, background: '#D9A63E', color: 'white', fontSize: 30,
          display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, fontFamily: 'sans-serif',
        }}
      >
        ✓
      </div>
      <div style={{fontFamily: SERIF_FONT, fontWeight: 700, fontSize: 40, color: '#4A3420'}}>{isi}</div>
    </div>
  );
};

/* ---------- Logo santri_langit: langit malam, bulan sabit & bintang ---------- */

export const LogoLangit: React.FC<{ukuran?: number}> = ({ukuran = 200}) => {
  const f = useCurrentFrame();
  const kerlip = (i: number) => 0.55 + 0.45 * Math.abs(Math.sin(f / 9 + i * 1.7));
  const bintang = (x: number, y: number, r: number, i: number) => (
    <path
      key={i}
      d={`M ${x} ${y - r} L ${x + r * 0.28} ${y - r * 0.28} L ${x + r} ${y} L ${x + r * 0.28} ${y + r * 0.28} L ${x} ${y + r} L ${x - r * 0.28} ${y + r * 0.28} L ${x - r} ${y} L ${x - r * 0.28} ${y - r * 0.28} Z`}
      fill="#F6D98B"
      opacity={kerlip(i)}
    />
  );
  return (
    <svg width={ukuran} height={ukuran} viewBox="0 0 200 200" style={{display: 'block', margin: '0 auto'}}>
      <defs>
        <linearGradient id="langitLogo" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0F1638" />
          <stop offset="1" stopColor="#2B3A7A" />
        </linearGradient>
      </defs>
      <circle cx={100} cy={100} r={96} fill="#E4E8F4" />
      <circle cx={100} cy={100} r={86} fill="url(#langitLogo)" />
      {/* bulan sabit */}
      <circle cx={92} cy={92} r={44} fill="#F6D98B" />
      <circle cx={112} cy={78} r={40} fill="#16204A" />
      {bintang(146, 62, 11, 0)}
      {bintang(134, 120, 7, 1)}
      {bintang(60, 140, 6, 2)}
      {bintang(150, 148, 5, 3)}
      {/* kubah kecil di bawah */}
      <path d="M 52 172 Q 100 150 148 172 Z" fill="#0B1029" opacity={0.85} />
      <path d="M 84 162 Q 100 136 116 162 Z" fill="#0B1029" />
      <path d="M 100 136 V 128" stroke="#F6D98B" strokeWidth={2.5} />
    </svg>
  );
};

/* ---------- Hiasan atas: badge & merek ---------- */

export const Badge: React.FC<{isi: string}> = ({isi}) => {
  const f = useCurrentFrame();
  const o = interpolate(f, [0, 10], [0, 1], {extrapolateRight: 'clamp'});
  return (
    <div
      style={{
        position: 'absolute', top: 170, left: 60, opacity: o,
        background: isi === isi.toUpperCase() ? '#5B2C3E' : '#1C1A22', color: KRIM,
        borderRadius: 999, padding: '10px 26px', fontFamily: SERIF_FONT, fontWeight: 700, fontSize: 28,
        letterSpacing: isi === isi.toUpperCase() ? 2 : 0.5,
      }}
    >
      {isi}
    </div>
  );
};

export const Merek: React.FC = () => (
  <div
    style={{
      position: 'absolute', top: 152, right: 56, display: 'flex', alignItems: 'center', gap: 14,
      fontFamily: SERIF_FONT, fontStyle: 'italic', fontSize: 38, color: '#FFFFFF', textShadow: '0 2px 6px #000000AA, 0 0 18px #00000066',
    }}
  >
    <Img src={staticFile(data.brand.logo)} style={{width: 64, height: 64, borderRadius: 32, objectFit: 'cover', border: '3px solid #FFFFFFAA'}} />
    {data.brand.nama}
  </div>
);

const Masuk: React.FC<{children: React.ReactNode}> = ({children}) => {
  const f = useCurrentFrame();
  const o = interpolate(f, [0, 10], [0, 1], {extrapolateRight: 'clamp'});
  return <AbsoluteFill style={{opacity: o}}>{children}</AbsoluteFill>;
};

/* ---------- Isi tiap adegan ---------- */

// Latar berganti tiap kalimat (pola animasi baru); suasana, teks, dan kartu tetap gaya lama
const LatarAdegan: React.FC<{a: Adegan; h: Hadist; redup?: boolean; cadangan?: React.ReactNode}> = ({a, h, redup, cadangan}) => {
  const durasi = s(a.selesai - a.mulai);
  const daftar = a.latar_per_kalimat;
  if (!daftar?.length) return a.latar ? <Latar latar={a.latar} durasi={durasi} redup={redup} /> : <>{cadangan}</>;
  const kal = (h.video.teks as Teks[]).filter((t) => t.mulai >= a.mulai - 0.15 && t.mulai < a.selesai - 0.01 && t.isi !== '');
  const batas = [a.mulai, ...kal.slice(1, daftar.length).map((t) => t.mulai), a.selesai];
  return (
    <>
      {daftar.map((lt, i) => {
        const dari = s(batas[i] - a.mulai);
        const lama = s((batas[i + 1] ?? a.selesai) - batas[i]);
        if (lama <= 0) return null;
        return (
          // tumpang 10 frame dengan latar berikutnya supaya pergantiannya melebur, bukan gelap
          <Sequence key={i} from={dari} durationInFrames={lama + (i < daftar.length - 1 ? 10 : 0)} layout="none">
            {i === 0 ? <Latar latar={lt} durasi={lama} redup={redup} /> : (
              <Masuk>
                <Latar latar={lt} durasi={lama} redup={redup} />
              </Masuk>
            )}
          </Sequence>
        );
      })}
    </>
  );
};

const IsiAdegan: React.FC<{a: Adegan; h: Hadist}> = ({a, h}) => {
  const durasi = s(a.selesai - a.mulai);
  const rel = (detik: number) => s(detik - a.mulai);
  const {fps} = useVideoConfig();
  const f = useCurrentFrame();

  switch (a.jenis) {
    case 'pembuka':
      return <LatarAdegan a={a} h={h} cadangan={<PemandanganPembuka durasi={durasi} />} />;

    case 'ilustrasi':
      return <LatarAdegan a={a} h={h} />;

    case 'renung':
      return <PemandanganJalan durasi={durasi} tokoh="satu" />;

    case 'batu':
      return <PemandanganJalan durasi={durasi} tokoh="batu" suasana={a.suasana} />;

    case 'jalan':
      return (
        <>
          <PemandanganJalan durasi={durasi} cahayaMulai={a.cahaya_mulai !== undefined ? rel(a.cahaya_mulai) : undefined} />
          {a.gelembung?.map((g, i) => (
            <Sequence key={i} from={rel(g.mulai)} durationInFrames={s(g.selesai - g.mulai)} layout="none">
              <Gelembung
                isi={g.isi}
                durasi={s(g.selesai - g.mulai)}
                x={g.oleh === 'kiri' ? 400 : 800}
                y={g.oleh === 'kiri' ? 900 : 990}
                ekorKe="kiri"
                kecil={g.kecil}
              />
            </Sequence>
          ))}
        </>
      );

    case 'sabda':
      return (
        <>
          <LatarAdegan a={a} h={h} redup />
          <Kartu label={a.label_kartu ?? 'SABDA'} top={190}>
            <div
              style={{
                fontFamily: ARABIC_FONT, fontWeight: 700, color: HIJAU, direction: 'rtl', lineHeight: 1.7,
                fontSize: ukuranArab((h.sabda_arab ?? '').length),
              }}
            >
              <TeksArabBerbunyi teks={h.sabda_arab ?? ''} arab={h.video?.arab} mulaiAdegan={a.mulai} />
            </div>
            <div
              style={{
                fontFamily: SERIF_FONT, fontStyle: 'italic', fontSize: (h.sabda_arti ?? '').length > 110 ? 30 : 34, color: COKLAT, marginTop: 8,
                opacity: (() => {
                  const muncul = h.video?.arab ? rel(h.video.arab.selesai) + 6 : s(3);
                  return interpolate(f, [muncul, muncul + 18], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
                })(),
              }}
            >
              {h.sabda_arti}
            </div>
            <div style={{fontFamily: SERIF_FONT, fontSize: 28, color: '#9C8466', marginTop: 14}}>
              {h.sabda_sumber ?? h.sumber} · {h.sabda_label_perawi ?? `dari ${h.perawi}`}
            </div>
          </Kartu>
        </>
      );

    case 'pelajaran':
      return (
        <>
          <LatarAdegan a={a} h={h} redup cadangan={<PemandanganMalam durasi={durasi} />} />
          <Kartu label={a.label_kartu ?? 'PELAJARAN'} top={230}>
            {(h.pelajaran ?? []).map((p, i) => (
              <Ceklis key={i} isi={p} muncul={Math.round(durasi * (0.08 + i * 0.25))} />
            ))}
          </Kartu>
        </>
      );

    case 'penutup': {
      const followMulai = a.follow_mulai !== undefined ? rel(a.follow_mulai) : durasi;
      const pop = spring({frame: f - followMulai, fps, config: {damping: 13}});
      const redup = interpolate(f, [followMulai, followMulai + 12], [1, 0.25], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
      return (
        <>
          {a.latar ? <Latar latar={a.latar} durasi={durasi} redup /> : <PemandanganMalam durasi={durasi} />}
          <AbsoluteFill style={{opacity: redup}}>
            <Kartu label={`RIYADUS SHALIHIN · ${h.bab_singkat ?? 'BAB ADAB'} · NO. ${h.nomor_kitab ?? h.nomor}`} top={230}>
              <div style={{fontFamily: ARABIC_FONT, fontWeight: 700, fontSize: 80, color: HIJAU, direction: 'rtl'}}>رياض الصالحين</div>
              {h.sabda_penutup && (
                <div style={{fontFamily: ARABIC_FONT, fontSize: 56, color: HIJAU, direction: 'rtl', marginTop: 6}}>{h.sabda_penutup}</div>
              )}
              <div style={{fontFamily: SERIF_FONT, fontSize: 32, color: COKLAT, marginTop: 18}}>Diriwayatkan oleh</div>
              <div style={{fontFamily: SERIF_FONT, fontWeight: 700, fontSize: 40, color: '#3B2A1A', marginTop: 6}}>{h.perawi}</div>
              <div style={{fontFamily: SERIF_FONT, fontStyle: 'italic', fontSize: 30, color: '#9C8466', marginTop: 6}}>{h.sumber}</div>
              <div
                style={{
                  display: 'inline-block', marginTop: 26, background: HIJAU, color: KRIM, borderRadius: 999,
                  padding: '10px 30px', fontFamily: SERIF_FONT, fontWeight: 700, fontSize: 30,
                }}
              >
                ★ Simpan hadist ini
              </div>
            </Kartu>
          </AbsoluteFill>
          {f >= followMulai && (
            <div
              style={{
                position: 'absolute', left: '50%', top: 600, width: 640, background: 'white', borderRadius: 34,
                padding: '50px 40px', textAlign: 'center', boxShadow: '0 30px 80px #00000080',
                transform: `translateX(-50%) scale(${pop})`,
              }}
            >
              <Img
                src={staticFile(data.brand.logo)}
                style={{width: 210, height: 210, borderRadius: 105, objectFit: 'cover', border: '8px solid #E4E8F4', display: 'block', margin: '0 auto'}}
              />
              <div style={{fontFamily: SERIF_FONT, fontWeight: 700, fontSize: 52, color: '#2A2A2A', marginTop: 22}}>{data.brand.akun}</div>
              <div
                style={{
                  display: 'inline-block', marginTop: 16, background: '#1E2A5A', color: 'white', borderRadius: 999,
                  padding: '8px 34px', fontFamily: SERIF_FONT, fontWeight: 700, fontSize: 32,
                }}
              >
                follow
              </div>
              <div style={{fontFamily: SERIF_FONT, fontStyle: 'italic', fontSize: 34, color: '#1E2A5A', marginTop: 18}}>
                {data.brand.ajakan}
              </div>
            </div>
          )}
        </>
      );
    }
    default:
      return null;
  }
};

/* ---------- Komposisi utama ---------- */

export const HadistShorts: React.FC<HadistProps> = ({index, iso, tanpaLatar}) => (
  <IsoCtx.Provider value={!!iso}>
    <TanpaLatarCtx.Provider value={!!tanpaLatar}>
      <HadistShortsIsi index={index} />
    </TanpaLatarCtx.Provider>
  </IsoCtx.Provider>
);

const HadistShortsIsi: React.FC<HadistProps> = ({index}) => {
  const h = ambil(index);
  const v = h.video;
  if (!v) {
    return (
      <AbsoluteFill style={{background: '#1A140F', color: KRIM, justifyContent: 'center', alignItems: 'center', padding: 80, textAlign: 'center'}}>
        <div style={{fontFamily: SERIF_FONT, fontSize: 48}}>
          Hadist no. {h.nomor} belum punya naskah video.
          <br />
          Pakai komposisi "HadistSederhana" untuk hadist ini.
        </div>
      </AbsoluteFill>
    );
  }
  return (
    <AbsoluteFill style={{background: React.useContext(TanpaLatarCtx) ? undefined : '#140F0B'}}>
      {v.adegan.map((a, i) => (
        <Sequence key={`a${i}`} from={s(a.mulai)} durationInFrames={s(a.selesai - a.mulai)}>
          <Masuk>
            <IsiAdegan a={a} h={h} />
            {a.badge && <Badge isi={a.badge} />}
          </Masuk>
        </Sequence>
      ))}
      {v.label.map((l, i) => (
        <Sequence key={`l${i}`} from={s(l.mulai)} durationInFrames={s(l.selesai - l.mulai)}>
          <Pil isi={l.isi} durasi={s(l.selesai - l.mulai)} x={l.x} y={l.y} warna={l.warna} silang={l.silang} />
        </Sequence>
      ))}
      {v.teks.map((t, i) => (
        <Sequence key={`t${i}`} from={s(t.mulai)} durationInFrames={s(t.selesai - t.mulai)}>
          <Kalimat isi={t.isi} durasi={s(t.selesai - t.mulai)} lamaUcap={t.lama_ucap} />
          {v.narasi && <Audio src={staticFile(`${v.narasi}/${i}.wav`)} />}
        </Sequence>
      ))}
      {v.rekaman && <Audio src={staticFile(v.rekaman)} />}
      {v.musik && <Audio src={staticFile(v.musik)} volume={0.12} />}
      <Merek />
    </AbsoluteFill>
  );
};
