import React from 'react';
import {AbsoluteFill, Audio, Easing, Img, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {SERIF_FONT, loadFonts} from './fonts';

loadFonts();

// UJI COBA (bukan untuk tayang): potongan kisah Ma'n bin Yazid (Riyadus no. 5 / hadist 40), 15,34 s – 28,30 s.
// Teks dan suara = yang sudah tayang (tidak diubah). Yang diuji: karakter baru "santri langit" (tanpa wajah),
// kamera bergerak berlapis (parallax), tekstur kertas, subtitle kapsul. Semua gambar dirancang sendiri.

export const W = 1080;
export const H = 1920;
export const EMAS = '#F2C46D';
const KULIT = '#C99468';
const KULIT_GELAP = '#A87650';

export const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
export const ez = (f: number, a: number, b: number, dari = 0, ke = 1, e: (t: number) => number = Easing.inOut(Easing.cubic)) =>
  interpolate(f, [a, b], [dari, ke], {...clamp, easing: e});

/* ------------------------------------------------------------------ KARAKTER */

type Titik = [number, number];
type Pose = {kanan: Titik; kiri: Titik; tunduk?: number; miring?: number};

export const Lengan: React.FC<{sx: number; sy: number; tujuan: Titik; warna: string; belakang?: boolean}> = ({sx, sy, tujuan, warna, belakang}) => {
  const [hx, hy] = tujuan;
  const mx = (sx + hx) / 2 + (hx > sx ? 16 : -16);
  const my = (sy + hy) / 2 + 26;
  return (
    <g>
      <path d={`M ${sx} ${sy} Q ${mx} ${my} ${hx} ${hy}`} stroke={warna} strokeWidth={36} strokeLinecap="round" fill="none" />
      <path d={`M ${sx} ${sy} Q ${mx} ${my} ${hx} ${hy}`} stroke={belakang ? 'rgba(0,0,0,0.22)' : 'rgba(0,0,0,0.07)'} strokeWidth={36} strokeLinecap="round" fill="none" />
      <path d={`M ${sx - 6} ${sy - 6} Q ${mx - 8} ${my - 10} ${hx - 8} ${hy - 6}`} stroke="rgba(255,236,200,0.28)" strokeWidth={5} strokeLinecap="round" fill="none" />
      <circle cx={hx} cy={hy} r={21} fill={warna} />
      <circle cx={hx} cy={hy} r={21} fill="rgba(0,0,0,0.12)" />
      <circle cx={hx} cy={hy} r={21} fill="none" stroke={EMAS} strokeWidth={3} opacity={0.85} />
      <ellipse cx={hx + (hx > sx ? 6 : -6)} cy={hy + 20} rx={13} ry={15} fill={KULIT} />
      <ellipse cx={hx + (hx > sx ? 12 : -12)} cy={hy + 14} rx={5} ry={9} fill={KULIT_GELAP} />
    </g>
  );
};

export const Tokoh: React.FC<{
  x: number;
  y: number;
  skala: number;
  arah: number; // 1 = menghadap kanan, -1 = kiri (boleh pecahan saat berbalik)
  gamis: string;
  dalam?: string;
  kepala: 'sorban' | 'peci';
  kain?: string;
  jenggot?: boolean;
  pose: Pose;
  jalan?: number;
  f: number;
  id: string;
  punggung?: boolean;
  lebar?: number;
}> = ({x, y, skala, arah, gamis, dalam = '#F1E6CF', kepala, kain = '#EFE4CC', jenggot, pose, jalan = 0, f, id, punggung, lebar = 1}) => {
  const bob = jalan * Math.abs(Math.sin(f / 4.2)) * 9;
  const nafas = 1 + Math.sin(f / 22) * 0.006;
  const miringJalan = jalan * Math.sin(f / 8.4) * 1.6;
  const ayunKaki = jalan * Math.sin(f / 4.2) * 18;
  const ayunKain = Math.sin(f / 19) * 2 + jalan * Math.sin(f / 5) * 3;
  const tunduk = pose.tunduk ?? 0;
  const miring = pose.miring ?? 0;
  return (
    <g transform={`translate(${x} ${y - bob}) scale(${arah * skala * lebar} ${skala * nafas}) rotate(${miringJalan})`}>
      <defs>
        <linearGradient id={`sh-${id}`} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="rgba(255,238,205,0.30)" />
          <stop offset="0.45" stopColor="rgba(255,238,205,0)" />
          <stop offset="1" stopColor="rgba(10,5,0,0.34)" />
        </linearGradient>
        <radialGradient id={`kp-${id}`} cx="0.38" cy="0.35" r="0.8">
          <stop offset="0" stopColor="#DCA878" />
          <stop offset="1" stopColor="#B27F57" />
        </radialGradient>
      </defs>

      {/* bayangan di tanah */}
      <ellipse cx={6} cy={4} rx={92} ry={16} fill="#2A1608" opacity={0.28} />

      {/* sandal */}
      <ellipse cx={-26 + ayunKaki} cy={-3} rx={24} ry={9} fill="#5B3B22" />
      <ellipse cx={28 - ayunKaki} cy={-3} rx={24} ry={9} fill="#5B3B22" />

      <g transform={`skewX(${ayunKain * 0.35})`}>
        {/* lengan belakang */}
        <Lengan sx={-46} sy={-238} tujuan={pose.kiri} warna={gamis} belakang />

        {/* badan: gamis panjang */}
        <path d="M -50 -246 Q -58 -120 -80 -6 Q 0 10 80 -6 Q 58 -120 50 -246 Q 0 -262 -50 -246 Z" fill={gamis} />
        {!punggung && <path d="M -20 -250 Q -24 -120 -34 -4 Q 0 6 34 -4 Q 24 -120 20 -250 Z" fill={dalam} />}
        {!punggung && <path d="M -20 -250 Q -24 -120 -34 -4 M 20 -250 Q 24 -120 34 -4" stroke={EMAS} strokeWidth={3.5} fill="none" opacity={0.85} />}
        {punggung && <path d="M 0 -252 Q 3 -120 0 -6" stroke="rgba(0,0,0,0.22)" strokeWidth={6} fill="none" />}
        {punggung && <path d="M -34 -246 Q 0 -218 34 -246" stroke={EMAS} strokeWidth={3.5} fill="none" opacity={0.8} />}
        <path d="M -42 -196 Q -48 -110 -62 -24 M 40 -206 Q 48 -110 64 -22 M -6 -110 Q -8 -56 -12 -10" stroke="rgba(0,0,0,0.14)" strokeWidth={6} strokeLinecap="round" fill="none" />
        <path d="M -80 -6 Q 0 10 80 -6" stroke="rgba(0,0,0,0.24)" strokeWidth={9} fill="none" />
        <path d="M -50 -246 Q -58 -120 -80 -6 Q 0 10 80 -6 Q 58 -120 50 -246 Q 0 -262 -50 -246 Z" fill={`url(#sh-${id})`} />
        <path d="M -50 -246 Q -58 -120 -80 -6" stroke="rgba(255,226,170,0.6)" strokeWidth={4} fill="none" strokeLinecap="round" />
        <rect x={-36} y={-150} width={72} height={11} rx={5} fill="#B88A4A" opacity={0.9} />

        {/* leher */}
        <path d="M -15 -266 L 15 -266 L 13 -240 L -13 -240 Z" fill={KULIT_GELAP} />

        {/* kepala */}
        <g transform={`translate(${tunduk * 0.9} ${tunduk * 0.7}) rotate(${tunduk + miring} 0 -262)`}>
          <g transform="translate(0 -300)">
            {punggung ? (
              <g>
                <ellipse cx={0} cy={0} rx={41} ry={47} fill="#2A1D14" />
                <ellipse cx={0} cy={34} rx={26} ry={14} fill={KULIT_GELAP} />
                <ellipse cx={-40} cy={6} rx={7} ry={12} fill={KULIT_GELAP} />
                <ellipse cx={40} cy={6} rx={7} ry={12} fill={KULIT_GELAP} />
                {kepala === 'sorban' ? (
                  <g>
                    <ellipse cx={0} cy={-18} rx={58} ry={42} fill={kain} />
                    <path d="M -54 -8 Q 0 -40 54 -8 M -56 -22 Q 0 -58 56 -22 M -46 -38 Q 0 -64 46 -38" stroke="rgba(90,60,30,0.18)" strokeWidth={5} fill="none" />
                    <path d="M -44 -36 Q -10 -60 28 -54" stroke="rgba(255,255,255,0.55)" strokeWidth={6} strokeLinecap="round" fill="none" />
                    <g transform={`rotate(${Math.sin(f / 19) * 2} 0 10)`}>
                      <path d="M -17 10 Q -24 70 -16 128 L 16 128 Q 24 70 17 10 Z" fill={kain} />
                      <path d="M -17 10 Q -24 70 -16 128 L 16 128 Q 24 70 17 10 Z" fill="rgba(90,60,30,0.16)" />
                    </g>
                  </g>
                ) : (
                  <g>
                    <path d="M -43 12 Q -43 -66 0 -70 Q 43 -66 43 12 Q 0 -6 -43 12 Z" fill="#22222D" />
                    <path d="M -43 12 Q 0 -6 43 12" stroke="#C9A24A" strokeWidth={4} fill="none" />
                    <path d="M -30 -50 Q -8 -66 14 -62" stroke="rgba(255,255,255,0.2)" strokeWidth={5} strokeLinecap="round" fill="none" />
                  </g>
                )}
              </g>
            ) : (
              <g>
                <ellipse cx={-41} cy={6} rx={7} ry={12} fill={KULIT_GELAP} />
                <ellipse cx={0} cy={0} rx={41} ry={47} fill={`url(#kp-${id})`} />
                {jenggot && <path d="M -36 4 Q -38 54 0 62 Q 38 54 36 4 Q 22 32 0 32 Q -22 32 -36 4 Z" fill="#2E221A" />}
                {kepala === 'sorban' ? (
                  <g>
                    <ellipse cx={0} cy={-26} rx={56} ry={37} fill={kain} />
                    <path d="M -52 -18 Q 0 -52 52 -18 M -54 -30 Q 0 -66 54 -30 M -44 -44 Q 0 -70 44 -44" stroke="rgba(90,60,30,0.18)" strokeWidth={5} fill="none" />
                    <path d="M -46 -40 Q -10 -64 30 -56" stroke="rgba(255,255,255,0.6)" strokeWidth={6} strokeLinecap="round" fill="none" />
                    <path d="M -50 -12 Q 0 -30 50 -12" stroke="rgba(90,60,30,0.28)" strokeWidth={7} fill="none" />
                    <g transform={`rotate(${ayunKain * 2.2} 34 -14)`}>
                      <path d="M 32 -18 Q 68 8 52 72 L 36 66 Q 46 20 24 -2 Z" fill={kain} />
                      <path d="M 32 -18 Q 68 8 52 72 L 36 66 Q 46 20 24 -2 Z" fill="rgba(90,60,30,0.14)" />
                    </g>
                  </g>
                ) : (
                  <g>
                    <path d="M -42 -20 Q -42 -66 0 -70 Q 42 -66 42 -20 Q 0 -34 -42 -20 Z" fill="#22222D" />
                    <path d="M -42 -20 Q 0 -34 42 -20" stroke="#C9A24A" strokeWidth={4} fill="none" />
                    <path d="M -30 -50 Q -8 -66 14 -62" stroke="rgba(255,255,255,0.2)" strokeWidth={5} strokeLinecap="round" fill="none" />
                  </g>
                )}
              </g>
            )}
          </g>
        </g>

        {/* lengan depan */}
        <Lengan sx={46} sy={-238} tujuan={pose.kanan} warna={gamis} />
      </g>
    </g>
  );
};

// Kantong dinar kecil (koordinat dunia). Berkilau.
export const Kantong: React.FC<{x: number; y: number; f: number; skala?: number}> = ({x, y, f, skala = 1}) => {
  const kilau = 0.55 + Math.sin(f / 5) * 0.25;
  return (
    <g transform={`translate(${x} ${y}) scale(${skala})`}>
      <circle cx={0} cy={0} r={70} fill="#FFD98A" opacity={0.22 * kilau} />
      <path d="M -30 -8 Q -40 36 0 40 Q 40 36 30 -8 Q 14 -20 0 -18 Q -14 -20 -30 -8 Z" fill="#B88A4A" />
      <path d="M -30 -8 Q -40 36 0 40 Q 40 36 30 -8 Q 14 -20 0 -18 Q -14 -20 -30 -8 Z" fill="rgba(255,235,190,0.18)" />
      <path d="M -14 -18 L -7 -32 L 7 -32 L 14 -18" fill="#9C7339" />
      <path d="M -17 -16 H 17" stroke={EMAS} strokeWidth={6} strokeLinecap="round" />
      <circle cx={-8} cy={14} r={7} fill="#F0D078" opacity={0.85} />
    </g>
  );
};

export const tangan = (x: number, y: number, s: number, arah: number, p: Titik): Titik => [x + arah * p[0] * s, y + (p[1] + 12) * s];

/* ------------------------------------------------------------------ LATAR */

export const Kertas: React.FC = () => (
  <svg width={W} height={H} style={{position: 'absolute', inset: 0, mixBlendMode: 'multiply', opacity: 0.36, pointerEvents: 'none'}}>
    <filter id="kertas" x="0" y="0" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="3" seed="7" />
      <feColorMatrix type="matrix" values="0 0 0 0 0.40  0 0 0 0 0.30  0 0 0 0 0.22  0.9 0 0 0 -0.28" />
    </filter>
    <filter id="cat" x="0" y="0" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency="0.012 0.02" numOctaves="2" seed="3" />
      <feColorMatrix type="matrix" values="0 0 0 0 0.35  0 0 0 0 0.25  0 0 0 0 0.15  0.8 0 0 0 -0.22" />
    </filter>
    <rect width={W} height={H} filter="url(#kertas)" />
    <rect width={W} height={H} filter="url(#cat)" opacity={0.6} />
  </svg>
);

export const Debu: React.FC<{f: number; warna?: string; jumlah?: number}> = ({f, warna = '#FFE2A8', jumlah = 22}) => (
  <g>
    {Array.from({length: jumlah}, (_, i) => {
      const x = ((i * 397) % 1000) / 1000 * W;
      const y0 = ((i * 613) % 1000) / 1000 * H;
      const v = 0.3 + ((i * 11) % 10) / 22;
      const yy = (((y0 - f * v * 1.6) % H) + H) % H;
      const r = 2.5 + ((i * 7) % 5);
      const o = Math.max(0, 0.25 + 0.3 * Math.sin((f + i * 17) / 16));
      return <circle key={i} cx={x + Math.sin((f + i * 9) / 40) * 14} cy={yy} r={r} fill={warna} opacity={o * 0.7} />;
    })}
  </g>
);

export const Pohon: React.FC<{x: number; y: number; skala: number; arah: number; f: number}> = ({x, y, skala, arah, f}) => {
  const gerak = Math.sin(f / 30) * 1.5;
  return (
    <g transform={`translate(${x} ${y}) scale(${arah * skala} ${skala})`} style={{filter: 'blur(4px)'}}>
      <path d="M -26 0 Q -10 -560 20 -1120 L 44 -1120 Q 22 -560 26 0 Z" fill="#6B4A2A" />
      {[0, 1, 2, 3, 4, 5, 6].map((i) => {
        const a = -150 + i * 50 + gerak;
        return (
          <g key={i} transform={`translate(32 -1120) rotate(${a})`}>
            <path d="M 0 0 Q 120 -60 330 -10 Q 150 20 0 0 Z" fill={i % 2 ? '#4F6B3A' : '#3E5A30'} />
          </g>
        );
      })}
    </g>
  );
};

export const Masjid: React.FC = () => (
  <g>
    <rect x={90} y={760} width={900} height={300} fill="#E9D3A8" />
    <rect x={90} y={760} width={900} height={18} fill="#CDAE7B" />
    <rect x={90} y={1040} width={900} height={22} fill="#B78F5E" />
    {[190, 400, 610, 820].map((x, i) => (
      <g key={i}>
        <path d={`M ${x - 55} 1040 V 900 Q ${x - 55} 830 ${x} 826 Q ${x + 55} 830 ${x + 55} 900 V 1040 Z`} fill="#7A5A3A" />
        <path d={`M ${x - 55} 1040 V 900 Q ${x - 55} 830 ${x} 826 Q ${x + 55} 830 ${x + 55} 900 V 1040 Z`} fill="rgba(0,0,0,0.25)" />
        <path d={`M ${x - 55} 900 Q ${x - 55} 830 ${x} 826`} stroke="rgba(255,235,190,0.55)" strokeWidth={4} fill="none" />
      </g>
    ))}
    {/* kubah */}
    <path d="M 340 760 Q 340 560 540 540 Q 740 560 740 760 Z" fill="#CFAA6C" />
    <path d="M 340 760 Q 340 560 540 540 Q 470 600 462 760 Z" fill="rgba(255,240,200,0.35)" />
    <path d="M 740 760 Q 740 560 540 540 Q 650 600 660 760 Z" fill="rgba(60,30,0,0.2)" />
    <rect x={528} y={470} width={24} height={72} fill="#B88A4A" />
    <path d="M 548 456 A 26 26 0 1 0 548 500 A 20 20 0 1 1 548 456 Z" fill={EMAS} />
    {/* menara */}
    <rect x={880} y={380} width={84} height={390} fill="#DEC598" />
    <rect x={880} y={380} width={26} height={390} fill="rgba(255,240,200,0.35)" />
    <rect x={868} y={470} width={108} height={22} fill="#B78F5E" />
    <path d="M 880 380 Q 922 300 964 380 Z" fill="#B78F5E" />
    <rect x={914} y={282} width={16} height={40} fill="#B88A4A" />
  </g>
);

const LatarSiang: React.FC<{cam: number; f: number}> = ({cam, f}) => (
  <g>
    <defs>
      <linearGradient id="langit" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#A8CBE2" />
        <stop offset="0.5" stopColor="#F5DDB4" />
        <stop offset="1" stopColor="#FCEBC8" />
      </linearGradient>
      <radialGradient id="mataHari" cx="0.2" cy="0.08" r="0.7">
        <stop offset="0" stopColor="#FFF3C9" stopOpacity={0.95} />
        <stop offset="1" stopColor="#FFF3C9" stopOpacity={0} />
      </radialGradient>
      <linearGradient id="tanah" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#DDBE8E" />
        <stop offset="1" stopColor="#A9794A" />
      </linearGradient>
    </defs>
    <g transform={`translate(${-cam * 0.1} 0)`}>
      <rect x={-300} y={-100} width={W + 600} height={1250} fill="url(#langit)" />
      <rect x={-300} y={-100} width={W + 600} height={1250} fill="url(#mataHari)" />
      {[0, 1, 2].map((i) => (
        <ellipse key={i} cx={200 + i * 380 + Math.sin(f / 90 + i) * 14} cy={240 + (i % 2) * 90} rx={170} ry={36} fill="#FFFFFF" opacity={0.5} />
      ))}
    </g>
    <g transform={`translate(${-cam * 0.22} 0)`}>
      <path d="M -300 1060 Q 100 880 420 990 Q 720 900 1000 1000 Q 1200 940 1400 1040 V 1100 H -300 Z" fill="#D9B98E" opacity={0.85} />
    </g>
    <g transform={`translate(${-cam * 0.45} 0)`}>
      <Masjid />
    </g>
    <g transform={`translate(${-cam * 0.9} 0)`}>
      <rect x={-600} y={1050} width={W + 1200} height={H - 1050 + 100} fill="url(#tanah)" />
      {[1085, 1130, 1190, 1270, 1375, 1510, 1680, 1900].map((y, i) => (
        <path key={i} d={`M -600 ${y} H ${W + 600}`} stroke="rgba(110,70,30,0.16)" strokeWidth={3} />
      ))}
      {Array.from({length: 17}, (_, i) => {
        const x = -600 + i * 220;
        return <path key={i} d={`M ${540 + (x - 540) * 0.1} 1050 L ${x} 1960`} stroke="rgba(110,70,30,0.14)" strokeWidth={3} />;
      })}
    </g>
  </g>
);

const LatarRumah: React.FC<{cam: number; f: number}> = ({cam, f}) => (
  <g>
    <defs>
      <linearGradient id="dinding" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#5A3F2B" />
        <stop offset="1" stopColor="#35241A" />
      </linearGradient>
      <linearGradient id="berkas" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#FFE3A8" stopOpacity={0.55} />
        <stop offset="1" stopColor="#FFE3A8" stopOpacity={0} />
      </linearGradient>
      <radialGradient id="lentera" cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor="#FFD98A" stopOpacity={0.85} />
        <stop offset="1" stopColor="#FFD98A" stopOpacity={0} />
      </radialGradient>
    </defs>
    <g transform={`translate(${-cam * 0.3} 0)`}>
      <rect x={-300} y={-100} width={W + 600} height={1300} fill="url(#dinding)" />
      {/* balok kayu */}
      <rect x={-300} y={300} width={W + 600} height={46} fill="#2A1B12" />
      {/* jendela lengkung dengan langit senja */}
      <path d="M 650 760 V 520 Q 650 400 770 396 Q 890 400 890 520 V 760 Z" fill="#E9B66E" />
      <path d="M 650 760 V 520 Q 650 400 770 396 Q 890 400 890 520 V 760 Z" fill="none" stroke="#24160D" strokeWidth={18} />
      <path d="M 770 396 V 760 M 650 580 H 890" stroke="#24160D" strokeWidth={10} />
      {/* lentera */}
      <circle cx={170} cy={640} r={150} fill="url(#lentera)" opacity={0.8 + Math.sin(f / 9) * 0.1} />
      <rect x={160} y={540} width={20} height={50} fill="#3A2A1C" />
      <rect x={140} y={590} width={60} height={80} rx={10} fill="#E0A94A" />
      <rect x={150} y={600} width={40} height={60} rx={6} fill="#FFE3A0" />
    </g>
    {/* berkas cahaya dari jendela */}
    <g transform={`translate(${-cam * 0.5} 0)`} style={{mixBlendMode: 'screen'}}>
      <polygon points="650,760 890,760 760,1500 380,1500" fill="url(#berkas)" opacity={0.6 + Math.sin(f / 50) * 0.08} />
    </g>
    <g transform={`translate(${-cam * 0.9} 0)`}>
      <rect x={-600} y={1100} width={W + 1200} height={H} fill="#2A1C13" />
      {/* permadani */}
      <path d="M -100 1500 L 1180 1500 L 1020 1170 L 60 1170 Z" fill="#7A2E38" />
      <path d="M -60 1480 L 1140 1480 L 990 1190 L 90 1190 Z" fill="none" stroke="#D9B26A" strokeWidth={6} />
      <path d="M 40 1450 L 1040 1450 L 940 1215 L 140 1215 Z" fill="none" stroke="#D9B26A" strokeWidth={3} opacity={0.6} />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <path key={i} d={`M ${120 + i * 150} 1450 L ${230 + i * 120} 1215`} stroke="#D9B26A" strokeWidth={2} opacity={0.35} />
      ))}
    </g>
  </g>
);

