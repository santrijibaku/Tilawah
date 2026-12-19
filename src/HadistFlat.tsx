// Percobaan gaya "flat": ikon datar berwarna tebal, adegan berganti tiap kalimat,
// teks besar huruf kapital di atas, kotak nomor hadist ala terminal, angka penghitung.
// Tokoh tetap tanpa wajah; Rasulullah ﷺ dan malaikat tidak digambar.
import React from 'react';
import {AbsoluteFill, Audio, Easing, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig, CalculateMetadataFunction} from 'remotion';
import data from './hadist.json';
import {ARABIC_FONT, MONO_FONT, TEBAL_FONT, loadFonts} from './fonts';

loadFonts();

const W = 1080;
const H = 1920;
const FPS = 30;
const KUNING = '#E9F25B';
const EMAS = '#F2C46D';
const KULIT = '#E8B98C';
const klem = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

type Teks = {mulai: number; selesai: number; isi: string; lama_ucap?: number; bacaan_arab?: boolean};
type HadistData = {
  nomor: number; nomor_kitab: number; sumber: string; perawi: string; bab_singkat?: string;
  sabda_arab: string; sabda_arti: string;
  video: {durasi: number; rekaman?: string; teks: Teks[]; arab?: {mulai: number; selesai: number; kata: number[]}};
};

export type HadistFlatProps = {index: number};
const ambil = (i: number) => (data.hadist[i] ?? data.hadist[0]) as unknown as HadistData;
export const hitungDurasiFlat: CalculateMetadataFunction<HadistFlatProps> = ({props}) => ({
  durationInFrames: Math.ceil(ambil(props.index).video.durasi * FPS) + 15,
});

/* ---------------- latar & unsur datar ---------------- */

type Nada = 'ungu' | 'senja' | 'pagi' | 'emas' | 'merah' | 'hijau' | 'krem';
const LATAR: Record<Nada, [string, string]> = {
  ungu: ['#1B1840', '#3B2E6E'],
  senja: ['#3A2350', '#E9845A'],
  pagi: ['#7EC8F0', '#CDEBFA'],
  emas: ['#2A1A08', '#5A3A10'],
  merah: ['#2A0E0E', '#6A1E1E'],
  hijau: ['#12352E', '#2C6A5A'],
  krem: ['#F4E9D2', '#E9D7B0'],
};

