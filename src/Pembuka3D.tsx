import React from 'react';
import {AbsoluteFill, Freeze, interpolate, OffthreadVideo, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {SERIF_FONT, loadFonts} from './fonts';
import {Badge, LogoLangit, Merek} from './HadistShorts';
import teks from '../public/tokoh/pembuka-3d.json';

loadFonts();
const EMAS = '#F2C46D';
const KRIM = '#FBF3E2';
const KLIP = 'tokoh/pembuka-3d-mentah.mp4';
const LAMA_KLIP = 7.88;
export const DURASI_PEMBUKA_3D = 300;

const Subtitle: React.FC = () => {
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

export const Pembuka3D: React.FC = () => {
  const akhir = Math.round(LAMA_KLIP * 30);
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <Sequence durationInFrames={akhir}>
        <OffthreadVideo src={staticFile(KLIP)} style={{width: '100%', height: '100%', objectFit: 'cover'}} />
      </Sequence>
      <Sequence from={akhir}>
        <Freeze frame={akhir - 2}>
          <OffthreadVideo src={staticFile(KLIP)} muted style={{width: '100%', height: '100%', objectFit: 'cover'}} />
        </Freeze>
      </Sequence>
      <Sequence durationInFrames={akhir + 6}><Subtitle /></Sequence>
      <Badge isi="KISAH DALAM HADIST" />
      <Merek />
      <Sequence from={akhir - 6}><KartuAkhir /></Sequence>
    </AbsoluteFill>
  );
};