/* ------------------------------------------------------------------ ADEGAN */

const KameraDunia: React.FC<{f: number; dari: number; ke: number; lama: number; pusatX?: number; pusatY?: number; children: React.ReactNode}> = ({f, dari, ke, lama, pusatX = 540, pusatY = 1000, children}) => {
  const s = ez(f, 0, lama, dari, ke, Easing.inOut(Easing.sin));
  return (
    <g transform={`translate(${pusatX} ${pusatY}) scale(${s}) translate(${-pusatX} ${-pusatY})`}>{children}</g>
  );
};

const KAKI = 1370;

// Adegan 1: Yazid menitipkan kantong kepada seorang laki-laki di masjid
const Adegan1: React.FC = () => {
  const f = useCurrentFrame();
  const cam = ez(f, 0, 100, -20, 40, Easing.inOut(Easing.sin));
  const yx = ez(f, 0, 42, -160, 300, Easing.out(Easing.cubic));
  const jalanY = f < 42 ? 1 : ez(f, 42, 52, 1, 0);
  const ulur = ez(f, 50, 66) - ez(f, 82, 98);
  const ulurL = ez(f, 58, 72) - ez(f, 86, 100);
  const sY = 1.5;
  const sL = 1.46;
  const lx = 760;
  const poseY: Pose = {kanan: [62 + ulur * 100, -112 - ulur * 40], kiri: [-60, -112 + Math.sin(f / 20) * 3], miring: ulur * -2};
  const poseL: Pose = {kanan: [56 + ulurL * 70, -112 - ulurL * 36], kiri: [-60, -112], miring: ulurL * 2};
  const tY = tangan(yx, KAKI, sY, 1, poseY.kanan);
  const tL = tangan(lx, KAKI, sL, -1, poseL.kanan);
  // kantong: dipegang Yazid -> berpindah -> dipegang lelaki
  const t = ez(f, 62, 84);
  const bx = f < 62 ? tY[0] : f < 84 ? tY[0] + (tL[0] - tY[0]) * t : tL[0];
  const by = f < 62 ? tY[1] : f < 84 ? tY[1] + (tL[1] - tY[1]) * t - Math.sin(t * Math.PI) * 50 : tL[1];
  return (
    <svg width={W} height={H} style={{position: 'absolute', inset: 0}}>
      <KameraDunia f={f} dari={1} ke={1.09} lama={100} pusatX={560} pusatY={1100}>
        <LatarSiang cam={cam} f={f} />
        <Tokoh id="a1y" f={f} x={yx} y={KAKI} skala={sY} arah={1} gamis="#5C4434" kepala="sorban" jenggot pose={poseY} jalan={jalanY} />
        <Tokoh id="a1l" f={f} x={lx} y={KAKI} skala={sL} arah={-1} gamis="#6B5A3A" kain="#E4D7BC" kepala="sorban" jenggot pose={poseL} />
        <Kantong x={bx} y={by + 10} f={f} />
        <g transform={`translate(${-cam * 1.6} 0)`}>
          <Pohon x={-60} y={1340} skala={1.25} arah={1} f={f} />
          <Pohon x={1140} y={1250} skala={1.1} arah={-1} f={f} />
        </g>
        <Debu f={f} />
      </KameraDunia>
    </svg>
  );
};

