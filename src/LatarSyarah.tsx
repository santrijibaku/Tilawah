import React from 'react';
import {useCurrentFrame} from 'remotion';

// Latar khusus video syarah: kitab terbuka di atas rehal, diterangi lentera (hijau sage). Safinah tetap memakai Latar biru.
const L = 1920, T = 1080, MEJA = 968;

const Halaman: React.FC<{arah: 1 | -1}> = ({arah: s}) => (
  <>
    <path d={`M 0 -62 C ${s * 60} -104 ${s * 160} -108 ${s * 232} -84 L ${s * 232} 38 C ${s * 160} 16 ${s * 66} 22 0 60 Z`} fill="#FFF3D6" stroke="#E3CE9E" strokeWidth={2} />
    <g fill="none" stroke="#8A6A3A" strokeWidth={5} strokeLinecap="round" opacity={0.7}>
      {[0, 1, 2, 3, 4].map((i) => <path key={i} d={`M ${s * 196} ${-62 + i * 22} C ${s * 140} ${-78 + i * 22} ${s * 70} ${-74 + i * 22} ${s * 22} ${-52 + i * 22}`} />)}
    </g>
  </>
);

export const LatarSyarah: React.FC<{total: number}> = ({total}) => {
  const f = useCurrentFrame();
  const maju = total ? Math.min(1, f / total) : 1; // total 0 = gambar diam (sampul)
  const p = ((f + 130) % 225) / 45; // satu lembar dibuka tiap 7,5 detik, selama 1,5 detik, dari kiri ke kanan
  const buka = p < 1 ? -Math.cos(Math.PI * p) : 0;
  const kedip = Math.sin(f / 3.9) * 0.5 + Math.sin(f / 7.3) * 0.5;
  return (
    <svg width={L} height={T} viewBox={`0 0 ${L} ${T}`} style={{position: 'absolute'}}>
      <defs>
        <linearGradient id="ls" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#4E6358" /><stop offset="0.55" stopColor="#5F7667" /><stop offset="1" stopColor="#839882" /></linearGradient>
        <radialGradient id="lc"><stop offset="0" stopColor="#FFE7A8" stopOpacity={0.85} /><stop offset="0.45" stopColor="#F2C46D" stopOpacity={0.3} /><stop offset="1" stopColor="#F2C46D" stopOpacity={0} /></radialGradient>
      </defs>
      <rect width={L} height={T} fill="url(#ls)" />
      <g fill="none" stroke="#F3E3BD" strokeWidth={2.4} opacity={0.13} transform={`translate(${Math.sin(f / 200) * 10} ${Math.cos(f / 170) * 12})`}>
        {Array.from({length: 54}, (_, i) => {
          const b = Math.floor(i / 9), x = (i % 9) * 240 + (b % 2) * 120, y = b * 200 + 40;
          return <g key={i}><rect x={x - 48} y={y - 48} width={96} height={96} /><rect x={x - 48} y={y - 48} width={96} height={96} transform={`rotate(45 ${x} ${y})`} /></g>;
        })}
      </g>
      {/* gelap di awal, lalu cahaya lentera meluas sampai penutup */}
      <rect width={L} height={T} fill="#1F2C25" opacity={0.18 * (1 - maju)} />
      <circle cx={1770} cy={MEJA - 70} r={420 + 330 * maju} fill="url(#lc)" opacity={0.7 + 0.08 * kedip} />
      {Array.from({length: 22}, (_, i) => {
        const h = (f * (0.7 + (i % 5) * 0.12) + i * 97) % 700;
        return <circle key={i} cx={((i * 397) % L) + Math.sin(f / 40 + i) * 16} cy={MEJA - h} r={2 + (i % 3)} fill="#F6D48A" opacity={0.6 * Math.sin((Math.PI * h) / 700)} />;
      })}
      <rect y={MEJA} width={L} height={T - MEJA} fill="#8E7355" /><rect y={MEJA} width={L} height={10} fill="#B79A74" />
      <path d={`M 0 ${MEJA + 44} H ${L} M 0 ${MEJA + 82} H ${L}`} stroke="#6E573F" strokeWidth={3} opacity={0.6} />
      <g transform={`translate(1560 ${MEJA - 62}) scale(0.5)`}>
        <path d="M -190 150 L 60 30 L 96 46 L -150 168 Z" fill="#8E5A2B" /><path d="M 190 150 L -60 30 L -96 46 L 150 168 Z" fill="#A9703A" />
        <path d="M 0 60 C -70 22 -170 18 -244 40 L -244 58 C -170 38 -70 44 0 82 C 70 44 170 38 244 58 L 244 40 C 170 18 70 22 0 60 Z" fill="#7A2F42" />
        <Halaman arah={-1} /><Halaman arah={1} />
        {p < 1 && <g transform={`skewY(${-13 * (1 - Math.abs(buka))}) scale(${Math.abs(buka) < 0.01 ? 0.01 : buka} 1)`}><Halaman arah={1} /></g>}
        <path d="M 0 -62 V 60" stroke="#D2B57E" strokeWidth={5} />
      </g>
      <g transform={`translate(1770 ${MEJA + 8}) scale(0.62)`}>
        <circle cx={0} cy={-70} r={190 + 14 * kedip} fill="url(#lc)" opacity={0.85} />
        <path d="M -22 -150 A 22 26 0 0 1 22 -150" fill="none" stroke="#E2B04A" strokeWidth={7} /><path d="M -34 -130 L -20 -152 H 20 L 34 -130 Z" fill="#C8922F" />
        <path d="M -44 -130 H 44 L 36 -10 H -36 Z" fill="#FFE9B0" stroke="#C8922F" strokeWidth={7} />
        <g transform={`translate(0 -30) rotate(${2.5 * Math.sin(f / 5.7)}) scale(1 ${1 + 0.1 * kedip}) translate(0 30)`}>
          <path d="M 0 -108 C 20 -78 20 -38 0 -30 C -20 -38 -20 -78 0 -108 Z" fill="#E8792B" /><path d="M 0 -78 C 9 -62 9 -42 0 -38 C -9 -42 -9 -62 0 -78 Z" fill="#FFF3D0" />
        </g>
        <rect x={-50} y={-12} width={100} height={16} rx={6} fill="#C8922F" />
      </g>
    </svg>
  );
};
