import React from 'react';
import {AbsoluteFill, Audio, Easing, Sequence, interpolate, staticFile, useCurrentFrame} from 'remotion';
import {Akun, Debu, EMAS, H, Kantong, Kertas, Masjid, Pohon, Subtitle, Tokoh, W, clamp, ez, tangan} from './UjiKarakter';

// UJI COBA (bukan untuk tayang) — versi "kedalaman": potongan yang sama dengan UjiKarakter (hadist 40, 15,34–28,30 s),
// tetapi memakai proyeksi perspektif sungguhan: kamera bergerak maju (dolly) di dalam ruang, tokoh dekat tampak besar,
// tokoh jauh kecil, tokoh bisa berjalan mendekat/menjauh kamera, ada tokoh dilihat dari belakang (over-the-shoulder).
// Teks dan suara = yang sudah tayang. Semua gambar rancangan sendiri.

export const H0 = 1010; // garis cakrawala
export const proj = (x: number, z: number, cx: number, cz: number) => {
  const zz = Math.max(0.42, z - cz);
  const s = 1.9 / zz;
  return {X: 540 + (x - cx) * s, Y: H0 + 470 / zz, s, zz};
};

/* ---------------------------------------------------------------- LATAR SIANG */

export const Langit: React.FC<{cx: number; f: number}> = ({cx, f}) => (
  <g>
    <defs>
      <linearGradient id="lg" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#A8CBE2" />
        <stop offset="0.5" stopColor="#F5DDB4" />
        <stop offset="1" stopColor="#FCEBC8" />
      </linearGradient>
      <radialGradient id="mh" cx="0.2" cy="0.08" r="0.7">
        <stop offset="0" stopColor="#FFF3C9" stopOpacity={0.95} />
        <stop offset="1" stopColor="#FFF3C9" stopOpacity={0} />
      </radialGradient>
      <linearGradient id="kabut" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#E3EEF4" stopOpacity={0} />
        <stop offset="1" stopColor="#E3EEF4" stopOpacity={0.55} />
      </linearGradient>
      <linearGradient id="tn" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#E6CFA2" />
        <stop offset="0.25" stopColor="#D2AE7A" />
        <stop offset="1" stopColor="#A9794A" />
      </linearGradient>
    </defs>
    <g transform={`translate(${-cx * 0.08} 0)`}>
      <rect x={-300} y={-700} width={W + 600} height={H0 + 740} fill="url(#lg)" />
      <rect x={-300} y={-700} width={W + 600} height={H0 + 740} fill="url(#mh)" />
      {[0, 1, 2].map((i) => (
        <ellipse key={i} cx={200 + i * 380 + Math.sin(f / 90 + i) * 14} cy={240 + (i % 2) * 90} rx={170} ry={36} fill="#FFFFFF" opacity={0.5} />
      ))}
    </g>
    <g transform={`translate(${-cx * 0.2} 0)`} opacity={0.9}>
      <path d="M -300 1030 Q 100 850 420 960 Q 720 870 1000 970 Q 1200 910 1400 1010 V 1060 H -300 Z" fill="#CBB79A" />
      <path d="M -300 1030 Q 100 850 420 960 Q 720 870 1000 970 Q 1200 910 1400 1010 V 1060 H -300 Z" fill="url(#kabut)" />
    </g>
    <g transform={`translate(${-cx * 0.36} 0)`} style={{filter: 'blur(1.6px)'}}>
      <g transform="translate(0 -40)">
        <Masjid />
      </g>
      <rect x={-300} y={400} width={W + 700} height={640} fill="url(#kabut)" opacity={0.45} />
    </g>
  </g>
);

