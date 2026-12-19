// PERCOBAAN SAJA (belum dipakai di video): cahaya berbentuk sosok tertutup sinar.
// Menunggu keputusan ustadz. Tanpa wajah, tanpa rincian tubuh.
import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {H, HORIZON, Langit, Tanah, Tokoh, W, MasjidSederhana} from './ilustrasi';

export const CahayaSosok: React.FC<{x: number; samar: number}> = ({x, samar}) => {
  const f = useCurrentFrame();
  const d = 1 + Math.sin(f / 12) * 0.03;
  const y = HORIZON + 150;
  return (
    <g>
      <defs>
        <radialGradient id="nurSosok" cx="0.5" cy="0.45" r="0.5">
          <stop offset="0" stopColor="#FFF1C8" stopOpacity={samar > 15 ? 0.55 : 0.75} />
          <stop offset="0.3" stopColor="#FFE7A8" stopOpacity={0.5} />
          <stop offset="1" stopColor="#FFE7A3" stopOpacity={0} />
        </radialGradient>
        <filter id="kabur" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation={samar} />
        </filter>
      </defs>
      {/* sinar memancar */}
      <g opacity={0.13}>
        {Array.from({length: 14}).map((_, j) => {
          const a = (j / 14) * Math.PI * 2 + f / 300;
          const b = a + 0.12;
          return <path key={j} d={`M ${x} ${y - 200} L ${x + Math.cos(a) * 900} ${y - 200 + Math.sin(a) * 900} L ${x + Math.cos(b) * 900} ${y - 200 + Math.sin(b) * 900} Z`} fill="#FFF3C4" />;
        })}
      </g>
      <ellipse cx={x} cy={y - 190} rx={330 * d} ry={430 * d} fill="url(#nurSosok)" />
      {/* bentuk sosok berjubah, seluruhnya putih bercahaya & dikaburkan */}
      <g filter="url(#kabur)" opacity={0.9}>
        <path d={`M ${x - 70} ${y} L ${x - 52} ${y - 250} Q ${x} ${y - 290} ${x + 52} ${y - 250} L ${x + 70} ${y} Z`} fill="#FFFFFF" />
        <ellipse cx={x} cy={y - 300} rx={36} ry={42} fill="#FFFFFF" />
      </g>
      <ellipse cx={x} cy={y - 190} rx={150 * d} ry={260 * d} fill="#FFFDF2" opacity={samar > 15 ? 0.3 : 0.15} />
    </g>
  );
};

export const UjiCahaya: React.FC<{varian: 'cahaya' | 'sosok_samar' | 'sosok_jelas'}> = ({varian}) => (
  <AbsoluteFill>
    <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H}>
      <Langit suasana="senja" />
      <Tanah suasana="senja" />
      <MasjidSederhana />
      <rect x={0} y={0} width={W} height={H} fill="#2A1A10" opacity={0.25} />
      <Tokoh x={220} warna="#2F6F6A" />
      <Tokoh x={860} warna="#6A4C8C" />
      {varian === 'cahaya' ? (
        <ellipse cx={540} cy={HORIZON - 40} rx={260} ry={360} fill="#FFF4D2" opacity={0.7} filter="blur(40px)" style={{filter: 'blur(40px)'}} />
      ) : (
        <CahayaSosok x={540} samar={varian === 'sosok_samar' ? 22 : 9} />
      )}
    </svg>
  </AbsoluteFill>
);