const Latar: React.FC<{nada: Nada; bintang?: boolean}> = ({nada, bintang}) => {
  const f = useCurrentFrame();
  const [a, b] = LATAR[nada];
  return (
    <g>
      <defs>
        <linearGradient id={`lt-${nada}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={a} />
          <stop offset="1" stopColor={b} />
        </linearGradient>
      </defs>
      <rect x={0} y={0} width={W} height={H} fill={`url(#lt-${nada})`} />
      {bintang &&
        Array.from({length: 40}).map((_, i) => (
          <circle key={i} cx={(i * 263) % W} cy={(i * 151) % 1300} r={2 + (i % 3)} fill="#fff" opacity={0.3 + 0.4 * Math.abs(Math.sin(f / 20 + i))} />
        ))}
    </g>
  );
};

const MasjidSiluet: React.FC<{y?: number; warna?: string}> = ({y = 1500, warna = '#14112E'}) => (
  <g fill={warna}>
    <rect x={0} y={y} width={W} height={H - y} />
    <path d={`M 330 ${y} V ${y - 140} Q 540 ${y - 380} 750 ${y - 140} V ${y} Z`} />
    <rect x={530} y={y - 420} width={20} height={70} />
    <rect x={180} y={y - 380} width={50} height={380} />
    <path d={`M 170 ${y - 380} L 205 ${y - 460} L 240 ${y - 380} Z`} />
    <rect x={850} y={y - 380} width={50} height={380} />
    <path d={`M 840 ${y - 380} L 875 ${y - 460} L 910 ${y - 380} Z`} />
    <path d={`M 60 ${y} V ${y - 90} Q 140 ${y - 190} 220 ${y - 90} V ${y} Z`} />
    <path d={`M 860 ${y} V ${y - 90} Q 940 ${y - 190} 1020 ${y - 90} V ${y} Z`} />
  </g>
);

const Bulan: React.FC<{x: number; y: number}> = ({x, y}) => (
  <g>
    <circle cx={x} cy={y} r={60} fill="#F4E3A8" />
    <circle cx={x + 26} cy={y - 16} r={54} fill="#1F1A48" />
  </g>
);

// Tokoh datar tanpa wajah: kepala polos + peci, badan membulat
const Orang: React.FC<{x: number; y: number; s?: number; baju: string; peci?: string; pose?: 'duduk' | 'berdiri' | 'jalan'; balik?: boolean}> = ({
  x, y, s = 1, baju, peci = '#1E1E2A', pose = 'duduk', balik,
}) => {
  const f = useCurrentFrame();
  const ayun = pose === 'jalan' ? Math.sin(f / 4) * 14 : 0;
  return (
    <g transform={`translate(${x} ${y}) scale(${s * (balik ? -1 : 1)} ${s})`}>
      <ellipse cx={0} cy={6} rx={70} ry={12} fill="#000" opacity={0.18} />
      {pose === 'duduk' ? (
        <>
          <path d="M -70 0 Q -70 -40 -30 -44 L 60 -44 Q 80 -40 80 0 Z" fill="#2B2B3A" />
          <rect x={-46} y={-150} width={92} height={120} rx={40} fill={baju} />
          <rect x={20} y={-120} width={26} height={70} rx={13} fill={baju} style={{filter: 'brightness(0.85)'}} />
        </>
      ) : (
        <>
          <rect x={-22 + ayun / 3} y={-90} width={20} height={90} rx={10} fill="#2B2B3A" transform={`rotate(${ayun} -12 -90)`} />
          <rect x={2 - ayun / 3} y={-90} width={20} height={90} rx={10} fill="#2B2B3A" transform={`rotate(${-ayun} 12 -90)`} />
          <rect x={-42} y={-210} width={84} height={130} rx={36} fill={baju} />
          <rect x={-12} y={-190} width={22} height={80} rx={11} fill={baju} style={{filter: 'brightness(0.85)'}} transform={`rotate(${-ayun} 0 -190)`} />
        </>
      )}
      <circle cx={0} cy={pose === 'duduk' ? -186 : -246} r={38} fill={KULIT} />
      <path d={pose === 'duduk' ? 'M -38 -196 A 38 30 0 0 1 38 -196 Z' : 'M -38 -256 A 38 30 0 0 1 38 -256 Z'} fill={peci} />
    </g>
  );
};

const BAJU = ['#3FA796', '#E07A3F', '#4A7BD8', '#C2457A', '#E8C547', '#7A5BD8'];
const PECI = ['#1E1E2A', '#F2F2F2', '#1E1E2A', '#F2F2F2', '#1E1E2A', '#F2F2F2'];

const Kotak: React.FC<{x: number; y: number; label: string; angka: string; mulai?: number}> = ({x, y, label, angka, mulai = 4}) => {
  const f = useCurrentFrame();
  const p = spring({frame: f - mulai, fps: FPS, config: {damping: 12}});
  return (
    <g transform={`translate(${x} ${y}) scale(${p})`}>
      <rect x={-150} y={-90} width={300} height={180} rx={22} fill="#15132A" stroke={KUNING} strokeWidth={6} />
      <text x={0} y={-48} textAnchor="middle" fontFamily={MONO_FONT} fontWeight={700} fontSize={22} fill="#fff" opacity={0.8}>{label}</text>
      <text x={0} y={60} textAnchor="middle" fontFamily={TEBAL_FONT} fontSize={110} fill="#fff">{angka}</text>
    </g>
  );
};

const Hati: React.FC<{x: number; y: number; s?: number; warna?: string}> = ({x, y, s = 1, warna = '#F25C7A'}) => {
  const f = useCurrentFrame();
  const d = 1 + Math.sin(f / 7) * 0.06;
  return (
    <g transform={`translate(${x} ${y}) scale(${s * d})`}>
      <circle r={210} fill={warna} opacity={0.12} />
      <circle r={150} fill={warna} opacity={0.15} />
      <path d="M 0 90 C -170 -20 -120 -170 0 -80 C 120 -170 170 -20 0 90 Z" fill={warna} />
      <path d="M -70 -70 C -100 -60 -110 -30 -100 -10" stroke="#fff" strokeWidth={14} strokeLinecap="round" fill="none" opacity={0.6} />
    </g>
  );
};

const Lentera: React.FC<{x: number; y: number; s?: number}> = ({x, y, s = 1}) => {
  const f = useCurrentFrame();
  const n = 0.85 + Math.sin(f / 5) * 0.1;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M 0 -520 V -230" stroke="#C9A15A" strokeWidth={4} />
      <circle r={260 * n} fill="#FFD27A" opacity={0.18} />
      <circle r={160 * n} fill="#FFD27A" opacity={0.22} />
      <path d="M -40 -230 H 40 L 60 -180 H -60 Z" fill="#D9A441" />
      <path d="M -70 -180 H 70 L 90 120 Q 0 170 -90 120 Z" fill="#E8B54A" />
      <path d="M -50 -150 H 50 L 64 100 Q 0 135 -64 100 Z" fill="#FFF0B8" opacity={n} />
      <path d="M -70 -180 V 120 M 70 -180 V 120 M 0 -180 V 140" stroke="#B88A2E" strokeWidth={8} />
      <path d="M -30 140 H 30 L 0 210 Z" fill="#D9A441" />
    </g>
  );
};

const PintuEmas: React.FC<{x: number; y: number; buka?: number}> = ({x, y, buka = 0}) => (
  <g transform={`translate(${x} ${y})`}>
    <circle cx={0} cy={-260} r={320} fill="#FFE7A3" opacity={0.12 * buka} />
    <path d="M -230 0 V -360 A 230 230 0 0 1 230 -360 V 0 Z" fill="#FFF3CF" opacity={buka} />
    <path d="M -230 0 V -360 A 230 230 0 0 1 0 -590 V 0 Z" fill="#E0B048" transform={`translate(-230 0) scale(${1 - buka * 0.75} 1) translate(230 0)`} />
    <path d="M 0 0 V -590 A 230 230 0 0 1 230 -360 V 0 Z" fill="#E8BD58" transform={`translate(230 0) scale(${1 - buka * 0.75} 1) translate(-230 0)`} />
    <path d="M -250 0 V -360 A 250 250 0 0 1 250 -360 V 0" fill="none" stroke="#B88A2E" strokeWidth={22} />
    <rect x={-290} y={0} width={580} height={30} rx={8} fill="#B88A2E" />
  </g>
);

const Timbangan: React.FC<{x: number; y: number; miring?: number}> = ({x, y, miring = 0}) => (
  <g transform={`translate(${x} ${y})`}>
    <rect x={-10} y={-360} width={20} height={420} fill="#D9A441" />
    <path d="M -120 60 H 120 L 90 20 H -90 Z" fill="#D9A441" />
    <g transform={`rotate(${miring} 0 -360)`}>
      <rect x={-330} y={-370} width={660} height={18} rx={9} fill="#E8B54A" />
      <g transform="translate(-320 -352)">
        <path d="M 0 0 L -90 200 M 0 0 L 90 200" stroke="#C9A15A" strokeWidth={4} transform={`rotate(${-miring} 0 0)`} />
        <g transform={`rotate(${-miring} 0 0)`}>
          <path d="M -120 200 Q 0 270 120 200 Z" fill="#E8B54A" />
          {[-50, 0, 50, -25, 25].map((bx, i) => (
            <circle key={i} cx={bx} cy={i < 3 ? 188 : 160} r={26} fill="#FFF3CF" />
          ))}
        </g>
      </g>
      <g transform="translate(320 -352)">
        <path d="M 0 0 L -90 200 M 0 0 L 90 200" stroke="#C9A15A" strokeWidth={4} transform={`rotate(${-miring} 0 0)`} />
        <g transform={`rotate(${-miring} 0 0)`}>
          <path d="M -120 200 Q 0 270 120 200 Z" fill="#E8B54A" />
          <circle cx={0} cy={188} r={22} fill="#3A3346" />
        </g>
      </g>
    </g>
    <circle cx={0} cy={-370} r={22} fill="#FFF3CF" />
  </g>
);

const Jam: React.FC<{x: number; y: number}> = ({x, y}) => {
  const f = useCurrentFrame();
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle r={210} fill="#2A2238" />
      <circle r={190} fill="#FBF6EA" />
      {Array.from({length: 12}).map((_, i) => (
        <rect key={i} x={-5} y={-180} width={10} height={i % 3 ? 20 : 36} fill="#2A2238" transform={`rotate(${i * 30})`} />
      ))}
      <rect x={-7} y={-110} width={14} height={120} rx={7} fill="#2A2238" transform={`rotate(${f * 0.5})`} />
      <rect x={-5} y={-160} width={10} height={170} rx={5} fill="#C0392B" transform={`rotate(${f * 6})`} />
      <circle r={14} fill="#2A2238" />
    </g>
  );
};

