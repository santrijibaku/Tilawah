import React from 'react';
import {AbsoluteFill, Audio, Easing, Sequence, interpolate, staticFile, useCurrentFrame} from 'remotion';
import {Akun, Debu, EMAS, H, Kantong, Kertas, Subtitle, W, clamp, ez, tangan} from './UjiKarakter';
import {H0, Langit, LantaiSiang, LatarRumah2, PalemSudut, proj} from './UjiKedalaman';
import {TokohYaw, PoseY} from './TokohYaw';

// UJI COBA (bukan untuk tayang) — "sinema": potongan hadist 40 (15,34–28,30 s), teks dan suara lama.
// Yang diuji: (1) karakter dengan sudut pandang kontinu (depan, tiga perempat, samping, belakang);
// (2) close-up (zoom ke tangan, latar buram); (3) gerak kamera: dolly, zoom, tilt naik/turun, crane naik ke pandangan burung,
// menyelam (zoom) ke dalam rumah; (4) transisi: whip pan (geser cepat dengan blur arah), crane/tilt, dive-zoom.

const sm = (v: number, a: number, b: number) => Math.min(1, Math.max(0, (v - a) / (b - a)));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
type T = [number, number];
const diam: PoseY = {kanan: [62, -112], kiri: [-60, -112]};

const Rig: React.FC<{zoom?: number; fx?: number; fy?: number; ty?: number; roll?: number; children: React.ReactNode}> = ({zoom = 1, fx = 540, fy = 960, ty = 0, roll = 0, children}) => (
  <g transform={`translate(0 ${ty}) translate(540 960) rotate(${roll}) scale(${zoom}) translate(${-fx} ${-fy})`}>{children}</g>
);

const Kabur: React.FC<{px: number; children: React.ReactNode}> = ({px, children}) => (
  <g style={px > 0.4 ? {filter: `blur(${px}px)`} : undefined}>{children}</g>
);

/* ------------------------------------------------------------------ ADEGAN MASJID (dua babak, dipotong whip pan) */

