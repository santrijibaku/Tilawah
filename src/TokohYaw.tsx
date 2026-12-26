import React from 'react';
import {interpolate} from 'remotion';
import {EMAS, Lengan} from './UjiKarakter';

// Karakter "santri langit" dengan sudut pandang kontinu (yaw):
//   0° = depan, 45° = tiga perempat depan, 90° = samping (profil), 135° = tiga perempat belakang, 180° = belakang.
// "arah" (1 / -1) membalik kiri-kanan. Tanpa wajah (sesuai arahan ustadz); arah pandang terbaca dari sorban, jenggot, hidung, dan jubah.

const KULIT = '#C99468';
const KULIT_GELAP = '#A87650';
const RAMBUT = '#2A1D14';

const sm = (v: number, a: number, b: number) => Math.min(1, Math.max(0, (v - a) / (b - a)));

export type PoseY = {kanan: [number, number]; kiri: [number, number]; tunduk?: number; miring?: number};

export const TokohYaw: React.FC<{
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
        <radialGradient id={`kp-${id}`} cx="0.38" cy="0.35" r="0.8">
          <stop offset="0" stopColor="#DCA878" />
          <stop offset="1" stopColor="#B27F57" />
        </radialGradient>
      </defs>

      <ellipse cx={6 + sn * 10} cy={4} rx={70 + 24 * ac} ry={16} fill="#2A1608" opacity={0.28} />

      {/* sandal: samping = langkah maju-mundur, depan = bergantian kecil */}
      <ellipse cx={-26 * bw + langkah} cy={-3 - angkat1} rx={22 + 4 * sn} ry={9} fill="#5B3B22" />
      <ellipse cx={28 * bw - langkah} cy={-3 - angkat2} rx={22 + 4 * sn} ry={9} fill="#5B3B22" />

      <g transform={`skewX(${ayunKain * 0.35})`}>
        <Lengan sx={-sx} sy={-238 + nafasGelombang * 1.2} tujuan={kiriAyun} warna={gamis} belakang />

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
          <path d="M -50 -246 Q -58 -120 -80 -6" stroke="rgba(255,226,170,0.6)" strokeWidth={4 / bw} fill="none" strokeLinecap="round" />
          <rect x={-36} y={-150} width={72} height={11} rx={5} fill="#B88A4A" opacity={0.9} />
        </g>

        <path d="M -15 -266 L 15 -266 L 13 -240 L -13 -240 Z" fill={KULIT_GELAP} />

        {/* kepala */}
        <g transform={`translate(${tunduk * 0.9} ${tunduk * 0.7}) rotate(${tunduk + miring + kepalaStabil} 0 -262)`}>
          <g transform={`translate(${kepalaGeser} -300)`}>
            {/* telinga */}
            <ellipse cx={-41 * ac - 3 * sn} cy={6} rx={7} ry={12} fill={KULIT_GELAP} />
            {ac > 0.25 && <ellipse cx={41 * ac - 3 * sn} cy={6} rx={7} ry={12} fill={KULIT_GELAP} />}
            {/* wajah (tanpa fitur) */}
            <ellipse cx={0} cy={0} rx={faceRx} ry={47} fill={`url(#kp-${id})`} />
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
                <path d={`M -52 ${sorbanCy + 8} Q 0 ${sorbanCy - 26} 52 ${sorbanCy + 8} M -54 ${sorbanCy - 4} Q 0 ${sorbanCy - 40} 54 ${sorbanCy - 4} M -44 ${sorbanCy - 18} Q 0 ${sorbanCy - 44} 44 ${sorbanCy - 18}`} stroke="rgba(90,60,30,0.18)" strokeWidth={5} fill="none" />
                <path d={`M -46 ${sorbanCy - 14} Q -10 ${sorbanCy - 38} 30 ${sorbanCy - 30}`} stroke="rgba(255,255,255,0.55)" strokeWidth={6} strokeLinecap="round" fill="none" />
                <g transform={`rotate(${ayunKain * 2.2} ${tailX} 0)`}>
                  <path d={`M ${tailX - 15} -6 Q ${tailX - 22} 46 ${tailX - 14} ${tailLen} L ${tailX + 14} ${tailLen} Q ${tailX + 22} 46 ${tailX + 15} -6 Z`} fill={kain} />
                  <path d={`M ${tailX - 15} -6 Q ${tailX - 22} 46 ${tailX - 14} ${tailLen} L ${tailX + 14} ${tailLen} Q ${tailX + 22} 46 ${tailX + 15} -6 Z`} fill="rgba(90,60,30,0.15)" />
                </g>
              </g>
            ) : (
              <g transform={`translate(${-sn * 4} 0)`}>
                <path d={`M -43 ${-20 + 32 * belakang} Q -43 -66 0 -70 Q 43 -66 43 ${-20 + 32 * belakang} Q 0 ${-34 + 28 * belakang} -43 ${-20 + 32 * belakang} Z`} fill="#22222D" />
                <path d={`M -43 ${-20 + 32 * belakang} Q 0 ${-34 + 28 * belakang} 43 ${-20 + 32 * belakang}`} stroke="#C9A24A" strokeWidth={4} fill="none" />
                <path d="M -30 -50 Q -8 -66 14 -62" stroke="rgba(255,255,255,0.2)" strokeWidth={5} strokeLinecap="round" fill="none" />
              </g>
            )}
          </g>
        </g>

        <Lengan sx={sx} sy={-238 + nafasGelombang * 1.2} tujuan={kananAyun} warna={gamis} />
      </g>
    </g>
  );
};