export const LantaiSiang: React.FC<{cx: number; cz: number}> = ({cx, cz}) => {
  const baris: number[] = [];
  const geser = ((cz % 0.45) + 0.45) % 0.45;
  for (let k = 0; k < 30; k++) {
    const zz = 0.5 + k * 0.45 - geser;
    if (zz < 0.5) continue;
    baris.push(H0 + 470 / zz);
  }
  return (
    <g>
      <rect x={-600} y={H0 - 30} width={W + 1200} height={H - H0 + 800} fill="url(#tn)" />
      {baris.map((y, i) => (
        <path key={i} d={`M -600 ${y} H ${W + 600}`} stroke="rgba(110,70,30,0.2)" strokeWidth={2 + (y - H0) / 220} />
      ))}
      {Array.from({length: 29}, (_, i) => {
        const x = (i - 14) * 230;
        const sAkhir = 6.0;
        return <path key={i} d={`M 540 ${H0} L ${540 + (x - cx) * sAkhir} ${H + 600}`} stroke="rgba(110,70,30,0.17)" strokeWidth={3} />;
      })}
      <rect x={-600} y={H0 - 30} width={W + 1200} height={90} fill="url(#kabut)" opacity={0.7} transform="scale(1 1)" />
    </g>
  );
};

/* ---------------------------------------------------------------- LATAR RUMAH */

export const LatarRumah2: React.FC<{cx: number; cz: number; f: number}> = ({cx, cz, f}) => {
  const sudut = (x: number, z: number) => {
    const p = proj(x, z, cx, cz);
    return `${p.X},${p.Y}`;
  };
  const karpet = [sudut(-560, 0.9), sudut(560, 0.9), sudut(560, 3.6), sudut(-560, 3.6)].join(' ');
  const karpetDalam = [sudut(-500, 1.05), sudut(500, 1.05), sudut(500, 3.4), sudut(-500, 3.4)].join(' ');
  return (
    <g>
      <defs>
        <linearGradient id="dd" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#5A3F2B" />
          <stop offset="1" stopColor="#35241A" />
        </linearGradient>
        <linearGradient id="bk" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFE3A8" stopOpacity={0.55} />
          <stop offset="1" stopColor="#FFE3A8" stopOpacity={0} />
        </linearGradient>
        <radialGradient id="lt" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#FFD98A" stopOpacity={0.85} />
          <stop offset="1" stopColor="#FFD98A" stopOpacity={0} />
        </radialGradient>
      </defs>
      <g transform={`translate(${-cx * 0.3} 0)`}>
        <rect x={-300} y={-700} width={W + 600} height={H0 + 730} fill="url(#dd)" />
        <rect x={-300} y={300} width={W + 600} height={46} fill="#2A1B12" />
        <path d="M 650 760 V 520 Q 650 400 770 396 Q 890 400 890 520 V 760 Z" fill="#E9B66E" />
        <path d="M 650 760 V 520 Q 650 400 770 396 Q 890 400 890 520 V 760 Z" fill="none" stroke="#24160D" strokeWidth={18} />
        <path d="M 770 396 V 760 M 650 580 H 890" stroke="#24160D" strokeWidth={10} />
        <circle cx={170} cy={640} r={150} fill="url(#lt)" opacity={0.8 + Math.sin(f / 9) * 0.1} />
        <rect x={160} y={540} width={20} height={50} fill="#3A2A1C" />
        <rect x={140} y={590} width={60} height={80} rx={10} fill="#E0A94A" />
        <rect x={150} y={600} width={40} height={60} rx={6} fill="#FFE3A0" />
      </g>
      <rect x={-300} y={H0 - 5} width={W + 600} height={H + 600} fill="#2A1C13" />
      <polygon points={karpet} fill="#7A2E38" />
      <polygon points={karpetDalam} fill="none" stroke="#D9B26A" strokeWidth={5} />
      {[-400, -200, 0, 200, 400].map((x, i) => (
        <path key={i} d={`M ${proj(x, 1.05, cx, cz).X} ${proj(x, 1.05, cx, cz).Y} L ${proj(x, 3.4, cx, cz).X} ${proj(x, 3.4, cx, cz).Y}`} stroke="#D9B26A" strokeWidth={2} opacity={0.3} />
      ))}
      <g transform={`translate(${-cx * 0.5} 0)`} style={{mixBlendMode: 'screen'}}>
        <polygon points="650,760 890,760 800,1620 330,1620" fill="url(#bk)" opacity={0.6 + Math.sin(f / 50) * 0.08} />
      </g>
    </g>
  );
};