const AdeganMasjid: React.FC = () => {
  const f = useCurrentFrame();
  const babak2 = f >= 101;
  const f2 = f - 101;

  // whip pan: keluar ke kiri (f 93–101), masuk dari kanan (f 101–109)
  const keluar = ez(f, 93, 101, 0, 1, Easing.in(Easing.cubic));
  const masuk = ez(f, 101, 109, 1, 0, Easing.out(Easing.cubic));
  const whip = f < 101 ? keluar : masuk;
  const whipX = (f < 101 ? -1 : 1) * whip * 760;
  const whipBlur = whip * 60;

  // crane naik (pandangan burung) di akhir babak 2
  const p = babak2 ? ez(f2, 98, 150) : 0;
  const opAdeganMata = 1 - sm(p, 0.5, 1);

  let isi: React.ReactNode;
  let hasil: {fx: number; fy: number; zoom: number; kabur: number; ty: number; cx: number; cz: number; roll: number};

  if (!babak2) {
    const cx = ez(f, 0, 100, -30, 20, Easing.inOut(Easing.sin));
    const cz = ez(f, 0, 100, 0, 0.15, Easing.inOut(Easing.sin));
    const zY = ez(f, 0, 44, 0.95, 1.15);
    const xY = ez(f, 0, 44, -430, -130, Easing.out(Easing.cubic));
    const jalan = f < 44 ? 1 : ez(f, 44, 54, 1, 0);
    const ulurY = ez(f, 50, 68) - ez(f, 84, 98);
    const ulurL = ez(f, 58, 72) - ez(f, 86, 100);
    const Y = proj(xY, zY, cx, cz);
    const L = proj(60, 1.75, cx, cz);
    const yawY = ez(f, 0, 44, 165, 125) - ulurY * 10;
    const poseY: PoseY = {kanan: [62 + ulurY * 44, -112 - ulurY * 40], kiri: [-60, -112 + Math.sin(f / 20) * 3], miring: -ulurY * 2};
    const poseL: PoseY = {kanan: [56 + ulurL * 70, -112 - ulurL * 36], kiri: [-60, -112], miring: ulurL * 2};
    const hY = tangan(Y.X, Y.Y, Y.s, 1, poseY.kanan);
    const hL = tangan(L.X, L.Y, L.s, -1, poseL.kanan);
    const t = ez(f, 66, 88);
    const bx = f < 66 ? hY[0] : f < 88 ? hY[0] + (hL[0] - hY[0]) * t : hL[0];
    const by = f < 66 ? hY[1] : f < 88 ? hY[1] + (hL[1] - hY[1]) * t - Math.sin(t * Math.PI) * 70 : hL[1];
    const bs = (f < 66 ? Y.s : f < 88 ? lerp(Y.s, L.s, t) : L.s) * 0.62;
    const T1 = proj(ez(f, 0, 100, -330, -150), 4.6, cx, cz);
    const T2 = proj(ez(f, 0, 100, 330, 220), 4.2, cx, cz);
    const w = Math.max(0, ez(f, 50, 68) - ez(f, 90, 100));
    hasil = {fx: lerp(540, bx, w), fy: lerp(960, by, w), zoom: 1 + 1.7 * w, kabur: 7 * w, ty: 0, cx, cz, roll: 0};
    isi = (
      <>
        <g style={{filter: 'saturate(0.8) brightness(1.06)'}}>
          <TokohYaw id="s1a" f={f} x={T1.X} y={T1.Y} skala={T1.s} arah={1} yaw={90} gamis="#7B6A52" kepala="sorban" jenggot pose={diam} jalan={0.8} />
          <TokohYaw id="s1b" f={f} x={T2.X} y={T2.Y} skala={T2.s} arah={-1} yaw={90} gamis="#6C7F7A" kepala="peci" pose={diam} jalan={0.8} />
        </g>
        <TokohYaw id="s1l" f={f} x={L.X} y={L.Y} skala={L.s} arah={-1} yaw={40} gamis="#6B5A3A" kain="#E4D7BC" kepala="sorban" jenggot pose={poseL} />
        <TokohYaw id="s1y" f={f} x={Y.X} y={Y.Y} skala={Y.s} arah={1} yaw={yawY} gamis="#5C4434" kepala="sorban" pose={poseY} jalan={jalan} />
        <Kantong x={bx} y={by + 8 * bs} f={f} skala={bs} />
      </>
    );
  } else {
    const cx = ez(f2, 0, 150, 60, -20, Easing.inOut(Easing.sin));
    const cz = ez(f2, 0, 150, 0.1, 0.0, Easing.inOut(Easing.sin));
    const L = proj(170, 1.5, cx, cz);
    const masukF = f2 < 40;
    const zM = masukF ? ez(f2, 0, 40, 3.6, 1.5, Easing.out(Easing.cubic)) : f2 < 88 ? 1.5 : ez(f2, 88, 150, 1.5, 3.4, Easing.in(Easing.quad));
    const xM = masukF ? ez(f2, 0, 40, -150, -40, Easing.out(Easing.cubic)) : f2 < 88 ? -40 : ez(f2, 88, 150, -40, -120);
    const M = proj(xM, zM, cx, cz);
    const jalan = masukF ? 1 : f2 < 88 ? ez(f2, 40, 48, 1, 0) : 1;
    const yawM = f2 < 40 ? ez(f2, 0, 40, 20, 35) : f2 < 76 ? 35 : ez(f2, 76, 92, 35, 172);
    const ulurL = ez(f2, 40, 54) - ez(f2, 66, 76);
    const ulurM = ez(f2, 46, 60) - ez(f2, 66, 78);
    const dekap = ez(f2, 64, 76);
    const poseL: PoseY = {kanan: [56 + ulurL * 74, -112 - ulurL * 38], kiri: [-60, -112], miring: ulurL * 2};
    const poseM: PoseY = {
      kanan: [62 + ulurM * 96 - dekap * 20, -112 - ulurM * 36 - dekap * 8],
      kiri: [-60 + dekap * 90, -112 - dekap * 10],
      tunduk: dekap * 5,
    };
    const hL = tangan(L.X, L.Y, L.s, -1, poseL.kanan);
    const hM = tangan(M.X, M.Y, M.s, 1, poseM.kanan);
    const hM2 = tangan(M.X, M.Y, M.s, 1, [poseM.kiri[0] + 40, poseM.kiri[1] - 14]);
    const lepas = ez(f2, 52, 68);
    const bx = f2 < 52 ? hL[0] : f2 < 68 ? hL[0] + (hM[0] - hL[0]) * lepas : f2 < 78 ? hM[0] + (hM2[0] - hM[0]) * ez(f2, 68, 78) : hM2[0];
    const by = f2 < 52 ? hL[1] : f2 < 68 ? hL[1] + (hM[1] - hL[1]) * lepas - Math.sin(lepas * Math.PI) * 60 : f2 < 78 ? hM[1] + (hM2[1] - hM[1]) * ez(f2, 68, 78) : hM2[1];
    const bs = (f2 < 52 ? L.s : M.s) * 0.62;
    const kilap = ez(f2, 52, 62) - ez(f2, 62, 80);
    const tampakBag = f2 < 86;
    const w = Math.max(0, ez(f2, 34, 48) - ez(f2, 68, 84));
    // tilt naik di awal: kamera mulai melihat lantai lalu naik ke tokoh
    const tilt = -(1 - ez(f2, 0, 42)) * 300;
    hasil = {fx: lerp(540, bx, w), fy: lerp(960, by, w), zoom: 1 + 1.7 * w, kabur: 7 * w, ty: tilt, cx, cz, roll: 0};
    isi = (
      <>
        <TokohYaw id="s2l" f={f2} x={L.X} y={L.Y} skala={L.s} arah={-1} yaw={40} gamis="#6B5A3A" kain="#E4D7BC" kepala="sorban" jenggot pose={poseL} />
        <TokohYaw id="s2m" f={f2} x={M.X} y={M.Y} skala={M.s} arah={1} yaw={yawM} gamis="#3F6A6A" kain="#D8CDB8" kepala="peci" pose={poseM} jalan={jalan} />
        {tampakBag && <circle cx={bx} cy={by} r={90 * kilap * bs} fill="#FFE29A" opacity={0.25 * kilap} />}
        {tampakBag && <Kantong x={bx} y={by + 8 * bs} f={f2} skala={bs} />}
      </>
    );
  }

  const {cx, cz} = hasil;
  const rotX = p * 62;
  return (
    <div
      style={{
        position: 'absolute', inset: 0, opacity: opAdeganMata,
        transform: `perspective(1500px) rotateX(${rotX}deg) scale(${1 - 0.18 * p})`, transformOrigin: '50% 75%',
      }}
    >
      <svg width={W} height={H} style={{position: 'absolute', inset: 0}}>
        <defs>
          <filter id="whip" x="-30%" y="-5%" width="160%" height="110%">
            <feGaussianBlur stdDeviation={`${Math.max(0.01, whipBlur)} 0`} />
          </filter>
        </defs>
        <g transform={`translate(${whipX} 0)`} filter={whipBlur > 1 ? 'url(#whip)' : undefined}>
          <Rig zoom={hasil.zoom} fx={hasil.fx} fy={hasil.fy} ty={hasil.ty} roll={hasil.roll}>
            <Kabur px={hasil.kabur}>
              <Langit cx={cx} f={f + 40} />
              <LantaiSiang cx={cx} cz={cz} />
            </Kabur>
            {isi}
            <PalemSudut cx={cx} f={f} />
            <Debu f={f} />
          </Rig>
        </g>
      </svg>
    </div>
  );
};