// Adegan 2: Ma'n datang, mengambil kantong, lalu membawanya pergi (kepada ayahnya)
const Adegan2: React.FC = () => {
  const f = useCurrentFrame();
  const cam = ez(f, 0, 150, 50, -30, Easing.inOut(Easing.sin));
  const lx = 770;
  const mx0 = ez(f, 0, 44, -170, 320, Easing.out(Easing.cubic));
  const berbalik = ez(f, 98, 112); // 0 -> 1 : menghadap kanan -> kiri
  const arahM = Math.cos(berbalik * Math.PI);
  const mxPergi = ez(f, 112, 151, 320, -260, Easing.in(Easing.quad));
  const mx = f < 112 ? mx0 : mxPergi;
  const jalanM = f < 44 ? 1 : f < 98 ? ez(f, 44, 54, 1, 0) : f < 112 ? 0 : 1;
  const ulurL = ez(f, 54, 70) - ez(f, 90, 102);
  const ulurM = ez(f, 62, 78) - ez(f, 90, 104);
  const sM = 1.34;
  const sL = 1.46;
  const poseL: Pose = {kanan: [56 + ulurL * 74, -112 - ulurL * 38], kiri: [-60, -112], miring: ulurL * 2};
  const dekap = ez(f, 90, 106);
  const poseM: Pose = {
    kanan: [62 + ulurM * 96 - dekap * 20, -112 - ulurM * 36 - dekap * 8],
    kiri: [-60 + dekap * 90, -112 - dekap * 10],
    tunduk: dekap * 5,
  };
  const tL = tangan(lx, KAKI, sL, -1, poseL.kanan);
  const arahTampil = f < 98 ? 1 : arahM;
  const tM = tangan(mx, KAKI, sM, arahTampil, poseM.kanan);
  const tM2 = tangan(mx, KAKI, sM, arahTampil, [poseM.kiri[0] + 40, poseM.kiri[1] - 14]);
  const lepas = ez(f, 70, 88);
  const bx = f < 70 ? tL[0] : f < 88 ? tL[0] + (tM[0] - tL[0]) * lepas : f < 98 ? tM[0] + (tM2[0] - tM[0]) * ez(f, 90, 98) : tM2[0];
  const by = f < 70 ? tL[1] : f < 88 ? tL[1] + (tM[1] - tL[1]) * lepas - Math.sin(lepas * Math.PI) * 46 : f < 98 ? tM[1] + (tM2[1] - tM[1]) * ez(f, 90, 98) : tM2[1];
  const kilap = ez(f, 70, 80) - ez(f, 80, 100);
  return (
    <svg width={W} height={H} style={{position: 'absolute', inset: 0}}>
      <KameraDunia f={f} dari={1.12} ke={1.02} lama={150} pusatX={520} pusatY={1100}>
        <LatarSiang cam={cam} f={f + 40} />
        <Tokoh id="a2l" f={f} x={lx} y={KAKI} skala={sL} arah={-1} gamis="#6B5A3A" kain="#E4D7BC" kepala="sorban" jenggot pose={poseL} />
        <Tokoh id="a2m" f={f} x={mx} y={KAKI} skala={sM} arah={arahTampil} gamis="#3F6A6A" kain="#D8CDB8" kepala="peci" pose={poseM} jalan={jalanM} />
        <circle cx={bx} cy={by} r={90 * kilap} fill="#FFE29A" opacity={0.25 * kilap} />
        <Kantong x={bx} y={by + 10} f={f} />
        <g transform={`translate(${-cam * 1.6} 0)`}>
          <Pohon x={-60} y={1340} skala={1.25} arah={1} f={f} />
          <Pohon x={1140} y={1250} skala={1.1} arah={-1} f={f} />
        </g>
        <Debu f={f + 20} />
      </KameraDunia>
    </svg>
  );
};

