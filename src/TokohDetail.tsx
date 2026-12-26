import React from 'react';
import {interpolate} from 'remotion';
import {EMAS} from './UjiKarakter';

// Karakter "santri langit" dengan sudut pandang kontinu (yaw):
//   0° = depan, 45° = tiga perempat depan, 90° = samping (profil), 135° = tiga perempat belakang, 180° = belakang.
// "arah" (1 / -1) membalik kiri-kanan. Tanpa wajah (sesuai arahan ustadz); arah pandang terbaca dari sorban, jenggot, hidung, dan jubah.

const KULIT = '#C99468';
const KULIT_GELAP = '#A87650';
const RAMBUT = '#2A1D14';

const sm = (v: number, a: number, b: number) => Math.min(1, Math.max(0, (v - a) / (b - a)));

export type PoseY = {kanan: [number, number]; kiri: [number, number]; tunduk?: number; miring?: number};

export const TokohDetail: React.FC<{
  x: number;
  y: number;
  skala: number;
  arah: number;
  yaw: number;
  gamis: string;
  dalam?: string;
  kepala: 'sorban' | 'peci';
  kain?: string;
  jenggot?: boolean;
  pose: PoseY;
  jalan?: number;
  f: number;
  id: string;
}> = ({x, y, skala, arah, yaw, gamis, dalam = '#F1E6CF', kepala, kain = '#EFE4CC', jenggot, pose, jalan = 0, f, id}) => {
  const th = (yaw * Math.PI) / 180;
  const c = Math.cos(th);
  const sn = Math.abs(Math.sin(th));
  const ac = Math.abs(c);
  const bw = 0.56 + 0.44 * ac; // lebar badan
  const depan = sm(c, -0.15, 0.3);
  const belakang = sm(-c, 0.25, 0.85);

  // gerak tubuh yang halus: siklus langkah sinus (naik-turun 2x per langkah), pinggul goyang, bahu dan lengan mengayun berlawanan kaki,
  // kaki terangkat saat melangkah, badan condong ke arah jangkauan, kepala menstabilkan diri (tidak ikut terguncang).
  const fase = f / 8.4;
  const ayun = jalan * Math.sin(fase);
  const bob = jalan * (0.5 - 0.5 * Math.cos(2 * fase)) * 8;
  const goyangX = ayun * 3;
  const nafasGelombang = Math.sin(f / 26);
  const nafas = 1 + nafasGelombang * 0.006;
  const idleGoyang = Math.sin(f / 61) * 0.5 * (1 - Math.min(1, jalan));
  const langkah = ayun * (6 + 22 * sn);
  const angkat1 = jalan * Math.max(0, Math.sin(fase)) * 9;
  const angkat2 = jalan * Math.max(0, -Math.sin(fase)) * 9;
  const ayunKain = Math.sin(f / 19) * 2 + jalan * Math.sin(fase + 1.1) * 3;
  const tunduk = pose.tunduk ?? 0;
  const miring = pose.miring ?? 0;
  const jangkau = (pose.kanan[0] - 62) + Math.max(0, pose.kiri[0] + 60);
  const condong = jangkau * 0.035 + jalan * 1.6 * sn + idleGoyang;
  const miringJalan = ayun * 1.2 + condong;
  const kepalaStabil = -ayun * 0.9 + jalan * Math.sin(2 * fase) * 0.7 + jangkau * 0.012;
  // ayunan lengan saat berjalan (hanya lengan yang sedang santai)
  const lemasKanan = Math.max(0, 1 - Math.abs(pose.kanan[0] - 62) / 30) * jalan;
  const lemasKiri = Math.max(0, 1 - Math.abs(pose.kiri[0] + 60) / 30) * jalan;
  const kananAyun: [number, number] = [pose.kanan[0] + sn * 30 * -ayun * lemasKanan, pose.kanan[1] - ac * 6 * Math.abs(ayun) * lemasKanan];
  const kiriAyun: [number, number] = [pose.kiri[0] + sn * 30 * ayun * lemasKiri, pose.kiri[1] - ac * 6 * Math.abs(ayun) * lemasKiri];

  const sx = 46 * bw;
  const faceRx = 41 * (0.8 + 0.2 * ac);
  const kepalaGeser = sn * 12;
  const sorbanRx = 56 * (0.9 + 0.1 * ac) + 2 * belakang;
  const sorbanCy = -26 + 8 * belakang;
  const sorbanRy = 37 + 5 * belakang;
  const tailX = interpolate(yaw, [0, 45, 90, 135, 180], [34, 38, -46, -30, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const tailLen = 112 - 38 * depan;
  const hidungOp = sm(sn, 0.3, 0.9) * (1 - belakang);

  return (
    <g transform={`translate(${x} ${y - bob}) scale(${arah * skala} ${skala * nafas}) translate(${goyangX} 0) rotate(${miringJalan})`}>
      <defs>
        <linearGradient id={`sh-${id}`} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="rgba(255,238,205,0.30)" />
          <stop offset="0.45" stopColor="rgba(255,238,205,0)" />
          <stop offset="1" stopColor="rgba(10,5,0,0.34)" />
        </linearGradient>
        <radialGradient id={`kp-${id}`} cx="0.36" cy="0.3" r="0.85">
          <stop offset="0" stopColor="#E8B98A" />
          <stop offset="0.55" stopColor="#C99468" />
          <stop offset="1" stopColor="#9C6A46" />
        </radialGradient>
        <linearGradient id={`sv-${id}`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="rgba(255,240,210,0.14)" />
          <stop offset="0.55" stopColor="rgba(255,240,210,0)" />
          <stop offset="1" stopColor="rgba(25,12,0,0.34)" />
        </linearGradient>
        <linearGradient id={`cy-${id}`} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="rgba(0,0,0,0.34)" />
          <stop offset="0.2" stopColor="rgba(0,0,0,0)" />
          <stop offset="0.6" stopColor="rgba(255,240,210,0.12)" />
          <stop offset="1" stopColor="rgba(0,0,0,0.40)" />
        </linearGradient>
        <radialGradient id={`sb-${id}`} cx="0.4" cy="0.3" r="0.8">
          <stop offset="0" stopColor="rgba(255,255,255,0.35)" />
          <stop offset="0.6" stopColor="rgba(255,255,255,0)" />
          <stop offset="1" stopColor="rgba(70,40,10,0.35)" />
        </radialGradient>
      </defs>

      <ellipse cx={6 + sn * 10} cy={4} rx={70 + 24 * ac} ry={16} fill="#2A1608" opacity={0.28} />

      {/* sandal: samping = langkah maju-mundur, depan = bergantian kecil */}
      {[[-26 * bw + langkah, angkat1], [28 * bw - langkah, angkat2]].map(([sx0, ang], i) => (
        <g key={i} transform={`translate(${sx0} ${-3 - ang})`}>
          <ellipse cx={0} cy={2} rx={23 + 4 * sn} ry={9} fill="#3A2412" />
          <ellipse cx={0} cy={-1} rx={22 + 4 * sn} ry={8.5} fill="#7A5230" />
          <ellipse cx={-4} cy={-4} rx={12} ry={4} fill="rgba(255,226,170,0.35)" />
          <path d={`M -10 -6 Q 0 -16 10 -6`} stroke="#4B2F18" strokeWidth={4} fill="none" strokeLinecap="round" />
          <ellipse cx={4 + 4 * sn} cy={-8} rx={10} ry={7} fill={KULIT} />
          <ellipse cx={2 + 4 * sn} cy={-10} rx={6} ry={3} fill="rgba(255,226,180,0.4)" />
        </g>
      ))}

      <g transform={`skewX(${ayunKain * 0.35})`}>
        <LenganD sx={-sx} sy={-238 + nafasGelombang * 1.2} tujuan={kiriAyun} warna={gamis} belakang />

        {/* badan */}
        <g transform={`scale(${bw} 1)`}>
          <path d="M -50 -246 Q -58 -120 -80 -6 Q 0 10 80 -6 Q 58 -120 50 -246 Q 0 -262 -50 -246 Z" fill={gamis} />
          <g transform={`translate(${sn * 30} 0)`} opacity={depan}>
            <path d="M -20 -250 Q -24 -120 -34 -4 Q 0 6 34 -4 Q 24 -120 20 -250 Z" fill={dalam} />
            <path d="M -20 -250 Q -24 -120 -34 -4 M 20 -250 Q 24 -120 34 -4" stroke={EMAS} strokeWidth={3.5 / bw} fill="none" opacity={0.85} />
          </g>
          <g opacity={belakang}>
            <path d="M 0 -252 Q 3 -120 0 -6" stroke="rgba(0,0,0,0.22)" strokeWidth={6} fill="none" />
            <path d="M -34 -246 Q 0 -218 34 -246" stroke={EMAS} strokeWidth={3.5} fill="none" opacity={0.8} />
          </g>
          <path d="M -42 -196 Q -48 -110 -62 -24 M 40 -206 Q 48 -110 64 -22 M -6 -110 Q -8 -56 -12 -10" stroke="rgba(0,0,0,0.14)" strokeWidth={6} strokeLinecap="round" fill="none" />
          <path d="M -80 -6 Q 0 10 80 -6" stroke="rgba(0,0,0,0.24)" strokeWidth={9} fill="none" />
          <path d="M -50 -246 Q -58 -120 -80 -6 Q 0 10 80 -6 Q 58 -120 50 -246 Q 0 -262 -50 -246 Z" fill={`url(#sh-${id})`} />
          <path d="M -50 -246 Q -58 -120 -80 -6 Q 0 10 80 -6 Q 58 -120 50 -246 Q 0 -262 -50 -246 Z" fill={`url(#cy-${id})`} />
          <path d="M -50 -246 Q -58 -120 -80 -6 Q 0 10 80 -6 Q 58 -120 50 -246 Q 0 -262 -50 -246 Z" fill={`url(#sv-${id})`} />
          <path d="M -30 -226 Q -36 -120 -46 -20 M 22 -232 Q 30 -120 40 -16 M 4 -190 Q 6 -100 2 -14" stroke="rgba(255,236,200,0.20)" strokeWidth={5} strokeLinecap="round" fill="none" />
          <path d="M -24 -200 Q -20 -150 -30 -90 M 28 -210 Q 24 -150 32 -86" stroke="rgba(0,0,0,0.12)" strokeWidth={3} strokeLinecap="round" fill="none" />
          <path d="M -72 -22 Q 0 -8 72 -22" stroke={EMAS} strokeWidth={3} fill="none" opacity={0.75} />
          <path d="M -58 -246 Q 0 -216 58 -246" stroke="rgba(0,0,0,0.3)" strokeWidth={7} fill="none" />
          <path d="M -50 -246 Q -58 -120 -80 -6" stroke="rgba(255,226,170,0.6)" strokeWidth={4 / bw} fill="none" strokeLinecap="round" />
          <g opacity={1 - belakang * 0.4}>
            <path d="M -50 -154 Q 0 -140 50 -154 L 50 -138 Q 0 -124 -50 -138 Z" fill="#B88A4A" />
            <path d="M -50 -154 Q 0 -140 50 -154" stroke="rgba(255,230,170,0.6)" strokeWidth={2.5} fill="none" />
            <path d="M -50 -138 Q 0 -124 50 -138" stroke="rgba(60,30,0,0.4)" strokeWidth={2.5} fill="none" />
            <g transform={`translate(${14 + sn * 20} -134)`}>
              <path d="M 0 0 Q -10 28 -14 58 L 4 56 Q 8 28 8 0 Z" fill="#B88A4A" />
              <path d="M 0 0 Q -10 28 -14 58" stroke="rgba(60,30,0,0.35)" strokeWidth={2.5} fill="none" />
            </g>
          </g>
        </g>

        <path d="M -16 -270 L 16 -270 L 14 -240 L -14 -240 Z" fill={KULIT_GELAP} />
        <path d="M -16 -262 Q 0 -246 16 -262 L 14 -240 L -14 -240 Z" fill="rgba(30,10,0,0.28)" opacity={1 - belakang * 0.5} />
        <path d="M -22 -246 Q 0 -222 22 -246" stroke={EMAS} strokeWidth={3} fill="none" opacity={0.8 * depan} />

        {/* kepala */}
        <g transform={`translate(${tunduk * 0.9} ${tunduk * 0.7}) rotate(${tunduk + miring + kepalaStabil} 0 -262)`}>
          <g transform={`translate(${kepalaGeser} -300)`}>
            {/* telinga */}
            <ellipse cx={-41 * ac - 3 * sn} cy={6} rx={7} ry={12} fill={KULIT_GELAP} />
            <ellipse cx={-41 * ac - 3 * sn + 1} cy={6} rx={3.5} ry={7} fill="rgba(60,20,0,0.35)" />
            {ac > 0.25 && <ellipse cx={41 * ac - 3 * sn} cy={6} rx={7} ry={12} fill={KULIT_GELAP} />}
            {/* wajah (tanpa fitur) */}
            <ellipse cx={0} cy={0} rx={faceRx} ry={47} fill={`url(#kp-${id})`} />
            <ellipse cx={0} cy={22} rx={faceRx * 0.9} ry={24} fill="rgba(70,30,0,0.14)" />
            <ellipse cx={-faceRx * 0.3} cy={-12} rx={faceRx * 0.36} ry={14} fill="rgba(255,236,205,0.22)" />
            <path d={`M ${-faceRx * 0.55} -16 Q ${-faceRx * 0.2} -24 ${faceRx * 0.1} -17`} stroke="rgba(60,30,10,0.16)" strokeWidth={4} fill="none" strokeLinecap="round" opacity={1 - belakang} />
            <ellipse cx={faceRx * 0.62} cy={20} rx={8} ry={5} fill="rgba(210,110,90,0.12)" opacity={1 - belakang} />
            {/* hidung profil */}
            <path d={`M ${faceRx - 4} -6 Q ${faceRx + 14 * sn} 6 ${faceRx - 2} 14 Z`} fill="#D6A57B" opacity={hidungOp} />
            {/* rambut/tengkuk dari belakang */}
            <ellipse cx={-sn * 16} cy={0} rx={faceRx} ry={47} fill={RAMBUT} opacity={belakang} />
            <ellipse cx={0} cy={34} rx={26} ry={14} fill={KULIT_GELAP} opacity={belakang} />
            {/* jenggot */}
            {jenggot && (
              <path
                d={`M ${-36 * (0.7 + 0.3 * ac) + sn * 16} 4 Q ${-38 * (0.7 + 0.3 * ac) + sn * 16} 54 ${sn * 16} 62 Q ${38 * (0.7 + 0.3 * ac) + sn * 16} 54 ${36 * (0.7 + 0.3 * ac) + sn * 16} 4 Q ${22 * (0.7 + 0.3 * ac) + sn * 16} 32 ${sn * 16} 32 Q ${-22 * (0.7 + 0.3 * ac) + sn * 16} 32 ${-36 * (0.7 + 0.3 * ac) + sn * 16} 4 Z`}
                fill="#2E221A"
                opacity={1 - belakang}
              />
            )}
            {kepala === 'sorban' ? (
              <g>
                <ellipse cx={-sn * 4} cy={sorbanCy} rx={sorbanRx} ry={sorbanRy} fill={kain} />
                <ellipse cx={-sn * 4} cy={sorbanCy} rx={sorbanRx} ry={sorbanRy} fill={`url(#sb-${id})`} />
                <path d={`M ${-sorbanRx + 4} ${sorbanCy + 14} Q 0 ${sorbanCy + 30} ${sorbanRx - 4} ${sorbanCy + 14}`} stroke="rgba(60,30,0,0.3)" strokeWidth={6} fill="none" />
                <path d={`M -40 ${sorbanCy + 20} Q 0 ${sorbanCy - 8} 44 ${sorbanCy + 22}`} stroke="rgba(255,255,255,0.28)" strokeWidth={4} fill="none" />
                <path d={`M -30 ${sorbanCy - 30} Q 10 ${sorbanCy - 46} 40 ${sorbanCy - 22}`} stroke="rgba(90,60,30,0.2)" strokeWidth={4} fill="none" />
                <path d={`M -52 ${sorbanCy + 8} Q 0 ${sorbanCy - 26} 52 ${sorbanCy + 8} M -54 ${sorbanCy - 4} Q 0 ${sorbanCy - 40} 54 ${sorbanCy - 4} M -44 ${sorbanCy - 18} Q 0 ${sorbanCy - 44} 44 ${sorbanCy - 18}`} stroke="rgba(90,60,30,0.18)" strokeWidth={5} fill="none" />
                <path d={`M -46 ${sorbanCy - 14} Q -10 ${sorbanCy - 38} 30 ${sorbanCy - 30}`} stroke="rgba(255,255,255,0.55)" strokeWidth={6} strokeLinecap="round" fill="none" />
                <g transform={`rotate(${ayunKain * 2.2} ${tailX} 0)`}>
                  <path d={`M ${tailX - 15} -6 Q ${tailX - 22} 46 ${tailX - 14} ${tailLen} L ${tailX + 14} ${tailLen} Q ${tailX + 22} 46 ${tailX + 15} -6 Z`} fill={kain} />
                  <path d={`M ${tailX - 15} -6 Q ${tailX - 22} 46 ${tailX - 14} ${tailLen} L ${tailX + 14} ${tailLen} Q ${tailX + 22} 46 ${tailX + 15} -6 Z`} fill="rgba(90,60,30,0.15)" />
                  <path d={`M ${tailX - 4} -2 Q ${tailX - 8} 50 ${tailX - 2} ${tailLen - 4}`} stroke="rgba(90,60,30,0.25)" strokeWidth={3} fill="none" />
                  <path d={`M ${tailX + 8} 0 Q ${tailX + 12} 50 ${tailX + 8} ${tailLen - 6}`} stroke="rgba(255,255,255,0.3)" strokeWidth={3} fill="none" />
                </g>
              </g>
            ) : (
              <g transform={`translate(${-sn * 4} 0)`}>
                <path d={`M -43 ${-20 + 32 * belakang} Q -43 -66 0 -70 Q 43 -66 43 ${-20 + 32 * belakang} Q 0 ${-34 + 28 * belakang} -43 ${-20 + 32 * belakang} Z`} fill="#22222D" />
                <path d={`M -43 ${-20 + 32 * belakang} Q 0 ${-34 + 28 * belakang} 43 ${-20 + 32 * belakang}`} stroke="#C9A24A" strokeWidth={4} fill="none" />
                <path d="M -30 -50 Q -8 -66 14 -62" stroke="rgba(255,255,255,0.28)" strokeWidth={5} strokeLinecap="round" fill="none" />
                <path d="M -40 -30 Q 0 -44 40 -30" stroke="rgba(0,0,0,0.3)" strokeWidth={4} fill="none" />
              </g>
            )}
          </g>
        </g>

        <LenganD sx={sx} sy={-238 + nafasGelombang * 1.2} tujuan={kananAyun} warna={gamis} />
      </g>
    </g>
  );
};


type Titik = [number, number];

// Lengan berlengan lebar (jubah), siku, manset emas, dan tangan dengan jari.
const LenganD: React.FC<{sx: number; sy: number; tujuan: Titik; warna: string; belakang?: boolean}> = ({sx, sy, tujuan, warna, belakang}) => {
  const [hx, hy] = tujuan;
  const arahX = hx > sx ? 1 : -1;
  const mx = (sx + hx) / 2 + arahX * 16;
  const my = (sy + hy) / 2 + 26;
  const sudut = (Math.atan2(hy - my, hx - mx) * 180) / Math.PI;
  const gelap = belakang ? 'rgba(0,0,0,0.26)' : 'rgba(0,0,0,0.08)';
  return (
    <g>
      <path d={`M ${sx} ${sy} Q ${mx} ${my} ${hx} ${hy}`} stroke={warna} strokeWidth={42} strokeLinecap="round" fill="none" />
      <path d={`M ${sx} ${sy} Q ${mx} ${my} ${hx} ${hy}`} stroke={gelap} strokeWidth={42} strokeLinecap="round" fill="none" />
      <path d={`M ${mx} ${my} Q ${(mx + hx) / 2} ${(my + hy) / 2 + 4} ${hx} ${hy}`} stroke={warna} strokeWidth={36} strokeLinecap="round" fill="none" />
      <path d={`M ${sx + 8 * arahX} ${sy + 8} Q ${mx + 8 * arahX} ${my + 10} ${hx + 8 * arahX} ${hy + 6}`} stroke="rgba(0,0,0,0.22)" strokeWidth={9} strokeLinecap="round" fill="none" />
      <path d={`M ${sx - 7 * arahX} ${sy - 6} Q ${mx - 8 * arahX} ${my - 10} ${hx - 8 * arahX} ${hy - 7}`} stroke="rgba(255,236,200,0.34)" strokeWidth={6} strokeLinecap="round" fill="none" />
      <path d={`M ${mx - 10} ${my - 4} Q ${mx} ${my + 6} ${mx + 12} ${my - 2}`} stroke="rgba(0,0,0,0.2)" strokeWidth={4} strokeLinecap="round" fill="none" />
      {/* manset */}
      <g transform={`translate(${hx} ${hy}) rotate(${sudut - 90})`}>
        <rect x={-20} y={-8} width={40} height={16} rx={7} fill={warna} />
        <rect x={-20} y={-8} width={40} height={16} rx={7} fill="rgba(0,0,0,0.1)" />
        <rect x={-20} y={-6} width={40} height={4} fill={EMAS} opacity={0.9} />
        <rect x={-20} y={2} width={40} height={2.5} fill="rgba(60,30,0,0.35)" />
      </g>
      {/* tangan: telapak, empat jari, ibu jari */}
      <g transform={`translate(${hx} ${hy}) rotate(${sudut - 90})`}>
        <path d="M -12 6 Q -14 24 -9 30 L 9 30 Q 14 24 12 6 Z" fill={KULIT} />
        <path d="M -12 8 Q -14 24 -9 30 L -3 30 Q -6 20 -6 8 Z" fill="rgba(255,226,180,0.3)" />
        <path d="M 12 8 Q 14 24 9 30 L 4 30 Q 8 20 8 8 Z" fill="rgba(70,30,0,0.22)" />
        {[-9, -3, 3, 9].map((fx, i) => (
          <g key={i}>
            <rect x={fx - 3} y={26 + Math.abs(fx) * 0.15} width={6.2} height={17 - Math.abs(fx) * 0.35} rx={3.1} fill={KULIT} />
            <rect x={fx - 3} y={26 + Math.abs(fx) * 0.15} width={2.2} height={17 - Math.abs(fx) * 0.35} rx={1.1} fill="rgba(255,226,180,0.3)" />
          </g>
        ))}
        <path d={`M ${arahX > 0 ? -11 : 11} 12 Q ${arahX > 0 ? -22 : 22} 26 ${arahX > 0 ? -16 : 16} 36`} stroke={KULIT} strokeWidth={7} strokeLinecap="round" fill="none" />
        <path d="M -12 28 Q 0 34 12 28" stroke="rgba(70,30,0,0.2)" strokeWidth={2} fill="none" />
      </g>
    </g>
  );
};