/* ------------------------------------------------------------------ PANDANGAN BURUNG */

const Atas: React.FC<{x: number; y: number; ang: number; gamis: string; kain: string; skala?: number; kantong?: boolean}> = ({x, y, ang, gamis, kain, skala = 1, kantong}) => (
  <g transform={`translate(${x} ${y}) rotate(${ang}) scale(${skala})`}>
    <ellipse cx={10} cy={12} rx={50} ry={32} fill="rgba(0,0,0,0.24)" />
    <ellipse cx={0} cy={4} rx={44} ry={25} fill={gamis} />
    <ellipse cx={-14} cy={0} rx={22} ry={14} fill="rgba(255,236,200,0.18)" />
    <path d="M 0 -18 V 26" stroke="rgba(0,0,0,0.2)" strokeWidth={4} />
    <circle cx={0} cy={0} r={20} fill={kain} />
    <circle cx={0} cy={0} r={20} fill="none" stroke="rgba(90,60,30,0.3)" strokeWidth={3} />
    <circle cx={0} cy={0} r={11} fill="none" stroke="rgba(90,60,30,0.2)" strokeWidth={3} />
    <circle cx={-6} cy={-6} r={5} fill="rgba(255,255,255,0.45)" />
    {kantong && <circle cx={0} cy={-40} r={10} fill="#B88A4A" stroke={EMAS} strokeWidth={3} />}
  </g>
);