const Buku: React.FC<{x: number; y: number; hapus?: number}> = ({x, y, hapus = 0}) => (
  <g transform={`translate(${x} ${y})`}>
    <rect x={-400} y={-260} width={800} height={520} rx={26} fill="#7A2E38" />
    <path d="M -380 -240 H -10 V 240 H -380 Z" fill="#FBF3E2" />
    <path d="M 10 -240 H 380 V 240 H 10 Z" fill="#F6ECD6" />
    {Array.from({length: 7}).map((_, i) => (
      <g key={i}>
        <rect x={-340} y={-190 + i * 60} width={290} height={14} rx={7} fill="#E3B979" />
        <rect x={50} y={-190 + i * 60} width={290} height={14} rx={7} fill="#E3B979" />
      </g>
    ))}
    {[0, 1, 2].map((i) => (
      <circle key={i} cx={120 + i * 90} cy={-120 + i * 110} r={34} fill="#2A2220" opacity={interpolate(hapus, [i / 3, i / 3 + 0.3], [0.9, 0], klem)} />
    ))}
  </g>
);

const Tangga: React.FC<{naik: number}> = ({naik}) => {
  const n = 9;
  const i = Math.min(n - 1, naik * (n - 1));
  const lantai = Math.floor(i);
  const frac = i - lantai;
  const px = 160 + i * 90;
  const py = 1500 - i * 90 - Math.sin(frac * Math.PI) * 26;
  return (
    <g>
      {Array.from({length: n}).map((_, k) => (
        <rect key={k} x={110 + k * 90} y={1500 - k * 90} width={92} height={420 + k * 90} fill={k <= lantai ? '#E8B54A' : '#4A4370'} />
      ))}
      <Orang x={px} y={py} s={0.8} baju={BAJU[0]} pose="jalan" />
    </g>
  );
};