// Adegan 3: di rumah, Yazid menegur, Ma'n menunduk memegang kantong
const Adegan3: React.FC = () => {
  const f = useCurrentFrame();
  const cam = ez(f, 0, 137, -30, 30, Easing.inOut(Easing.sin));
  const sY = 1.55;
  const sM = 1.36;
  const tegur = ez(f, 14, 30) - ez(f, 118, 136);
  const goyang = Math.sin(f / 7) * 10 * tegur;
  const poseY: Pose = {kanan: [96 * tegur + 62 * (1 - tegur), -112 - tegur * 92 + goyang * 0.3], kiri: [-60, -112], miring: tegur * 3, tunduk: -2 * tegur};
  const tunduk = ez(f, 12, 36, 0, 14);
  const poseM: Pose = {kanan: [44, -120], kiri: [26, -126], tunduk, miring: 0};
  const tM = tangan(760, KAKI, sM, -1, [30, -132]);
  return (
    <svg width={W} height={H} style={{position: 'absolute', inset: 0}}>
      <KameraDunia f={f} dari={1} ke={1.12} lama={137} pusatX={600} pusatY={1000}>
        <LatarRumah cam={cam} f={f} />
        <Tokoh id="a3y" f={f} x={330} y={KAKI} skala={sY} arah={1} gamis="#5C4434" kepala="sorban" jenggot pose={poseY} />
        <Tokoh id="a3m" f={f} x={760} y={KAKI + 8} skala={sM} arah={-1} gamis="#3F6A6A" kain="#D8CDB8" kepala="peci" pose={poseM} />
        <Kantong x={tM[0]} y={tM[1] + 6} f={f} skala={0.9} />
        <g transform={`translate(${-cam * 1.7} 0)`}>
          <g style={{filter: 'blur(7px)'}}>
            <rect x={-70} y={0} width={110} height={H} fill="#1D130C" />
            <rect x={-70} y={0} width={36} height={H} fill="rgba(255,220,160,0.18)" />
          </g>
        </g>
        <Debu f={f} warna="#FFD98A" jumlah={26} />
      </KameraDunia>
    </svg>
  );
};