const bez = (t: number, a: T, b: T, c: T, d: T): T => {
  const u = 1 - t;
  return [u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * c[0] + t * t * t * d[0], u * u * u * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * c[1] + t * t * t * d[1]];
};

const Burung: React.FC = () => {
  const fp = useCurrentFrame();
  const p = ez(fp, 0, 51);
  const op = sm(p, 0.4, 0.9) * (1 - sm(fp, 80, 90));
  const A: T = [700, 1060];
  const B: T = [520, 990];
  const C: T = [260, 960];
  const D: T = [215, 640];
  const t = ez(fp, 8, 62, 0, 1, Easing.inOut(Easing.sin));
  const pos = bez(t, A, B, C, D);
  const pos2 = bez(Math.min(1, t + 0.02), A, B, C, D);
  const ang = (Math.atan2(pos2[0] - pos[0], -(pos2[1] - pos[1])) * 180) / Math.PI;
  const jalur = `M ${A[0]} ${A[1]} C ${B[0]} ${B[1]} ${C[0]} ${C[1]} ${D[0]} ${D[1]}`;
  const dive = ez(fp, 60, 91, 0, 1, Easing.in(Easing.cubic));
  const zoom = 1 + 6.2 * dive;
  return (
    <div style={{position: 'absolute', inset: 0, opacity: op, transform: `perspective(1500px) rotateX(${-(1 - p) * 58}deg)`, transformOrigin: '50% 30%'}}>
      <svg width={W} height={H} style={{position: 'absolute', inset: 0}}>
        <defs>
          <linearGradient id="tanahAtas" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#D7B987" />
            <stop offset="1" stopColor="#C79F6C" />
          </linearGradient>
        </defs>
        <Rig zoom={zoom} fx={lerp(540, D[0], dive)} fy={lerp(960, D[1], dive)}>
          <rect x={-200} y={-200} width={W + 400} height={H + 400} fill="url(#tanahAtas)" />
          {Array.from({length: 12}, (_, i) => (
            <path key={`v${i}`} d={`M ${i * 110} -200 V ${H + 200}`} stroke="rgba(110,70,30,0.14)" strokeWidth={3} />
          ))}
          {Array.from({length: 19}, (_, i) => (
            <path key={`h${i}`} d={`M -200 ${i * 110} H ${W + 200}`} stroke="rgba(110,70,30,0.14)" strokeWidth={3} />
          ))}
          {/* masjid dari atas */}
          <rect x={474} y={198} width={560} height={450} rx={10} fill="rgba(0,0,0,0.2)" />
          <rect x={460} y={180} width={550} height={450} rx={10} fill="#E9D3A8" stroke="#B78F5E" strokeWidth={8} />
          <rect x={490} y={420} width={490} height={180} fill="#DDBF8A" opacity={0.6} />
          {Array.from({length: 7}, (_, i) => (
            <path key={i} d={`M ${520 + i * 70} 430 V 590`} stroke="#B78F5E" strokeWidth={3} opacity={0.6} />
          ))}
          <circle cx={735} cy={330} r={150} fill="#CFAA6C" />
          {Array.from({length: 10}, (_, i) => (
            <path key={i} d={`M 735 330 L ${735 + 150 * Math.cos((i * Math.PI) / 5)} ${330 + 150 * Math.sin((i * Math.PI) / 5)}`} stroke="rgba(120,80,30,0.35)" strokeWidth={4} />
          ))}
          <circle cx={735} cy={330} r={150} fill="none" stroke="#B88A4A" strokeWidth={8} />
          <circle cx={735} cy={330} r={32} fill={EMAS} />
          <circle cx={735} cy={330} r={150} fill="url(#kilauAtas)" opacity={0.0} />
          <rect x={925} y={210} width={70} height={70} fill="#DEC598" stroke="#B78F5E" strokeWidth={6} />
          <circle cx={960} cy={245} r={16} fill="#B78F5E" />
          <rect x={650} y={630} width={170} height={36} fill="#CDAE7B" />
          {/* rumah dari atas */}
          <rect x={52} y={268} width={310} height={340} rx={8} fill="rgba(0,0,0,0.22)" />
          <rect x={40} y={250} width={310} height={340} rx={8} fill="#8C6B4B" stroke="#5A3F2B" strokeWidth={8} />
          <rect x={70} y={280} width={250} height={280} fill="#9B7A57" />
          {Array.from({length: 6}, (_, i) => (
            <path key={i} d={`M 70 ${300 + i * 46} H 320`} stroke="rgba(60,35,15,0.3)" strokeWidth={4} />
          ))}
          <rect x={170} y={574} width={90} height={26} fill={EMAS} />
          {/* palem dari atas */}
          {[[110, 860], [980, 880], [330, 1560], [850, 1480]].map(([x, y], i) => (
            <g key={i} transform={`translate(${x} ${y})`}>
              {Array.from({length: 8}, (_, k) => (
                <path key={k} d="M 0 0 Q 70 -22 150 0 Q 70 22 0 0 Z" fill={k % 2 ? '#4F6B3A' : '#3E5A30'} transform={`rotate(${k * 45 + i * 12 + Math.sin(fp / 30 + i) * 2})`} />
              ))}
              <circle r={14} fill="#6B4A2A" />
            </g>
          ))}
          {/* jalur */}
          <path d={jalur} stroke="rgba(120,80,30,0.25)" strokeWidth={14} fill="none" strokeLinecap="round" />
          <path d={jalur} stroke={EMAS} strokeWidth={8} fill="none" strokeLinecap="round" strokeDasharray="6 22" pathLength={1000} strokeDashoffset={0} opacity={sm(fp, 4, 14)} />
          <circle cx={D[0]} cy={D[1]} r={26 + Math.sin(fp / 5) * 4} fill={EMAS} opacity={0.35 * sm(fp, 40, 60)} />
          {/* tokoh dari atas: lelaki di halaman masjid + Ma'n yang berjalan */}
          <Atas x={640} y={1090} ang={-70} gamis="#6B5A3A" kain="#E4D7BC" />
          <Atas x={pos[0]} y={pos[1]} ang={ang} gamis="#3F6A6A" kain="#D8CDB8" skala={0.95} kantong />
          <Debu f={fp} jumlah={14} />
        </Rig>
      </svg>
    </div>
  );
};