/* ---------------------------------------------------------------- ADEGAN */

const Dunia: React.FC<{f: number; lama: number; dari: number; ke: number; children: React.ReactNode}> = ({f, lama, dari, ke, children}) => {
  const s = ez(f, 0, lama, dari, ke, Easing.inOut(Easing.sin));
  return <g transform={`translate(540 1000) scale(${s}) translate(-540 -1000)`}>{children}</g>;
};

export const PalemSudut: React.FC<{cx: number; f: number}> = ({cx, f}) => (
  <g transform={`translate(${-cx * 1.4} 0)`}>
    <Pohon x={-60} y={1340} skala={1.25} arah={1} f={f} />
    <Pohon x={1140} y={1250} skala={1.1} arah={-1} f={f} />
  </g>
);

// 1. Yazid (dilihat dari belakang, berjalan menjauhi kamera) menitipkan kantong kepada seorang laki-laki di masjid
const Adegan1: React.FC = () => {
  const f = useCurrentFrame();
  const cx = ez(f, 0, 100, -30, 20, Easing.inOut(Easing.sin));
  const cz = ez(f, 0, 100, 0, 0.15, Easing.inOut(Easing.sin));
  const zY = ez(f, 0, 44, 0.95, 1.15);
  const xY = ez(f, 0, 44, -430, -130, Easing.out(Easing.cubic));
  const jalan = f < 44 ? 1 : ez(f, 44, 54, 1, 0);
  const ulurY = ez(f, 50, 68) - ez(f, 84, 98);
  const ulurL = ez(f, 58, 72) - ez(f, 86, 100);
  const Y = proj(xY, zY, cx, cz);
  const L = proj(60, 1.75, cx, cz);
  const poseY = {kanan: [62 + ulurY * 40, -112 - ulurY * 40] as [number, number], kiri: [-60, -112 + Math.sin(f / 20) * 3] as [number, number], miring: -ulurY * 2};
  const poseL = {kanan: [56 + ulurL * 70, -112 - ulurL * 36] as [number, number], kiri: [-60, -112] as [number, number], miring: ulurL * 2};
  const hY = tangan(Y.X, Y.Y, Y.s, 1, poseY.kanan);
  const hL = tangan(L.X, L.Y, L.s, -1, poseL.kanan);
  const t = ez(f, 66, 88);
  const bx = f < 66 ? hY[0] : f < 88 ? hY[0] + (hL[0] - hY[0]) * t : hL[0];
  const by = f < 66 ? hY[1] : f < 88 ? hY[1] + (hL[1] - hY[1]) * t - Math.sin(t * Math.PI) * 70 : hL[1];
  const bs = f < 66 ? Y.s * 0.62 : f < 88 ? Y.s * 0.62 + (L.s * 0.62 - Y.s * 0.62) * t : L.s * 0.62;
  const T1 = proj(ez(f, 0, 100, -330, -180), 4.6, cx, cz);
  const T2 = proj(ez(f, 0, 100, 330, 250), 4.2, cx, cz);
  return (
    <svg width={W} height={H} style={{position: 'absolute', inset: 0}}>
      <Dunia f={f} lama={100} dari={1} ke={1.05}>
        <Langit cx={cx} f={f} />
        <LantaiSiang cx={cx} cz={cz} />
        <g style={{filter: 'saturate(0.8) brightness(1.06)'}}>
          <Tokoh id="b1a" f={f} x={T1.X} y={T1.Y} skala={T1.s} arah={1} gamis="#7B6A52" kepala="sorban" jenggot pose={{kanan: [62, -112], kiri: [-60, -112]}} jalan={0.6} />
          <Tokoh id="b1b" f={f} x={T2.X} y={T2.Y} skala={T2.s} arah={1} gamis="#6C7F7A" kepala="peci" punggung pose={{kanan: [62, -112], kiri: [-60, -112]}} jalan={0.6} />
        </g>
        <Tokoh id="b1l" f={f} x={L.X} y={L.Y} skala={L.s} arah={-1} gamis="#6B5A3A" kain="#E4D7BC" kepala="sorban" jenggot pose={poseL} />
        <Tokoh id="b1y" f={f} x={Y.X} y={Y.Y} skala={Y.s} arah={1} gamis="#5C4434" kepala="sorban" punggung pose={poseY} jalan={jalan} />
        <Kantong x={bx} y={by + 8 * bs} f={f} skala={bs} />
        <PalemSudut cx={cx} f={f} />
        <Debu f={f} />
      </Dunia>
    </svg>
  );
};