const Keran: React.FC<{x: number; y: number}> = ({x, y}) => {
  const f = useCurrentFrame();
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x={-260} y={-40} width={520} height={60} rx={14} fill="#8A97A8" />
      {[-160, 0, 160].map((kx) => (
        <g key={kx}>
          <rect x={kx - 14} y={-130} width={28} height={90} fill="#B7C2D0" />
          <rect x={kx - 40} y={-150} width={80} height={26} rx={12} fill="#CBD5E1" />
          {[0, 1, 2, 3].map((d) => {
            const t = ((f + d * 8 + kx) % 32) / 32;
            return <ellipse key={d} cx={kx} cy={-30 + t * 220} rx={8} ry={14} fill="#7CC7F2" opacity={1 - t} />;
          })}
        </g>
      ))}
    </g>
  );
};

/* ---------------- adegan per kalimat ---------------- */

type Visual = (p: {t: number; dur: number}) => React.ReactNode;

const Kaki: React.FC<{n: number}> = ({n}) => (
  <g>
    {Array.from({length: n}).map((_, i) => (
      <ellipse key={i} cx={140 + i * 70} cy={1560 + (i % 2 ? -18 : 18)} rx={26} ry={12} fill={KUNING} opacity={0.9} />
    ))}
  </g>
);