/* ------------------------------------------------------------------ INTERIOR (tilt turun + close-up) */

const Interior: React.FC = () => {
  const g = useCurrentFrame();
  const cx = ez(g, 0, 108, -10, 30, Easing.inOut(Easing.sin));
  const cz = ez(g, 0, 108, 0, 0.2, Easing.inOut(Easing.sin));
  const Y = proj(-150, 1.0, cx, cz);
  const M = proj(90, 1.9, cx, cz);
  const tegur = ez(g, 18, 34) - ez(g, 86, 102);
  const goyang = Math.sin(g / 7) * 10 * tegur;
  const poseY: PoseY = {kanan: [48 + 56 * tegur, -112 - tegur * 92 + goyang * 0.3], kiri: [-60, -112], miring: -tegur * 3};
  const tunduk = ez(g, 12, 40, 0, 14);
  const poseM: PoseY = {kanan: [44, -120], kiri: [26, -126], tunduk};
  const hM = tangan(M.X, M.Y, M.s, -1, [30, -132]);
  const tilt = (1 - ez(g, 0, 46, 0, 1, Easing.inOut(Easing.cubic))) * 430;
  const roll = (1 - ez(g, 0, 46)) * 2.5;
  const masuk = 1 + 0.3 * (1 - ez(g, 0, 28, 0, 1, Easing.out(Easing.cubic)));
  const wc = ez(g, 70, 108, 0, 1, Easing.inOut(Easing.sin));
  const kepalaM: T = [M.X, M.Y - 290 * M.s];
  const zoom = masuk * (1 + 0.9 * wc);
  const fx = lerp(540, kepalaM[0], wc);
  const fy = lerp(960, kepalaM[1] + 120, wc);
  const sembunyiY = wc;
  return (
    <svg width={W} height={H} style={{position: 'absolute', inset: 0}}>
      <Rig zoom={zoom} fx={fx} fy={fy} ty={tilt * (1 - wc)} roll={roll}>
        <Kabur px={5 * wc}>
          <LatarRumah2 cx={cx} cz={cz} f={g} />
        </Kabur>
        <TokohYaw id="s3m" f={g} x={M.X} y={M.Y} skala={M.s} arah={-1} yaw={38} gamis="#3F6A6A" kain="#D8CDB8" kepala="peci" pose={poseM} />
        <Kantong x={hM[0]} y={hM[1] + 6} f={g} skala={M.s * 0.62} />
        <g opacity={1 - 0.6 * sembunyiY}>
          <TokohYaw id="s3y" f={g} x={Y.X} y={Y.Y} skala={Y.s} arah={1} yaw={150} gamis="#5C4434" kepala="sorban" jenggot pose={poseY} />
        </g>
        <g transform={`translate(${-cx * 1.8} 0)`}>
          <g style={{filter: 'blur(8px)'}}>
            <rect x={940} y={-700} width={150} height={H + 1400} fill="#1D130C" />
            <rect x={940} y={-700} width={40} height={H + 1400} fill="rgba(255,220,160,0.16)" />
          </g>
        </g>
        <Debu f={g} warna="#FFD98A" jumlah={26} />
      </Rig>
    </svg>
  );
};