// 2. Ma'n datang dari kejauhan menuju kamera, mengambil kantong, lalu berbalik dan berjalan menjauh
const Adegan2: React.FC = () => {
  const f = useCurrentFrame();
  const cx = ez(f, 0, 150, 60, -20, Easing.inOut(Easing.sin));
  const cz = ez(f, 0, 150, 0.1, 0.0, Easing.inOut(Easing.sin));
  const L = proj(170, 1.5, cx, cz);
  const masuk = f < 52;
  const zM = masuk ? ez(f, 0, 52, 3.6, 1.5, Easing.out(Easing.cubic)) : f < 106 ? 1.5 : ez(f, 106, 151, 1.5, 3.4, Easing.in(Easing.quad));
  const xM = masuk ? ez(f, 0, 52, -150, -40, Easing.out(Easing.cubic)) : f < 106 ? -40 : ez(f, 106, 151, -40, -120);
  const M = proj(xM, zM, cx, cz);
  const jalan = masuk ? 1 : f < 106 ? ez(f, 52, 60, 1, 0) : 1;
  const putar = ez(f, 96, 108);
  const lebar = f < 96 ? 1 : f < 108 ? Math.max(0.08, Math.abs(Math.cos(putar * Math.PI))) : 1;
  const punggung = f >= 102;
  const ulurL = ez(f, 56, 70) - ez(f, 88, 100);
  const ulurM = ez(f, 62, 76) - ez(f, 88, 100);
  const dekap = ez(f, 86, 98);
  const poseL = {kanan: [56 + ulurL * 74, -112 - ulurL * 38] as [number, number], kiri: [-60, -112] as [number, number], miring: ulurL * 2};
  const poseM = {
    kanan: [62 + ulurM * 96 - dekap * 20, -112 - ulurM * 36 - dekap * 8] as [number, number],
    kiri: [-60 + dekap * 90, -112 - dekap * 10] as [number, number],
    tunduk: dekap * 5,
  };
  const hL = tangan(L.X, L.Y, L.s, -1, poseL.kanan);
  const hM = tangan(M.X, M.Y, M.s, 1, poseM.kanan);
  const hM2 = tangan(M.X, M.Y, M.s, 1, [poseM.kiri[0] + 40, poseM.kiri[1] - 14]);
  const lepas = ez(f, 70, 88);
  const sBag = (s: number) => s * 0.62;
  const bx = f < 70 ? hL[0] : f < 88 ? hL[0] + (hM[0] - hL[0]) * lepas : f < 98 ? hM[0] + (hM2[0] - hM[0]) * ez(f, 90, 98) : hM2[0];
  const by = f < 70 ? hL[1] : f < 88 ? hL[1] + (hM[1] - hL[1]) * lepas - Math.sin(lepas * Math.PI) * 60 : f < 98 ? hM[1] + (hM2[1] - hM[1]) * ez(f, 90, 98) : hM2[1];
  const bs = f < 70 ? sBag(L.s) : sBag(M.s);
  const kilap = ez(f, 70, 80) - ez(f, 80, 100);
  const tampakBag = f < 100;
  return (
    <svg width={W} height={H} style={{position: 'absolute', inset: 0}}>
      <Dunia f={f} lama={150} dari={1.1} ke={1.0}>
        <Langit cx={cx} f={f + 40} />
        <LantaiSiang cx={cx} cz={cz} />
        <Tokoh id="b2l" f={f} x={L.X} y={L.Y} skala={L.s} arah={-1} gamis="#6B5A3A" kain="#E4D7BC" kepala="sorban" jenggot pose={poseL} />
        <Tokoh id="b2m" f={f} x={M.X} y={M.Y} skala={M.s} arah={1} lebar={lebar} gamis="#3F6A6A" kain="#D8CDB8" kepala="peci" punggung={punggung} pose={poseM} jalan={jalan} />
        {tampakBag && <circle cx={bx} cy={by} r={90 * kilap * bs} fill="#FFE29A" opacity={0.25 * kilap} />}
        {tampakBag && <Kantong x={bx} y={by + 8 * bs} f={f} skala={bs} />}
        <PalemSudut cx={cx} f={f} />
        <Debu f={f + 20} />
      </Dunia>
    </svg>
  );
};

