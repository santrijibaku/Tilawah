import React from 'react';
import {AbsoluteFill, interpolate} from 'remotion';

// Diambil dari kit-3d (Detail3D.tsx: Sapu) dan aturan kit-3d/SKILL.md:
// - transisi antarbidikan = sapuan garis cahaya emas tipis (14 frame),
// - bidikan berikutnya sudah ada di bawah sebelum sapuan dimulai,
// - satu gerak kamera pelan per bidikan, tanpa roll/tilt,
// - color grading ringan: saturate(1.06) contrast(1.05) + gradasi hangat soft-light + vinyet.

// Mode "halus" (gaya kit-3d) untuk video yang belum tayang.
export const ModeHalus = React.createContext(false);

export const SAPU = 14; // lama sapuan (frame)
export const SAPU_AWAL = 4; // sapuan dimulai 4 frame sebelum batas bidikan

// p = kemajuan sapuan 0..1; bidikan lama (children) terpotong dari kiri ke kanan oleh garis cahaya
export const Sapu: React.FC<{p: number; children: React.ReactNode}> = ({p, children}) => {
  if (p >= 1) return null;
  const e = p <= 0 ? 0 : p * p * (3 - 2 * p);
  const X = e * 100;
  return (
    <>
      <AbsoluteFill style={{clipPath: p > 0 ? `inset(0 0 0 ${X}%)` : undefined}}>{children}</AbsoluteFill>
      {p > 0 && (
        <>
          <div
            style={{
              position: 'absolute', top: 0, bottom: 0, left: `${X}%`, width: 170, pointerEvents: 'none',
              background: 'linear-gradient(90deg, rgba(255,226,150,0.5), rgba(255,226,150,0))',
              opacity: interpolate(p, [0, 0.2, 0.8, 1], [0, 1, 1, 0]),
            }}
          />
          <div
            style={{
              position: 'absolute', top: 0, bottom: 0, left: `${X}%`, width: 5, transform: 'translateX(-50%)', pointerEvents: 'none',
              background: 'linear-gradient(#FFF4D2,#F6D98F,#FFF4D2)', boxShadow: '0 0 28px 8px rgba(255,220,140,0.7)',
              opacity: interpolate(p, [0, 0.15, 0.85, 1], [0, 1, 1, 0]),
            }}
          />
        </>
      )}
    </>
  );
};

// kemajuan sapuan pada frame f untuk batas bidikan di frame b
export const kemajuanSapu = (f: number, b: number) => (f - (b - SAPU_AWAL)) / SAPU;

// lapisan warna akhir (di atas latar, di bawah teks)
export const GradasiHangat: React.FC = () => (
  <AbsoluteFill
    style={{
      pointerEvents: 'none', mixBlendMode: 'soft-light',
      background: 'linear-gradient(180deg, rgba(255,214,150,0.10) 0%, rgba(255,255,255,0) 45%, rgba(40,20,0,0.10) 100%)',
    }}
  />
);
export const FILTER_HALUS = 'saturate(1.06) contrast(1.05)';