/* ------------------------------------------------------------------ KOMPOSISI */

export const UjiSinema: React.FC = () => {
  const frame = useCurrentFrame();
  const redup = interpolate(frame, [372, 389], [1, 0], clamp);
  return (
    <AbsoluteFill style={{background: '#1a100a'}}>
      <Audio src={staticFile('narasi/hadist-40-elevenlabs/narasi-lengkap.mp3')} trimBefore={460} trimAfter={460 + 389} />
      <Sequence from={0} durationInFrames={252} layout="none">
        <AbsoluteFill>
          <AdeganMasjid />
        </AbsoluteFill>
      </Sequence>
      <Sequence from={199} durationInFrames={92} layout="none">
        <AbsoluteFill>
          <Burung />
        </AbsoluteFill>
      </Sequence>
      <Sequence from={281} durationInFrames={108} layout="none">
        <AbsoluteFill style={{opacity: interpolate(frame - 281, [0, 12], [0, 1], clamp)}}>
          <Interior />
        </AbsoluteFill>
      </Sequence>
      <Kertas />
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 55%, rgba(20,8,0,0.45) 100%)'}} />
      <Akun />
      <Subtitle />
      <AbsoluteFill style={{background: '#1a100a', opacity: 1 - redup}} />
    </AbsoluteFill>
  );
};