/* ------------------------------------------------------------------ TEKS */

const BARIS = [
  {mulai: 0, selesai: 3.36, lama: 3.29, isi: 'Ia menitipkannya kepada seorang laki-laki di *masjid.*'},
  {mulai: 3.36, selesai: 8.38, lama: 4.44, isi: 'Lalu aku datang, *mengambilnya*, dan membawanya kepada ayahku.'},
  {mulai: 8.38, selesai: 12.96, lama: 4.5, isi: 'Ayahku berkata: "Demi Allah, bukan *kamu* yang aku maksud."'},
];

export const Subtitle: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const b = BARIS.find((x) => t >= x.mulai && t < x.selesai);
  if (!b) return null;
  const bagian = b.isi.split('*');
  const kata: {k: string; emas: boolean}[] = [];
  bagian.forEach((p, i) => {
    const t2 = p.split(' ');
    t2.forEach((k, j) => {
      if (!k) return;
      if (j === 0 && i > 0 && i % 2 === 0 && !p.startsWith(' ') && kata.length) kata[kata.length - 1].k += k;
      else kata.push({k, emas: i % 2 === 1});
    });
  });
  const masuk = interpolate(t, [b.mulai, b.mulai + 0.18], [0, 1], clamp);
  const keluar = interpolate(t, [b.selesai - 0.12, b.selesai], [1, 0], clamp);
  return (
    <div style={{position: 'absolute', left: 70, right: 70, top: 1560, display: 'flex', justifyContent: 'center', opacity: masuk * keluar}}>
      <div
        style={{
          display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '4px 14px', padding: '22px 36px', borderRadius: 34,
          background: 'rgba(24,16,10,0.62)', fontFamily: SERIF_FONT, fontSize: 56, fontWeight: 700, lineHeight: 1.3, color: '#FBF3E2',
          boxShadow: '0 12px 40px rgba(0,0,0,0.25)',
        }}
      >
        {kata.map((w, i) => {
          const muncul = b.mulai + (i / kata.length) * b.lama * 0.92;
          const o = interpolate(t, [muncul - 0.05, muncul + 0.18], [0.22, 1], clamp);
          return (
            <span key={i} style={{opacity: o, color: w.emas ? EMAS : '#FBF3E2', display: 'inline-block'}}>
              {w.k}
            </span>
          );
        })}
      </div>
    </div>
  );
};