const V45: Visual[] = [
  // 0 setiap langkah ke masjid dihitung
  ({t, dur}) => {
    const n = Math.floor(interpolate(t, [0, dur], [0, 11], klem));
    return (
      <g>
        <Latar nada="ungu" bintang />
        <Bulan x={860} y={720} />
        <MasjidSiluet y={1520} />
        <Kaki n={n} />
        <Orang x={160 + interpolate(t, [0, dur], [0, 700], klem)} y={1560} s={0.9} baju={BAJU[0]} pose="jalan" />
        <Kotak x={540} y={900} label="LANGKAH KE MASJID" angka={String(n)} />
      </g>
    );
  },
  // 1 asal niatnya benar
  () => (
    <g>
      <Latar nada="merah" />
      <Hati x={540} y={1120} s={1.5} />
    </g>
  ),
  // 2 shalat berjamaah 20+ derajat
  ({t, dur}) => {
    const n = Math.floor(interpolate(t, [0, dur * 0.7], [1, 27], klem));
    return (
      <g>
        <Latar nada="krem" />
        {[0, 1, 2].map((k) => (
          <path key={k} d={`M ${150 + k * 300} 1060 V 820 A 130 130 0 0 1 ${410 + k * 300} 820 V 1060 Z`} fill="#FFE9B0" stroke="#C9A15A" strokeWidth={14} />
        ))}
        <rect x={0} y={1060} width={W} height={20} fill="#C9A15A" />
        <rect x={0} y={1080} width={W} height={840} fill="#B23A3A" />
        {Array.from({length: 10}).map((_, i) => (
          <Orang key={i} x={120 + (i % 5) * 210} y={1310 + Math.floor(i / 5) * 230} s={0.75} baju={BAJU[i % 6]} peci={PECI[i % 6]} />
        ))}
        <Kotak x={540} y={900} label="DERAJAT" angka={n >= 27 ? '20+' : String(n)} mulai={2} />
      </g>
    );
  },
  // 3 berwudhu lalu ke masjid, hanya untuk shalat
  ({t}) => (
    <g>
      <Latar nada="pagi" />
      <rect x={0} y={1180} width={W} height={740} fill="#8FBF6A" />
      <rect x={0} y={880} width={W} height={300} fill="#E9D7B0" />
      <Keran x={540} y={1010} />
      <Orang x={540} y={1420} s={1.05} baju={BAJU[2]} pose="berdiri" />
      <path d="M 700 1560 H 960" stroke="#fff" strokeWidth={14} strokeLinecap="round" strokeDasharray="30 22" strokeDashoffset={-t * 2} />
      <path d="M 940 1530 L 990 1560 L 940 1590" fill="none" stroke="#fff" strokeWidth={14} strokeLinecap="round" />
    </g>
  ),
  // 4 bacaan Arab (ditangani khusus)
  () => (
    <g>
      <Latar nada="ungu" bintang />
      <MasjidSiluet y={1640} warna="#120F2A" />
    </g>
  ),
  // 5 tiap langkah diangkat satu derajat
  ({t, dur}) => (
    <g>
      <Latar nada="hijau" />
      <Tangga naik={interpolate(t, [0, dur], [0, 1], klem)} />
      <Kotak x={760} y={900} label="DERAJAT" angka={`+${1 + Math.floor(interpolate(t, [0, dur], [0, 8], klem))}`} />
    </g>
  ),
  // 6 dihapus satu kesalahan
  ({t, dur}) => (
    <g>
      <Latar nada="ungu" />
      <Buku x={540} y={1180} hapus={interpolate(t, [0, dur], [0, 1], klem)} />
      <Kotak x={540} y={780} label="KESALAHAN" angka={`-${1 + Math.floor(interpolate(t, [0, dur], [0, 2.99], klem))}`} />
    </g>
  ),
  // 7 di tempat shalatnya, didoakan (malaikat tidak digambar: cahaya turun)
  ({t}) => (
    <g>
      <Latar nada="krem" />
      {[0, 1, 2].map((k) => (
        <path key={k} d={`M ${150 + k * 300} 1060 V 820 A 130 130 0 0 1 ${410 + k * 300} 820 V 1060 Z`} fill="#FFE9B0" stroke="#C9A15A" strokeWidth={14} />
      ))}
      <rect x={0} y={1080} width={W} height={840} fill="#2F7A68" />
      <path d="M 420 600 L 660 600 L 760 1500 L 320 1500 Z" fill="#FFF7D6" opacity={0.45} />
      {Array.from({length: 14}).map((_, i) => {
        const u = ((t + i * 9) % 90) / 90;
        return <circle key={i} cx={420 + ((i * 53) % 240)} cy={640 + u * 800} r={7} fill="#FFF3B0" opacity={Math.sin(u * Math.PI)} />;
      })}
      <rect x={420} y={1380} width={240} height={130} rx={12} fill="#7A2E38" />
      <Orang x={540} y={1480} s={1.1} baju={BAJU[4]} peci="#F2F2F2" />
    </g>
  ),
  // 8 "Ya Allah rahmatilah, ampunilah"
  () => (
    <g>
      <Latar nada="emas" />
      <Lentera x={540} y={1180} s={1.3} />
    </g>
  ),
  // 9 berangkat hanya untuk shalat
  ({t, dur}) => (
    <g>
      <Latar nada="ungu" bintang />
      <Bulan x={300} y={760} />
      <rect x={0} y={1520} width={W} height={400} fill="#14112E" />
      <PintuEmas x={540} y={1520} buka={interpolate(t, [dur * 0.2, dur * 0.9], [0, 1], klem)} />
    </g>
  ),
  // 10 naik derajat, hapus kesalahan
  ({t, dur}) => (
    <g>
      <Latar nada="ungu" />
      <Timbangan x={540} y={1440} miring={interpolate(t, [0, dur * 0.7], [8, -14], {...klem, easing: Easing.out(Easing.back(1.6))})} />
    </g>
  ),
  // 11 didoakan yang menunggu shalat
  () => (
    <g>
      <Latar nada="senja" />
      <MasjidSiluet y={1560} warna="#2A1830" />
      <Jam x={540} y={1050} />
    </g>
  ),
  // 12-13 simpan & bagikan
  () => (
    <g>
      <Latar nada="ungu" bintang />
      <MasjidSiluet y={1600} />
    </g>
  ),
  () => (
    <g>
      <Latar nada="ungu" bintang />
      <MasjidSiluet y={1600} />
    </g>
  ),
];

