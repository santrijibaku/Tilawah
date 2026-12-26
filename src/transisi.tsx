import React from 'react';
import {AbsoluteFill} from 'remotion';

// Diambil dari kit-3d (Detail3D.tsx: Sapu) dan aturan kit-3d/SKILL.md:
// - transisi antarbidikan = lebur halus 14 frame (sapuan cahaya emas dihapus atas permintaan pemilik),
// - bidikan berikutnya sudah ada di bawah sebelum sapuan dimulai,
// - satu gerak kamera pelan per bidikan, tanpa roll/tilt,
// - color grading ringan: saturate(1.06) contrast(1.05) + gradasi hangat soft-light + vinyet.

// Mode "halus" (gaya kit-3d) untuk video yang belum tayang.
export const ModeHalus = React.createContext(false);

export const SAPU = 14; // lama sapuan (frame)
export const SAPU_AWAL = 4; // sapuan dimulai 4 frame sebelum batas bidikan

// p = kemajuan transisi 0..1. Dulu sapuan garis cahaya emas; atas permintaan pemilik (26 Des 2026)
// diganti LEBUR HALUS: bidikan lama memudar di atas bidikan baru (yang sudah ada di bawahnya). Tanpa garis cahaya.
export const Sapu: React.FC<{p: number; children: React.ReactNode}> = ({p, children}) => {
  if (p >= 1) return null;
  const e = p <= 0 ? 0 : p * p * (3 - 2 * p);
  return <AbsoluteFill style={{opacity: 1 - e}}>{children}</AbsoluteFill>;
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
