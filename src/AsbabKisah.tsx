import React from 'react';
import {AbsoluteFill, Audio, Freeze, Img, CalculateMetadataFunction, staticFile, Easing, interpolate, Sequence, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {KISAH} from './data/kisah';
import brand from './data/brand.json';
import {ARABIC_FONT, loadFonts, SERIF_FONT} from './fonts-kisah';
import {
  AlasGelap, ApiUnggun, CelahBukit, Sandal, Sisir, Kendi, KainPutih, Jubah, Gelas, Pancuran, TiangJamrah, Sufrah, Batu, BukitArafah, JalanBercabang, KupuKupu, MutiaraNaik, Unta, Bunga, GelombangSuara, HatiTerbang, MasjidSederhana, TokohDuduk, Kios, Lilin, PiringKurma, SinarPagi, Cahaya, Jendela, Kolam, Partikel, PohonIman, H, HORIZON, Kambing, Kemah, Lentera, Langit, Matahari, PohonKurma, Rumah, Sumur, Suasana, Tanah, Tokoh, W,
} from './ilustrasi';
import {latarKiblat} from './ilustrasi-kiblat';
import {DidihDef, GayaKonteks, HidupLatar, latarLukis} from './ilustrasi-lukis';
import {kemajuanSapu, ModeHalus, Sapu, SAPU, SAPU_AWAL} from './transisi';
import {jadiPanel, LapisanKomik, TemaKomik} from './KomikBerjalan';
import {adaSinematik, LapisanSinematik, pakaiSentuhan, SentuhanSinematik} from './AsbabSinematik';

// Bila part memakai gambar sinematik, latar adegan diganti lapisan sinematik (teks & kartu tetap)
const ModeSinematik = React.createContext(false);
const ModeSentuhan = React.createContext(false);

loadFonts();

// Video Asbabun Nuzul gaya "kisah" (sama seperti video hadist Riyadus Shalihin):
// ilustrasi + narator + teks muncul kata per kata, dibagi menjadi beberapa part.
// Timeline dibuat oleh scripts/susun_asbab.py -> src/data/kisah/<surah>-<ayat>.json
// ⚠️ Ringkasan, arti ayat, dan pelajaran PERLU DIPERIKSA ustadz/ahli (lihat src/data/naskah/).

const FPS = 30;
const s = (detik: number) => Math.round(detik * FPS);

const EMAS = '#F2C46D';
const KRIM = '#FBF3E2';
const KARTU = '#F7F0E1';
const HIJAU = '#2F5D3A';
const COKLAT = '#7A5A3A';

// Area aman: teks tidak menempel di tepi atas, dan tidak masuk 20% bagian bawah (y > 1536).
const ATAS_BADGE = 150;
const ATAS_KARTU = 280;
const ATAS_KALIMAT = 1250;

type Adegan = {
  jenis: string;
  mulai: number;
  selesai: number;
  badge?: string;
  latar?: string;
  label_kartu?: string;
  judul?: string;
  isi?: string;
  follow_mulai?: number;
  ceklis_mulai?: number[];
  tombol?: string;
};
type Teks = {mulai: number; selesai: number; isi: string; lama_ucap?: number; kata?: number[]};
type Bacaan = {mulai: number; selesai: number; kata: number[]; dari_kata: number; sampai_kata: number; adegan_mulai: number; terjemah?: number[][]};
type Part = {nomor: number; durasi: number; rekaman: string; bacaan: Bacaan | null; adegan: Adegan[]; teks: Teks[]};

type Kisah = {
  surah: number;
  ayat: number;
  nama_surah: string;
  sumber_kisah: string;
  qari: string;
  mode_bacaan?: string;
  keterangan_bacaan?: string;
  arab: string;
  pelajaran: string[];
  arab_penutup: string;
  part: Part[];
  // sampul 0,5 detik di depan video (juga dipakai sebagai thumbnail)
  sampul?: {judul: string; latar: string; frame?: number; sub?: string[]};
};

// kisah = "<surah>-<ayat>", misalnya "2-144"; part = 1, 2, 3
export type AsbabKisahProps = {kisah: string; part: number; gaya?: string; halus?: boolean; komik?: TemaKomik; subjudul?: string};
export const asbabKisahDefaults: AsbabKisahProps = {kisah: '2-144', part: 1};

const ambilKisah = (kisah: string): Kisah => ((KISAH as Record<string, unknown>)[kisah] ?? KISAH['2-144']) as Kisah;
const ambil = (kisah: string, nomor: number): Part => {
  const k = ambilKisah(kisah);
  return k.part.find((p) => p.nomor === nomor) ?? k.part[0];
};

export const SAMPUL = 15; // 0,5 detik
export const hitungDurasiAsbab: CalculateMetadataFunction<AsbabKisahProps> = ({props}) => ({
  durationInFrames: s(ambil(props.kisah, props.part).durasi) + (ambilKisah(props.kisah).sampul ? SAMPUL : 0),
});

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

const Kalimat: React.FC<{isi: string; durasi: number; lamaUcap?: number; waktuKata?: number[]}> = ({isi, durasi, lamaUcap, waktuKata}) => {
  const f = useCurrentFrame();
  const kata = pecah(isi);
  // Ikuti kecepatan ucapan narator bila diketahui
  const lamaMuncul = lamaUcap !== undefined ? s(lamaUcap) * 0.9 : Math.min(durasi * 0.65, kata.length * 7);
  const keluar = interpolate(f, [durasi - 8, durasi], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (
    <div
      style={{
        position: 'absolute',
        top: ATAS_KALIMAT,
        left: 110,
        right: 110,
        textAlign: 'center',
        fontFamily: SERIF_FONT,
        fontWeight: 700,
        fontSize: 58,
        lineHeight: 1.35,
        opacity: keluar,
      }}
    >
      {kata.map((k, i) => {
        // waktu ucapan asli tiap kata (scripts/waktu_kata.py) bila ada: nyala mengikuti suara, termasuk jeda di tengah kalimat
        const t = waktuKata && waktuKata.length === kata.length ? s(waktuKata[i]) - 2 : (i / Math.max(1, kata.length)) * lamaMuncul;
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
  const z = interpolate(f, [0, durasi], [dari, ke], {easing: Easing.inOut(Easing.quad)});
  const geser = interpolate(f, [0, durasi], [-18, 18]);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} style={{position: 'absolute'}}>
      <g transform={`translate(${540 + geser} 1050) scale(${z}) translate(-540 -1050)`}>{children}</g>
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
const PemandanganMasjid: React.FC<{durasi: number; redup?: boolean; shaf?: boolean; suara?: boolean}> = ({durasi, redup, shaf, suara}) => (
  <Kamera durasi={durasi} dari={1.06} ke={1}>
    <Langit suasana="siang" />
    <Tanah suasana="siang" />
    <MasjidSederhana />
    <Cahaya mulai={-60} />
    {suara && <GelombangSuara x={60} y={HORIZON - 160} />}
    {shaf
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
const PemandanganKafilah: React.FC<{durasi: number; redup?: boolean}> = ({durasi, redup}) => (
  <Kamera durasi={durasi} dari={1} ke={1.06}>
    <Langit suasana="pagi" />
    <SinarPagi cx={820} cy={HORIZON - 20} />
    <Tanah suasana="pagi" />
    <Rumah x={20} w={180} h={260} warna="#C9A271" />
    <PohonKurma x={230} tinggi={420} />
    <Unta x={300} y={HORIZON + 40} skala={0.8} muatan="#A8483A" jalan={1.2} />
    <Unta x={560} y={HORIZON + 60} skala={0.9} muatan="#3F6A6A" jalan={1.2} />
    <Tokoh x={160} warna="#5C4434" kainKepala="#EDE3D0" gerak="angkat" tinggi={360} />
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

const Latar: React.FC<{latar?: string; durasi: number; redup?: boolean}> = ({latar, durasi, redup}) => {
  const sentuhan = React.useContext(ModeSentuhan);
  const halus = React.useContext(ModeHalus);
  if (React.useContext(ModeSinematik)) {
    return (
      <AbsoluteFill>
        <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(14,10,6,0) 58%, rgba(14,10,6,0.58) 70%, rgba(14,10,6,0.78) 100%)'}} />
        {redup ? <AbsoluteFill style={{backgroundColor: '#1A140F', opacity: 0.4}} /> : null}
      </AbsoluteFill>
    );
  }
  // Ilustrasi khusus kisah kiblat (Ka'bah, Madinah, Baitul Maqdis, wahyu, kompas)
  // Ilustrasi lukisan AI (latar diawali 'lukis_')
  const lukisDasar = latarLukis(latar, durasi, redup);
  // mode halus: dunia ikut hidup (burung, debu cahaya) di atas lukisan, ikut gerak kamera
  const lukis = lukisDasar && halus ? <>{lukisDasar}<HidupLatar latar={latar} redup={redup} /></> : lukisDasar;
  if (lukis) return sentuhan ? <SentuhanSinematik latar={latar} durasi={durasi} halus={halus}>{lukis}</SentuhanSinematik> : <>{lukis}</>;
  const kiblat = latarKiblat(latar, durasi, redup);
  if (kiblat) return <>{kiblat}</>;
  switch (latar) {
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
    default:
      return <PemandanganJalan durasi={durasi} cahayaMulai={-60} redup={redup} jalanMasuk={false} />;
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

// Pecah ayat menjadi kata; tanda waqaf (ۖ ۚ ۗ) ditempel ke kata sebelumnya.
const kataAyat = (teks: string) => {
  const hasil: string[] = [];
  for (const t of teks.split(/\s+/).filter(Boolean)) {
    if (/^[ۖ-ۭ]+$/.test(t) && hasil.length) hasil[hasil.length - 1] += ` ${t}`;
    else hasil.push(t);
  }
  return hasil;
};

// Teks Arab ayat: tiap kata menyala saat dibaca qari
const AyatBerbunyi: React.FC<{kata: string[]; bacaan: Bacaan | null; mulaiAdegan: number}> = ({kata, bacaan, mulaiAdegan}) => {
  const f = useCurrentFrame();
  if (!bacaan || bacaan.kata.length !== kata.length) return <>{kata.join(' ')}</>;
  const t = mulaiAdegan + f / FPS;
  return (
    <>
      {kata.map((k, i) => {
        const mulai = bacaan.kata[i];
        const akhir = i + 1 < kata.length ? bacaan.kata[i + 1] : bacaan.selesai;
        const sudah = t >= mulai;
        const sedang = sudah && t < akhir;
        const sebelumBaca = t < bacaan.mulai;
        return (
          <span key={i} style={{color: sedang ? '#B5791C' : alfa(HIJAU, sebelumBaca || sudah ? 1 : 0.32)}}>
            {k}
            {i < kata.length - 1 ? ' ' : ''}
          </span>
        );
      })}
    </>
  );
};

const ukuranArab = (panjang: number) => (panjang <= 45 ? 92 : panjang <= 90 ? 74 : panjang <= 140 ? 60 : panjang <= 260 ? 54 : 50);

const munculKartu = (f: number, fps: number) => spring({frame: f - 4, fps, config: {damping: 16}});

const Kartu: React.FC<{label: string; children: React.ReactNode; top?: number}> = ({label, children, top = ATAS_KARTU}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const m = munculKartu(f, fps);
  return (
    <div
      style={{
        position: 'absolute', top, left: 80, right: 80, background: KARTU, borderRadius: 28,
        padding: '34px 44px 44px', boxShadow: '0 24px 60px #00000055', opacity: m,
        transform: `translateY(${(1 - m) * 60}px)`, textAlign: 'center',
      }}
    >
      <div style={{fontFamily: SERIF_FONT, fontWeight: 700, fontSize: 28, letterSpacing: 3, color: COKLAT, marginBottom: 18}}>{label}</div>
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
        display: 'flex', alignItems: 'center', gap: 22, background: '#F6E3B8', borderRadius: 16, padding: '18px 24px',
        marginTop: 16, opacity: m, transform: `translateX(${(1 - m) * -40}px)`, textAlign: 'left',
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

/* ---------- Hiasan atas: badge & merek ---------- */

const Badge: React.FC<{isi: string}> = ({isi}) => {
  const f = useCurrentFrame();
  const o = interpolate(f, [0, 10], [0, 1], {extrapolateRight: 'clamp'});
  const besar = isi === isi.toUpperCase();
  return (
    <div
      style={{
        position: 'absolute', top: ATAS_BADGE + 14, left: 60, opacity: o,
        background: besar ? '#1F4D3A' : '#1C1A22', color: KRIM,
        borderRadius: 999, padding: '10px 26px', fontFamily: SERIF_FONT, fontWeight: 700, fontSize: 26,
        letterSpacing: besar ? 2 : 0.5,
      }}
    >
      {isi}
    </div>
  );
};

const BadgeGanti: React.FC<{isi: string; masuk: boolean; keluar: boolean; lama: number}> = ({isi, masuk, keluar, lama}) => {
  const f = useCurrentFrame();
  const o = Math.min(masuk ? interpolate(f, [2, 10], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}) : 1,
    keluar ? interpolate(f, [lama - 6, lama - 1], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}) : 1);
  return <div style={{position: 'absolute', inset: 0, opacity: o}}><BadgeDiam isi={isi} /></div>;
};

const BadgeDiam: React.FC<{isi: string}> = ({isi}) => {
  const besar = isi === isi.toUpperCase();
  return (
    <div
      style={{
        position: 'absolute', top: ATAS_BADGE + 14, left: 60,
        background: besar ? '#1F4D3A' : '#1C1A22', color: KRIM,
        borderRadius: 999, padding: '10px 26px', fontFamily: SERIF_FONT, fontWeight: 700, fontSize: 26,
        letterSpacing: besar ? 2 : 0.5,
      }}
    >
      {isi}
    </div>
  );
};

const Merek: React.FC = () => (
  <div
    style={{
      position: 'absolute', top: ATAS_BADGE, right: 56, display: 'flex', alignItems: 'center', gap: 14,
      fontFamily: SERIF_FONT, fontStyle: 'italic', fontSize: 34, color: '#FFFFFF', textShadow: '0 2px 6px #000000AA, 0 0 18px #00000066',
    }}
  >
    <Img src={staticFile(brand.logo)} style={{width: 60, height: 60, borderRadius: 30, objectFit: 'cover', border: '3px solid #FFFFFFAA'}} />
    {brand.nama}
  </div>
);

const Masuk: React.FC<{children: React.ReactNode}> = ({children}) => {
  const f = useCurrentFrame();
  const o = interpolate(f, [0, 10], [0, 1], {extrapolateRight: 'clamp'});
  return <AbsoluteFill style={{opacity: o}}>{children}</AbsoluteFill>;
};

/* ---------- Isi tiap adegan ---------- */

const IsiAdegan: React.FC<{a: Adegan; p: Part; data: Kisah}> = ({a, p, data}) => {
  const durasi = s(a.selesai - a.mulai);
  const rel = (detik: number) => s(detik - a.mulai);
  const {fps} = useVideoConfig();
  const f = useCurrentFrame();

  switch (a.jenis) {
    case 'pembuka':
    case 'ilustrasi':
      return <Latar latar={a.latar} durasi={durasi} />;

    case 'ayat': {
      // Bila bacaan dibagi ke beberapa part, kartu hanya memuat potongan ayat yang dibaca
      const semua = kataAyat(data.arab);
      const kata = p.bacaan ? semua.slice(p.bacaan.dari_kata, p.bacaan.sampai_kata + 1) : semua;
      return (
        <>
          <Latar latar={a.latar} durasi={durasi} redup />
          <Kartu label={a.label_kartu ?? 'AYAT'}>
            <div
              style={{
                fontFamily: ARABIC_FONT, fontWeight: 700, color: HIJAU, direction: 'rtl', lineHeight: 1.75,
                fontSize: ukuranArab(kata.join(' ').length),
              }}
            >
              <AyatBerbunyi kata={kata} bacaan={p.bacaan} mulaiAdegan={a.mulai} />
            </div>
            <div style={{fontFamily: SERIF_FONT, fontStyle: 'italic', fontSize: 28, color: '#9C8466', marginTop: 14}}>
              {data.mode_bacaan === 'terjemah' ? data.keterangan_bacaan ?? 'Dibacakan terjemah maknanya' : `Murattal: ${data.qari}`}
            </div>
          </Kartu>
        </>
      );
    }

    case 'bersambung': {
      const pop = spring({frame: f - 4, fps, config: {damping: 13}});
      const panah = 10 * Math.sin(f / 6);
      return (
        <>
          <Latar latar={a.latar} durasi={durasi} redup />
          <Kartu label={a.label_kartu ?? 'BERSAMBUNG'}>
            <div style={{fontFamily: SERIF_FONT, fontWeight: 700, fontSize: 120, color: HIJAU, transform: `scale(${0.6 + 0.4 * pop})`}}>
              {a.judul}
            </div>
            <div style={{fontFamily: SERIF_FONT, fontStyle: 'italic', fontSize: 46, color: COKLAT, marginTop: 4}}>{a.isi}</div>
            <div
              style={{
                display: 'inline-block', marginTop: 28, background: HIJAU, color: KRIM, borderRadius: 999,
                padding: '12px 34px', fontFamily: SERIF_FONT, fontWeight: 700, fontSize: 32,
              }}
            >
              {a.tombol ?? 'Tonton berikutnya'} <span style={{display: 'inline-block', transform: `translateX(${panah}px)`}}>➜</span>
            </div>
            <div style={{fontFamily: SERIF_FONT, fontSize: 26, color: '#9C8466', marginTop: 22}}>Sumber: {data.sumber_kisah}</div>
          </Kartu>
        </>
      );
    }

    case 'pelajaran': {
      // Tiap ceklis muncul bersamaan dengan kalimat narator yang membacanya
      const awal = p.teks.findIndex((t) => Math.abs(t.mulai - a.mulai) < 0.01);
      return (
        <>
          <Latar latar={a.latar} durasi={durasi} redup />
          <Kartu label={a.label_kartu ?? 'PELAJARAN'}>
            {data.pelajaran.map((isi, i) => (
              <Ceklis
                key={i}
                isi={isi}
                muncul={
                  a.ceklis_mulai?.[i] !== undefined
                    ? rel(a.ceklis_mulai[i]) + 6
                    : p.teks[awal + i]
                      ? rel(p.teks[awal + i].mulai) + 6
                      : Math.round(durasi * (0.08 + i * 0.25))
                }
              />
            ))}
          </Kartu>
        </>
      );
    }

    case 'penutup': {
      const followMulai = a.follow_mulai !== undefined ? rel(a.follow_mulai) : durasi;
      const pop = spring({frame: f - followMulai, fps, config: {damping: 13}});
      const redup = interpolate(f, [followMulai, followMulai + 12], [1, 0.25], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
      return (
        <>
          <Latar latar={a.latar} durasi={durasi} redup />
          <AbsoluteFill style={{opacity: redup}}>
            <Kartu label={`ASBABUN NUZUL · QS ${data.nama_surah.toUpperCase()} · AYAT ${data.ayat}`}>
              <div style={{fontFamily: ARABIC_FONT, fontWeight: 700, fontSize: 80, color: HIJAU, direction: 'rtl'}}>أسباب النزول</div>
              <div style={{fontFamily: ARABIC_FONT, fontSize: 52, color: HIJAU, direction: 'rtl', marginTop: 6}}>{data.arab_penutup}</div>
              <div style={{fontFamily: SERIF_FONT, fontSize: 32, color: COKLAT, marginTop: 18}}>Sumber:</div>
              <div style={{fontFamily: SERIF_FONT, fontWeight: 700, fontSize: 42, color: '#3B2A1A', marginTop: 6}}>{data.sumber_kisah}</div>
              {data.mode_bacaan === 'terjemah' ? null : (
                <div style={{fontFamily: SERIF_FONT, fontStyle: 'italic', fontSize: 28, color: '#9C8466', marginTop: 6}}>Murattal: {data.qari}</div>
              )}
              <div
                style={{
                  display: 'inline-block', marginTop: 26, background: HIJAU, color: KRIM, borderRadius: 999,
                  padding: '10px 30px', fontFamily: SERIF_FONT, fontWeight: 700, fontSize: 30,
                }}
              >
                ★ Simpan kisah ini
              </div>
            </Kartu>
          </AbsoluteFill>
          {f >= followMulai && (
            <div
              style={{
                position: 'absolute', left: '50%', top: 560, width: 640, background: 'white', borderRadius: 34,
                padding: '50px 40px', textAlign: 'center', boxShadow: '0 30px 80px #00000080',
                transform: `translateX(-50%) scale(${pop})`,
              }}
            >
              <Img
                src={staticFile(brand.logo)}
                style={{width: 210, height: 210, borderRadius: 105, objectFit: 'cover', border: '8px solid #E4E8F4', display: 'block', margin: '0 auto'}}
              />
              <div style={{fontFamily: SERIF_FONT, fontWeight: 700, fontSize: 52, color: '#2A2A2A', marginTop: 22}}>{brand.akun}</div>
              <div
                style={{
                  display: 'inline-block', marginTop: 16, background: '#1E2A5A', color: 'white', borderRadius: 999,
                  padding: '8px 34px', fontFamily: SERIF_FONT, fontWeight: 700, fontSize: 32,
                }}
              >
                follow
              </div>
              <div style={{fontFamily: SERIF_FONT, fontStyle: 'italic', fontSize: 34, color: '#1E2A5A', marginTop: 18}}>{brand.ajakan}</div>
            </div>
          )}
        </>
      );
    }
    default:
      return null;
  }
};

/* ---------- Mode halus (kit-3d): adegan berganti dengan sapuan cahaya emas ---------- */

// adegan berikutnya sudah ada di bawah 8 frame sebelum batas (dibekukan di frame 0 supaya isi tetap sinkron
// dengan narasi), lalu adegan lama disapu garis cahaya mulai 4 frame sebelum batas.
const AWAL = 8;
const AdeganHalus: React.FC<{awal: number; lama: number; akhir: boolean; children: React.ReactNode}> = ({awal, lama, akhir, children}) => {
  const f = useCurrentFrame();
  const isi = awal > 0 ? (
    <Freeze frame={awal} active={f < awal}>
      <Sequence from={awal} layout="none">{children}</Sequence>
    </Freeze>
  ) : <>{children}</>;
  if (akhir) return <AbsoluteFill>{isi}</AbsoluteFill>;
  return <Sapu p={kemajuanSapu(f, awal + lama)}>{isi}</Sapu>;
};

/* ---------- Komposisi utama ---------- */

const SUB_PART = ['Kisahnya', 'Jawaban dari Allah', 'Pelajaran untuk kita'];
const Sampul: React.FC<{data: Kisah; part: number}> = ({data, part}) => {
  const sp = data.sampul!;
  const emas = '#F6C35C';
  const bayang = '0 3px 10px #000000CC, 0 0 30px #00000088';
  return (
    <AbsoluteFill style={{background: '#140F0B'}}>
      <Freeze frame={sp.frame ?? 60}>
        <AbsoluteFill>{latarLukis(sp.latar, 300)}</AbsoluteFill>
      </Freeze>
      <AbsoluteFill style={{background: 'linear-gradient(180deg, #0B0806EE 0%, #0B080699 24%, #0B080600 42%, #0B080600 58%, #0B0806AA 74%, #0B0806F2 100%)'}} />
      <AbsoluteFill style={{alignItems: 'center', fontFamily: SERIF_FONT, color: '#FFFFFF', textAlign: 'center'}}>
        <div style={{position: 'absolute', top: 330, display: 'flex', alignItems: 'center', gap: 22, color: emas, fontSize: 40, fontWeight: 700, letterSpacing: 10, textShadow: bayang}}>
          <div style={{width: 70, height: 3, background: emas}} />ASBABUN NUZUL<div style={{width: 70, height: 3, background: emas}} />
        </div>
        <div style={{position: 'absolute', top: 410, width: 940, fontSize: 104, lineHeight: 1.08, fontWeight: 700, textShadow: bayang}}>{sp.judul}</div>
        <div style={{position: 'absolute', top: 1290, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 22}}>
          <div style={{background: '#1E5B45', border: `3px solid ${emas}`, borderRadius: 60, padding: '14px 44px', fontSize: 44, fontWeight: 700, letterSpacing: 3, boxShadow: '0 6px 24px #00000099'}}>
            QS {data.nama_surah.toUpperCase()} : {data.ayat}
          </div>
          <div style={{fontSize: 130, fontWeight: 700, color: emas, lineHeight: 1, textShadow: bayang}}>PART {part}</div>
          <div style={{fontSize: 46, fontStyle: 'italic', textShadow: bayang}}>{(sp.sub ?? SUB_PART)[part - 1]}</div>
          <div style={{display: 'flex', gap: 18, marginTop: 6}}>
            {[1, 2, 3].map((n) => (
              <div key={n} style={{width: n === part ? 60 : 22, height: 22, borderRadius: 11, background: n === part ? emas : '#FFFFFF88'}} />
            ))}
          </div>
        </div>
      </AbsoluteFill>
      <Merek />
    </AbsoluteFill>
  );
};

export const AsbabKisah: React.FC<AsbabKisahProps> = (props) => {
  const data = ambilKisah(props.kisah);
  if (!data.sampul) return <AsbabKisahIsi {...props} />;
  return (
    <AbsoluteFill style={{background: '#140F0B'}}>
      <Sequence durationInFrames={SAMPUL}>
        <ModeHalus.Provider value={!!props.halus || !!props.komik}><Sampul data={data} part={props.part} /></ModeHalus.Provider>
      </Sequence>
      <Sequence from={SAMPUL}><AsbabKisahIsi {...props} /></Sequence>
    </AbsoluteFill>
  );
};

const AsbabKisahIsi: React.FC<AsbabKisahProps> = ({kisah, part, gaya, halus: halusProp, komik, subjudul}) => {
  const data = ambilKisah(kisah);
  const halus = (halusProp ?? false) || !!komik;
  const p = ambil(kisah, part);
  const sinematik = adaSinematik(kisah, part);
  return (
    <GayaKonteks.Provider value={gaya ?? '3d'}>
    <ModeSinematik.Provider value={sinematik}>
    <ModeSentuhan.Provider value={!sinematik && pakaiSentuhan(kisah)}>
    <ModeHalus.Provider value={halus && !sinematik}>
      {halus && !sinematik ? <DidihDef /> : null}
    <AbsoluteFill style={{background: '#140F0B'}}>
      {sinematik ? <LapisanSinematik kisah={kisah} part={part} durasi={p.durasi} /> : null}
      {halus
        ? p.adegan.map((a, i) => ({a, i})).reverse().map(({a, i}) => {
            const mulai = s(a.mulai);
            const lama = s(a.selesai) - mulai;
            const awal = i > 0 ? Math.min(AWAL, mulai) : 0;
            const akhir = i === p.adegan.length - 1;
            const isi = komik && jadiPanel(a) ? null : (
              <>
                <IsiAdegan a={a} p={p} data={data} />
                {komik && a.badge ? <Badge isi={a.badge} /> : null}
              </>
            );
            return (
              <Sequence key={`a${i}`} from={mulai - awal} durationInFrames={awal + lama + (akhir ? 0 : SAPU - SAPU_AWAL)}>
                <AdeganHalus awal={awal} lama={lama} akhir={akhir}>{i === 0 ? <Masuk>{isi}</Masuk> : isi}</AdeganHalus>
              </Sequence>
            );
          })
        : p.adegan.map((a, i) => (
        <Sequence key={`a${i}`} from={s(a.mulai)} durationInFrames={s(a.selesai - a.mulai)}>
          <Masuk>
            <IsiAdegan a={a} p={p} data={data} />
            {a.badge && <Badge isi={a.badge} />}
          </Masuk>
        </Sequence>
      ))}
      {halus && !komik
        ? p.adegan.map((a, i) => {
            if (!a.badge) return null;
            const sebelum = i > 0 ? p.adegan[i - 1].badge : undefined;
            const sesudah = i < p.adegan.length - 1 ? p.adegan[i + 1].badge : undefined;
            // label lama hilang dulu (6 frame terakhir), label baru muncul sesudahnya: tidak ada dua tulisan bertumpuk
            return (
              <Sequence key={`b${i}`} from={s(a.mulai)} durationInFrames={s(a.selesai - a.mulai)}>
                <BadgeGanti isi={a.badge} masuk={sebelum !== a.badge} keluar={sesudah !== a.badge} lama={s(a.selesai - a.mulai)} />
              </Sequence>
            );
          })
        : null}
      {p.teks.map((t, i) => (
        <Sequence key={`t${i}`} from={s(t.mulai)} durationInFrames={s(t.selesai - t.mulai)}>
          <Kalimat isi={t.isi} durasi={s(t.selesai - t.mulai)} lamaUcap={t.lama_ucap} waktuKata={t.kata} />
        </Sequence>
      ))}
      {komik ? <LapisanKomik adegan={p.adegan} teks={p.teks} tema={komik} subjudul={subjudul} /> : null}
      <Audio src={staticFile(p.rekaman)} />
      <Merek />
    </AbsoluteFill>
    </ModeHalus.Provider>
    </ModeSentuhan.Provider>
    </ModeSinematik.Provider>
    </GayaKonteks.Provider>
  );
};