// 3. Di rumah: Yazid (dari belakang, besar di depan) menegur; Ma'n menunduk (di tengah ruang)
const Adegan3: React.FC = () => {
  const f = useCurrentFrame();
  const cx = ez(f, 0, 137, -10, 30, Easing.inOut(Easing.sin));
  const cz = ez(f, 0, 137, 0, 0.2, Easing.inOut(Easing.sin));
  const Y = proj(-150, 1.0, cx, cz);
  const M = proj(90, 1.9, cx, cz);
  const tegur = ez(f, 14, 30) - ez(f, 118, 136);
  const goyang = Math.sin(f / 7) * 10 * tegur;
  const poseY = {kanan: [96 * tegur + 62 * (1 - tegur), -112 - tegur * 92 + goyang * 0.3] as [number, number], kiri: [-60, -112] as [number, number], miring: -tegur * 3};
  const tunduk = ez(f, 12, 36, 0, 14);
  const poseM = {kanan: [44, -120] as [number, number], kiri: [26, -126] as [number, number], tunduk};
  const hM = tangan(M.X, M.Y, M.s, -1, [30, -132]);
  return (
    <svg width={W} height={H} style={{position: 'absolute', inset: 0}}>
      <Dunia f={f} lama={137} dari={1} ke={1.08}>
        <LatarRumah2 cx={cx} cz={cz} f={f} />
        <Tokoh id="b3m" f={f} x={M.X} y={M.Y} skala={M.s} arah={-1} gamis="#3F6A6A" kain="#D8CDB8" kepala="peci" pose={poseM} />
        <Kantong x={hM[0]} y={hM[1] + 6} f={f} skala={M.s * 0.62} />
        <Tokoh id="b3y" f={f} x={Y.X} y={Y.Y} skala={Y.s} arah={1} gamis="#5C4434" kepala="sorban" punggung pose={poseY} />
        <g transform={`translate(${-cx * 1.8} 0)`}>
          <g style={{filter: 'blur(8px)'}}>
            <rect x={940} y={0} width={150} height={H} fill="#1D130C" />
            <rect x={940} y={0} width={40} height={H} fill="rgba(255,220,160,0.16)" />
          </g>
        </g>
        <Debu f={f} warna="#FFD98A" jumlah={26} />
      </Dunia>
    </svg>
  );
};

/* ---------------------------------------------------------------- KOMPOSISI */

const LAMA = [101, 151, 137];
const MULAI = [0, 101, 252];
const FADE = 9;

export const UjiKedalaman: React.FC = () => {
  const frame = useCurrentFrame();
  const redup = interpolate(frame, [370, 389], [1, 0], clamp);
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