const VISUAL: Record<number, Visual[]> = {45: V45};

/* ---------------- teks ---------------- */

type Kata = {k: string; emas: boolean};
const pecahKata = (isi: string): Kata[] => {
  const out: Kata[] = [];
  let emas = false;
  for (const raw of isi.split(/\s+/).filter(Boolean)) {
    let k = raw;
    const awal = k.startsWith('*');
    if (awal) {
      emas = true;
      k = k.slice(1);
    }
    const akhir = k.includes('*');
    k = k.replace(/\*/g, '');
    out.push({k, emas});
    if (akhir) emas = false;
  }
  return out;
};

const Judul: React.FC<{t: Teks; f: number}> = ({t, f}) => {
  const kata = pecahKata(t.isi);
  const lama = (t.lama_ucap ?? t.selesai - t.mulai) * FPS;
  const lokal = f - t.mulai * FPS;
  const ukuran = kata.length > 12 ? 76 : kata.length > 7 ? 88 : 104;
  return (
    <div style={{position: 'absolute', top: 300, left: 80, right: 80, textAlign: 'center', fontFamily: TEBAL_FONT, fontSize: ukuran, lineHeight: 1.12, textTransform: 'uppercase', letterSpacing: 1}}>
      {kata.map((w, i) => {
        const muncul = (i / kata.length) * lama * 0.92;
        const sudah = lokal >= muncul;
        const pop = interpolate(lokal - muncul, [0, 5], [0.6, 1], klem);
        return (
          <span key={i} style={{display: 'inline-block', marginRight: 22, color: w.emas ? KUNING : '#fff', opacity: sudah ? 1 : 0.22, transform: `scale(${sudah ? pop : 1})`, textShadow: '0 6px 0 rgba(0,0,0,0.35)'}}>
            {w.k}
          </span>
        );
      })}
    </div>
  );
};

const Terminal: React.FC<{h: HadistData; f: number}> = ({h, f}) => {
  const isi = `RIYADUS SHALIHIN: ${h.nomor_kitab}`;
  const n = Math.min(isi.length, Math.floor(f / 2));
  const kedip = Math.floor(f / 15) % 2 === 0;
  return (
    <div style={{position: 'absolute', top: 70, left: 50, background: 'rgba(16,14,30,0.88)', borderRadius: 18, padding: '18px 28px', fontFamily: MONO_FONT, color: '#fff', boxShadow: '0 8px 0 rgba(0,0,0,0.25)'}}>
      <div style={{fontSize: 20, opacity: 0.75, letterSpacing: 2}}>
        <span style={{color: '#FF5A5A'}}>●</span> {(h.bab_singkat ?? 'HADIST HARI INI').toUpperCase()}
      </div>
      <div style={{fontSize: 44, fontWeight: 700, marginTop: 6}}>
        {isi.slice(0, n)}
        <span style={{opacity: kedip ? 1 : 0}}>_</span>
      </div>
      <div style={{fontSize: 18, opacity: 0.55, marginTop: 4}}>{h.sumber.toUpperCase()}</div>
    </div>
  );
};