export const Akun: React.FC = () => (
  <div style={{position: 'absolute', right: 56, top: 70, display: 'flex', alignItems: 'center', gap: 14, fontFamily: SERIF_FONT, color: '#fff', fontSize: 32, textShadow: '0 2px 12px rgba(0,0,0,0.55)'}}>
    <Img src={staticFile('brand/logo-santri-langit-2.jpg')} style={{width: 58, height: 58, borderRadius: '50%', objectFit: 'cover', border: '2px solid rgba(255,255,255,0.8)'}} />
    santri_langit.id
  </div>
);

/* ------------------------------------------------------------------ KOMPOSISI */

const LAMA = [101, 151, 137];
const MULAI = [0, 101, 252];
const FADE = 9;

export const UjiKarakter: React.FC = () => {
  const frame = useCurrentFrame();
  const redup = interpolate(frame, [370, 389], [1, 0.0], clamp);
  return (
    <AbsoluteFill style={{background: '#1a100a'}}>
      <Audio src={staticFile('narasi/hadist-40-elevenlabs/narasi-lengkap.mp3')} trimBefore={460} trimAfter={460 + 389} />
      {[Adegan1, Adegan2, Adegan3].map((A, i) => (
        <Sequence key={i} from={MULAI[i]} durationInFrames={LAMA[i] + (i < 2 ? FADE : 0)} layout="none">
          <AbsoluteFill style={{opacity: i === 0 ? 1 : interpolate(frame - MULAI[i], [0, FADE], [0, 1], clamp)}}>
            <A />
          </AbsoluteFill>
        </Sequence>
      ))}
      <Kertas />
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 55%, rgba(20,8,0,0.45) 100%)'}} />
      <Akun />
      <Subtitle />
      <AbsoluteFill style={{background: '#1a100a', opacity: 1 - redup}} />
    </AbsoluteFill>
  );
};
