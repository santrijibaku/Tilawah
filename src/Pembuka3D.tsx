import React from 'react';
import {AbsoluteFill, Img, interpolate, OffthreadVideo, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {SERIF_FONT, loadFonts} from './fonts';
import {Badge, LogoLangit, Merek} from './HadistShorts';
import umum from '../public/tokoh/pembuka-3d.json';
import v36 from '../public/tokoh/pembuka-36.json';
import v39 from '../public/tokoh/pembuka-39.json';
import v40 from '../public/tokoh/pembuka-40.json';
import v41 from '../public/tokoh/pembuka-41.json';

type Data = {klip: {file: string; lama: number}[]; akhir?: string; kata: {t: string; m: number; s: number}[]; kalimat: number[][]};
// varian: pembuka umum, atau peci rajut dengan kalimat khusus untuk video tertentu
const VARIAN: Record<string, Data> = {umum, '36': v36, '39': v39, '40': v40, '41': v41};
export type Pembuka3DProps = {varian?: string};
const data = (v?: string): Data => VARIAN[v ?? 'umum'] ?? umum;
const SISA_KARTU = 44; // frame setelah tokoh ke-2 selesai bicara (kartu judul)
export const durasiPembuka3D = (v?: string) => {
  const k = data(v).klip;
  return Math.round(k[0].lama * 30) + Math.round(k[1].lama * 30) + SISA_KARTU - 1;
};

loadFonts();
const EMAS = '#F2C46D';
const KRIM = '#FBF3E2';
export const DURASI_PEMBUKA_3D = 300;

const Subtitle: React.FC<{teks: Data}> = ({teks}) => {
  const LAMA_KLIP = teks.klip.reduce((a, k) => a + k.lama, 0);
  const f = useCurrentFrame();
  const t = f / 30;
  const kal = teks.kalimat.find(([a, b]) => t >= teks.kata[a].m - 0.15 && t <= (teks.kata[b + 1]?.m ?? LAMA_KLIP + 0.3) - 0.05);
  if (!kal) return null;
  const kata = teks.kata.slice(kal[0], kal[1] + 1);
  return (
    <div style={{position: 'absolute', left: 70, right: 70, bottom: 330, textAlign: 'center'}}>
      <div style={{display: 'inline-block', background: '#1C1A22CC', borderRadius: 26, padding: '18px 30px',
        fontFamily: SERIF_FONT, fontWeight: 700, fontSize: 52, lineHeight: 1.3, color: '#FFFFFF'}}>
        {kata.map((k, i) => (
          <span key={i} style={{color: t >= k.m ? (t <= k.s + 0.1 ? EMAS : '#FFFFFF') : '#FFFFFF77'}}>{k.t} </span>
        ))}
      </div>
    </div>
  );
};

const KartuAkhir: React.FC = () => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const s = spring({frame: f, fps, config: {damping: 14}});
  const o = interpolate(f, [0, 8], [0, 1], {extrapolateRight: 'clamp'});
  return (
    <AbsoluteFill style={{background: `rgba(16,14,24,${0.55 * o})`, alignItems: 'center', justifyContent: 'center'}}>
      <div style={{transform: `scale(${0.85 + 0.15 * s})`, opacity: o, background: KRIM, borderRadius: 36,
        padding: '50px 60px', width: 820, textAlign: 'center', boxShadow: '0 20px 60px #0008'}}>
        <LogoLangit ukuran={150} />
        <div style={{fontFamily: SERIF_FONT, fontWeight: 700, fontSize: 30, letterSpacing: 4, color: '#8A6A3E', marginTop: 26}}>KISAH DALAM HADIST</div>
        <div style={{fontFamily: SERIF_FONT, fontWeight: 700, fontSize: 70, color: '#2F5D3A', marginTop: 10}}>Riyadhus Shalihin</div>
        <div style={{fontFamily: SERIF_FONT, fontStyle: 'italic', fontSize: 34, color: '#6B5236', marginTop: 10}}>karya Imam an-Nawawi</div>
      </div>
    </AbsoluteFill>
  );
};

export const Pembuka3D: React.FC<Pembuka3DProps> = ({varian}) => {
  const teks = data(varian);
  const KLIP = teks.klip;
  const fA = Math.round(KLIP[0].lama * 30);
  const fB = Math.round(KLIP[1].lama * 30);
  const akhir = fA + fB;
  const f = useCurrentFrame();
  // sedikit zoom pelan supaya potongan terasa hidup
  const zoom = (mulai: number) => 1 + 0.04 * Math.min(1, Math.max(0, (f - mulai) / 140));
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <Sequence durationInFrames={fA}>
        <OffthreadVideo src={staticFile(KLIP[0].file)} style={{width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${zoom(0)})`}} />
      </Sequence>
      <Sequence from={fA} durationInFrames={fB}>
        <OffthreadVideo src={staticFile(KLIP[1].file)} style={{width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${zoom(fA)})`}} />
      </Sequence>
      <Sequence from={akhir}>
        {/* frame terakhir asli klip ke-2 (Freeze pada OffthreadVideo mengambil pose yang salah) */}
        <Img src={staticFile(teks.akhir ?? 'tokoh/akhir-kanan.png')} style={{width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${zoom(fA)})`}} />
      </Sequence>
      <Sequence durationInFrames={akhir + 4}><Subtitle teks={teks} /></Sequence>
      <Badge isi="KISAH DALAM HADIST" />
      <Merek />
      <Sequence from={akhir - 6}><KartuAkhir /></Sequence>
    </AbsoluteFill>
  );
};