const KartuArab: React.FC<{h: HadistData; f: number}> = ({h, f}) => {
  const a = h.video.arab!;
  const t = f / FPS;
  const kata = h.sabda_arab.split(/\s+/);
  const cocok = kata.length === a.kata.length;
  const muncul = interpolate(t, [a.mulai - 0.6, a.mulai], [0, 1], klem);
  return (
    <div style={{position: 'absolute', top: 470, left: 60, right: 60, textAlign: 'center', opacity: muncul}}>
      <div style={{fontFamily: ARABIC_FONT, fontWeight: 700, fontSize: kata.length > 10 ? 78 : 92, direction: 'rtl', lineHeight: 1.75, textShadow: '0 0 30px rgba(242,196,109,0.45)'}}>
        {kata.map((k, i) => {
          const aktif = cocok ? t >= a.kata[i] : t >= a.mulai;
          return (
            <span key={i} style={{color: aktif ? EMAS : 'rgba(242,196,109,0.3)'}}>
              {k}{' '}
            </span>
          );
        })}
      </div>
      <div style={{fontFamily: TEBAL_FONT, fontSize: 52, color: '#fff', marginTop: 40, textTransform: 'uppercase', lineHeight: 1.2, padding: '0 30px'}}>
        {h.sabda_arti.replace(/"/g, '')}
      </div>
      <div style={{display: 'inline-block', marginTop: 30, fontFamily: MONO_FONT, fontWeight: 700, fontSize: 22, color: '#15132A', background: '#fff', borderRadius: 30, padding: '8px 22px'}}>
        {h.sumber.toUpperCase()}
      </div>
    </div>
  );
};

const Akhir: React.FC<{f: number; mulai: number}> = ({f, mulai}) => {
  const p = spring({frame: f - mulai, fps: FPS, config: {damping: 14}});
  return (
    <div style={{position: 'absolute', top: 760, left: 0, right: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', transform: `scale(${p})`}}>
      <Img src={staticFile('brand/logo-santri-langit-2.jpg')} style={{width: 260, height: 260, borderRadius: 130, border: `8px solid ${KUNING}`}} />
      <div style={{fontFamily: TEBAL_FONT, fontSize: 70, color: '#fff', marginTop: 30}}>@SANTRI_LANGIT.ID</div>
      <div style={{fontFamily: MONO_FONT, fontWeight: 700, fontSize: 26, color: KUNING, marginTop: 10}}>SATU HADIST, SETIAP HARI</div>
    </div>
  );
};

/* ---------------- komposisi ---------------- */

export const HadistFlat: React.FC<HadistFlatProps> = ({index}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const h = ambil(index);
  const v = h.video;
  const t = f / fps;
  const visual = VISUAL[h.nomor] ?? [];
  let k = v.teks.findIndex((x) => t >= x.mulai && t < x.selesai);
  if (k < 0) k = v.teks.length - 1;
  const tk = v.teks[k];
  const lokal = f - Math.round(tk.mulai * fps);
  const dur = Math.round((tk.selesai - tk.mulai) * fps);
  const masuk = interpolate(lokal, [0, 7], [0, 1], {...klem, easing: Easing.out(Easing.quad)});
  const zoom = interpolate(lokal, [0, 7, dur], [1.12, 1.02, 1], klem);
  const V = visual[k] ?? visual[visual.length - 1];
  const akhirMulai = Math.round(v.teks[v.teks.length - 2].mulai * fps);
  const diAkhir = f >= akhirMulai;
  return (
    <AbsoluteFill style={{backgroundColor: '#15132A'}}>
      {v.rekaman && <Audio src={staticFile(v.rekaman)} />}
      <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} style={{position: 'absolute', opacity: 0.6 + 0.4 * masuk}}>
        <g transform={`translate(540 1100) scale(${zoom}) translate(-540 -1100)`}>{V ? V({t: lokal, dur}) : null}</g>
      </svg>
      {/* bayangan atas agar teks putih tetap terbaca di latar terang */}
      <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(10,8,24,0.55) 0%, rgba(10,8,24,0.45) 30%, rgba(10,8,24,0) 48%)'}} />
      <Terminal h={h} f={f} />
      {tk.bacaan_arab ? <KartuArab h={h} f={f} /> : <Judul t={tk} f={f} />}
      {diAkhir && <Akhir f={f} mulai={akhirMulai} />}
      <AbsoluteFill style={{backgroundColor: '#000', opacity: interpolate(f, [0, 8], [1, 0], klem)}} />
    </AbsoluteFill>
  );
};
