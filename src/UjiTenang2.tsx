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
  const whip = 0 * (f < 101 ? keluar : masuk);
  const pudarPotong = 1;
  const whipX = (f < 101 ? -1 : 1) * whip * 760;
  const whipBlur = whip * 60;

  // crane naik (pandangan burung) di akhir babak 2
  const pFade = babak2 ? ez(f2, 100, 150) : 0;
  const p = 0;
  const opAdeganMata = babak2 && f2 >= 113 ? 0 : pudarPotong;

  let isi: React.ReactNode;
  let hasil: {fx: number; fy: number; zoom: number; kabur: number; ty: number; cx: number; cz: number; roll: number};

  if (!babak2) {
    const cx = ez(f, 0, 100, -30, 20, Easing.inOut(Easing.sin));
    const cz = ez(f, 0, 100, 0, 0.05, Easing.inOut(Easing.sin));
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
    hasil = {fx: lerp(540, bx, w), fy: lerp(960, by, w), zoom: 1 + 0.22 * w, kabur: 2 * w, ty: 0, cx, cz, roll: 0};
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
    const tilt = 0;
    hasil = {fx: lerp(540, bx, w), fy: lerp(960, by, w), zoom: 1 + 0.22 * w, kabur: 2 * w, ty: tilt, cx, cz, roll: 0};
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

const frac = (v: number) => v - Math.floor(v);
const acak = (n: number) => frac(Math.sin(n * 12.9898 + 4.1414) * 43758.5453);

// Pandangan burung yang hidup: bayangan awan, kawanan burung, jamaah berjalan masuk masjid, kambing, air mancur beriak,
// jejak kaki Ma'n yang memudar, palem bergoyang, bayangan panjang, lentera berdenyut, dan hanyutan kamera sangat pelan.
const Burung: React.FC = () => {
  const fp = useCurrentFrame();
  const op = (fp >= 15 ? 1 : 0) * (1 - sm(fp, 66, 91));
  const A: T = [700, 1060];
  const B: T = [520, 990];
  const C: T = [260, 960];
  const D: T = [215, 640];
  const t = ez(fp, 12, 66, 0, 1, Easing.inOut(Easing.sin));
  const pos = bez(t, A, B, C, D);
  const pos2 = bez(Math.min(1, t + 0.02), A, B, C, D);
  const ang = (Math.atan2(pos2[0] - pos[0], -(pos2[1] - pos[1])) * 180) / Math.PI;
  const jalur = `M ${A[0]} ${A[1]} C ${B[0]} ${B[1]} ${C[0]} ${C[1]} ${D[0]} ${D[1]}`;
  const dive = ez(fp, 62, 91, 0, 1, Easing.inOut(Easing.cubic));
  const zoom = 1.04 + 0.8 * dive - 0.04 * (fp / 91);
  const drift = fp / 91 - 0.5; // -0.5..0.5
  const sejajar = (h: number): number => -drift * 40 * h; // objek tinggi bergeser lebih jauh: kesan kedalaman
  const lenteraP = 0.6 + Math.sin(fp / 6) * 0.25;
  const jamaah = Array.from({length: 8}, (_, k) => {
    const a: T = [260 + acak(k) * 700, 1500 + acak(k + 9) * 300];
    const b: T = [680 + acak(k + 3) * 120, 690];
    const u = frac(fp * (0.008 + acak(k + 5) * 0.004) + acak(k + 7));
    const x = lerp(a[0], b[0], u);
    const y = lerp(a[1], b[1], u);
    const sudut = (Math.atan2(b[0] - a[0], -(b[1] - a[1])) * 180) / Math.PI;
    return {x, y, sudut, tampak: sm(u, 0, 0.08) * (1 - sm(u, 0.9, 1)), warna: ['#EFE6D2', '#D9CDB4', '#8FA6A0', '#C9B48A'][k % 4]};
  });
  const kambing = Array.from({length: 3}, (_, k) => ({
    x: 150 + k * 90 + Math.sin(fp / (40 + k * 9) + k) * 36,
    y: 800 + k * 55 + Math.cos(fp / (47 + k * 7) + k * 2) * 24,
    r: Math.sin(fp / (40 + k * 9) + k + 1.5) * 30 + 90,
  }));
  return (
    <div style={{position: 'absolute', inset: 0, opacity: op}}>
      <svg width={W} height={H} style={{position: 'absolute', inset: 0}}>
        <defs>
          <linearGradient id="tanahAtas" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#D7B987" />
            <stop offset="1" stopColor="#C79F6C" />
          </linearGradient>
          <radialGradient id="kubahAtas" cx="0.35" cy="0.3" r="0.8">
            <stop offset="0" stopColor="#E8CD92" />
            <stop offset="1" stopColor="#B88A4A" />
          </radialGradient>
          <filter id="lembutAtas" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="14" />
          </filter>
          <filter id="lembutKecil" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="5" />
          </filter>
        </defs>
        <Rig zoom={zoom} fx={lerp(540, D[0], dive) + drift * -24} fy={lerp(960, D[1], dive)}>
          <Kabur px={dive * 6}>
            <rect x={-300} y={-300} width={W + 600} height={H + 600} fill="url(#tanahAtas)" />
            {Array.from({length: 12}, (_, i) => (
              <path key={`v${i}`} d={`M ${i * 110} -300 V ${H + 300}`} stroke="rgba(110,70,30,0.14)" strokeWidth={3} />
            ))}
            {Array.from({length: 20}, (_, i) => (
              <path key={`h${i}`} d={`M -300 ${i * 110} H ${W + 300}`} stroke="rgba(110,70,30,0.14)" strokeWidth={3} />
            ))}
            {/* bayangan panjang bangunan (ke kanan-bawah) */}
            <g filter="url(#lembutAtas)" opacity={0.28}>
              <rect x={500} y={230} width={560} height={450} fill="#3A2410" />
              <rect x={60} y={300} width={310} height={340} fill="#3A2410" />
            </g>
            {/* masjid dari atas */}
            <rect x={460} y={180} width={550} height={450} rx={10} fill="#E9D3A8" stroke="#B78F5E" strokeWidth={8} />
            <rect x={490} y={420} width={490} height={180} fill="#DDBF8A" opacity={0.6} />
            {Array.from({length: 7}, (_, i) => (
              <path key={i} d={`M ${520 + i * 70} 430 V 590`} stroke="#B78F5E" strokeWidth={3} opacity={0.6} />
            ))}
            <g transform={`translate(${sejajar(0.6)} ${sejajar(0.3)})`}>
              <circle cx={735} cy={330} r={150} fill="url(#kubahAtas)" />
              {Array.from({length: 10}, (_, i) => (
                <path key={i} d={`M 735 330 L ${735 + 150 * Math.cos((i * Math.PI) / 5)} ${330 + 150 * Math.sin((i * Math.PI) / 5)}`} stroke="rgba(120,80,30,0.3)" strokeWidth={4} />
              ))}
              <circle cx={735} cy={330} r={150} fill="none" stroke="#B88A4A" strokeWidth={8} />
              <circle cx={735} cy={330} r={32} fill={EMAS} />
              <circle cx={725} cy={320} r={10} fill="rgba(255,255,255,0.6)" />
            </g>
            <g transform={`translate(${sejajar(1.1)} ${sejajar(0.5)})`}>
              <rect x={925} y={210} width={70} height={70} fill="#DEC598" stroke="#B78F5E" strokeWidth={6} />
              <circle cx={960} cy={245} r={16} fill="#B78F5E" />
              <circle cx={956} cy={241} r={5} fill={EMAS} />
            </g>
            <rect x={650} y={630} width={170} height={36} fill="#CDAE7B" />
            {/* rumah dari atas */}
            <rect x={40} y={250} width={310} height={340} rx={8} fill="#8C6B4B" stroke="#5A3F2B" strokeWidth={8} />
            <rect x={70} y={280} width={250} height={280} fill="#9B7A57" />
            {Array.from({length: 6}, (_, i) => (
              <path key={i} d={`M 70 ${300 + i * 46} H 320`} stroke="rgba(60,35,15,0.3)" strokeWidth={4} />
            ))}
            <rect x={170} y={574} width={90} height={26} fill={EMAS} />
            <circle cx={215} cy={588} r={46} fill="#FFD98A" opacity={0.28 * lenteraP * sm(fp, 30, 60)} />
            {/* air mancur beriak */}
            <g transform="translate(560 820)">
              <circle r={44} fill="#7FA9BC" stroke="#B78F5E" strokeWidth={8} />
              {[0, 1, 2].map((k) => {
                const u = frac(fp / 36 + k / 3);
                return <circle key={k} r={8 + u * 34} fill="none" stroke="rgba(255,255,255,0.7)" strokeWidth={3} opacity={1 - u} />;
              })}
            </g>
            {/* lentera halaman */}
            {[[430, 700], [1000, 720], [430, 1180]].map(([x, y], i) => (
              <g key={i}>
                <circle cx={x} cy={y} r={34} fill="#FFD98A" opacity={0.22 * lenteraP} />
                <circle cx={x} cy={y} r={8} fill="#FFE9B0" />
              </g>
            ))}
            {/* palem dari atas, bergoyang, dengan bayangan */}
            {[[110, 860, 1], [980, 880, 1.1], [330, 1560, 1.2], [850, 1480, 1]].map(([x, y, sk], i) => (
              <g key={i}>
                <g transform={`translate(${x + 26} ${y + 34}) scale(${sk})`} opacity={0.18} filter="url(#lembutKecil)">
                  {Array.from({length: 8}, (_, k) => (
                    <path key={k} d="M 0 0 Q 70 -22 150 0 Q 70 22 0 0 Z" fill="#2A1A0A" transform={`rotate(${k * 45 + i * 12})`} />
                  ))}
                </g>
                <g transform={`translate(${x + sejajar(0.7)} ${y + sejajar(0.4)}) scale(${sk})`}>
                  {Array.from({length: 8}, (_, k) => (
                    <path key={k} d="M 0 0 Q 70 -22 150 0 Q 70 22 0 0 Z" fill={k % 2 ? '#4F6B3A' : '#3E5A30'} transform={`rotate(${k * 45 + i * 12 + Math.sin(fp / 22 + i + k * 0.7) * 4})`} />
                  ))}
                  <circle r={14} fill="#6B4A2A" />
                </g>
              </g>
            ))}
            {/* kambing */}
            {kambing.map((g, i) => (
              <g key={i} transform={`translate(${g.x} ${g.y}) rotate(${g.r})`}>
                <ellipse cx={5} cy={8} rx={26} ry={14} fill="rgba(0,0,0,0.2)" />
                <ellipse cx={0} cy={0} rx={24} ry={13} fill="#EDE3D0" />
                <circle cx={0} cy={-18} r={8} fill="#D9CDB4" />
                <path d="M -4 -24 L -8 -32 M 4 -24 L 8 -32" stroke="#8C6B4B" strokeWidth={3} strokeLinecap="round" />
              </g>
            ))}
            {/* jalur dan jejak kaki */}
            <path d={jalur} stroke="rgba(120,80,30,0.2)" strokeWidth={14} fill="none" strokeLinecap="round" />
            <path d={jalur} stroke={EMAS} strokeWidth={6} fill="none" strokeLinecap="round" strokeDasharray="4 22" opacity={0.55 * sm(fp, 10, 20)} />
            {Array.from({length: 16}, (_, k) => {
              const tk = t - (k + 1) * 0.035;
              if (tk < 0) return null;
              const q = bez(tk, A, B, C, D);
              const q2 = bez(Math.min(1, tk + 0.01), A, B, C, D);
              const a2 = Math.atan2(q2[0] - q[0], -(q2[1] - q[1]));
              const sisi = k % 2 ? 1 : -1;
              return <ellipse key={k} cx={q[0] + Math.cos(a2) * 12 * sisi} cy={q[1] + Math.sin(a2) * 12 * sisi} rx={5} ry={9} fill="#6E4A2A" opacity={0.4 * (1 - k / 16)} transform={`rotate(${(a2 * 180) / Math.PI} ${q[0]} ${q[1]})`} />;
            })}
            {/* tokoh dari atas */}
            <Atas x={640} y={1090} ang={-70} gamis="#6B5A3A" kain="#E4D7BC" />
            {jamaah.map((j, i) => (
              <g key={i} opacity={j.tampak}>
                <Atas x={j.x} y={j.y} ang={j.sudut + Math.sin(fp / 5 + i) * 4} gamis={j.warna} kain="#E9DFC8" skala={0.55} />
              </g>
            ))}
            <Atas x={pos[0]} y={pos[1]} ang={ang + Math.sin(fp / 5) * 3} gamis="#3F6A6A" kain="#D8CDB8" skala={0.95} kantong />
          </Kabur>
          {/* bayangan awan lewat */}
          <g style={{mixBlendMode: 'multiply'}} filter="url(#lembutAtas)">
            {[0, 1, 2].map((i) => (
              <ellipse key={i} cx={((fp * 5 + i * 520) % (W + 800)) - 400} cy={400 + i * 480 + Math.sin(fp / 40 + i) * 20} rx={280} ry={150} fill="rgba(40,30,10,0.16)" />
            ))}
          </g>
          {/* kawanan burung (bayangan) */}
          {[0, 1].map((k) => (
            <g key={k} transform={`translate(${((fp * (9 + k * 3) + k * 400) % (W + 600)) - 300} ${300 + k * 700 - fp * 2})`} opacity={0.22}>
              {Array.from({length: 4}, (_, i) => (
                <path key={i} transform={`translate(${i * 40 - 60} ${(i % 2) * 24}) scale(1 ${0.4 + Math.abs(Math.sin(fp / 3 + i + k)) * 0.8})`} d="M -16 0 Q -8 -10 0 0 Q 8 -10 16 0" fill="none" stroke="#2A1A0A" strokeWidth={5} strokeLinecap="round" />
              ))}
            </g>
          ))}
          {/* sapuan cahaya matahari */}
          <g style={{mixBlendMode: 'screen'}} opacity={0.35}>
            <polygon points={`${-200 + fp * 8},0 ${100 + fp * 8},0 ${600 + fp * 8},${H} ${300 + fp * 8},${H}`} fill="rgba(255,240,200,0.45)" />
          </g>
          <Debu f={fp} jumlah={18} />
        </Rig>
      </svg>
    </div>
  );
};

/* ------------------------------------------------------------------ INTERIOR (tilt turun + close-up) */

const Interior: React.FC = () => {
  const g = useCurrentFrame();
  const cx = ez(g, 0, 108, -10, 30, Easing.inOut(Easing.sin));
  const cz = ez(g, 0, 108, 0, 0.07, Easing.inOut(Easing.sin));
  const Y = proj(-150, 1.0, cx, cz);
  const M = proj(90, 1.9, cx, cz);
  const tegur = ez(g, 18, 34) - ez(g, 86, 102);
  const goyang = Math.sin(g / 7) * 10 * tegur;
  const poseY: PoseY = {kanan: [48 + 56 * tegur, -112 - tegur * 92 + goyang * 0.3], kiri: [-60, -112], miring: -tegur * 3};
  const tunduk = ez(g, 12, 40, 0, 14);
  const poseM: PoseY = {kanan: [44, -120], kiri: [26, -126], tunduk};
  const hM = tangan(M.X, M.Y, M.s, -1, [30, -132]);
  const tilt = 0;
  const roll = 0;
  const masuk = 1 + 0.02 * (1 - ez(g, 0, 40, 0, 1, Easing.out(Easing.cubic)));
  const wc = ez(g, 70, 108, 0, 1, Easing.inOut(Easing.sin));
  const kepalaM: T = [M.X, M.Y - 290 * M.s];
  const zoom = masuk * (1 + 0.14 * wc);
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


// Transisi 1 (meniru video referensi): lembar kertas bertepi sobek menyapu layar dari kiri ke kanan.
const TepiSobek = (x: number, arah: number): string => {
  const pts: string[] = [];
  for (let y = -40; y <= H + 40; y += 36) {
    pts.push(`${x + (acak(y / 36 + 3) - 0.5) * 56 * arah} ${y}`);
  }
  return pts.join(' L ');
};
const TransisiSobek: React.FC = () => {
  const frame = useCurrentFrame();
  if (frame < 90 || frame > 111) return null;
  const tutup = ez(frame, 91, 101, 0, 1, Easing.inOut(Easing.cubic));
  const buka = ez(frame, 101, 111, 0, 1, Easing.inOut(Easing.cubic));
  const kiri = frame < 101 ? -80 : lerp(-80, W + 100, buka);
  const kanan = frame < 101 ? lerp(-80, W + 100, tutup) : W + 120;
  const d = `M ${kiri} -40 L ${TepiSobek(kanan, 1).replace(/^/, '')} L ${kiri} ${H + 40} Z`;
  const d2 = `M ${kiri} -40 L ${kiri} ${H + 40} L ${TepiSobek(kanan, 1).split(' L ').reverse().join(' L ')} Z`;
  return (
    <svg width={W} height={H} style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}>
      <defs>
        <filter id="bayangSobek" x="-10%" y="-10%" width="120%" height="120%">
          <feDropShadow dx="6" dy="0" stdDeviation="10" floodColor="#000" floodOpacity="0.35" />
        </filter>
      </defs>
      <path d={frame < 101 ? `M -200 -40 L ${TepiSobek(kanan, 1)} L -200 ${H + 40} Z` : `M ${W + 300} -40 L ${TepiSobek(kiri, -1)} L ${W + 300} ${H + 40} Z`} fill="#EFE3C8" stroke="#D8C6A0" strokeWidth={5} filter="url(#bayangSobek)" />
      <rect x={0} y={0} width={0} height={0} fill="none" />
    </svg>
  );
};

// Transisi 2 (meniru pola titik pada video referensi): titik-titik krem membesar menutupi layar lalu mengecil membuka adegan berikutnya.
const TransisiTitik: React.FC = () => {
  const frame = useCurrentFrame();
  if (frame < 196 || frame > 232) return null;
  const q = ez(frame, 196, 232, 0, 1, Easing.linear);
  const sp = 96;
  const titik: React.ReactNode[] = [];
  for (let gy = 0; gy * sp < H + sp; gy++) {
    for (let gx = 0; gx * sp < W + sp; gx++) {
      const x = gx * sp + (gy % 2 ? sp / 2 : 0);
      const y = gy * sp;
      const d = (x / W + y / H) / 2;
      const qi = Math.min(1, Math.max(0, (q - d * 0.28) / 0.72));
      const r = 76 * Math.sin(Math.PI * qi);
      if (r > 0.5) titik.push(<circle key={`${gx}-${gy}`} cx={x} cy={y} r={r} fill="#EFE3C8" />);
    }
  }
  return (
    <svg width={W} height={H} style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}>
      {titik}
    </svg>
  );
};

/* ------------------------------------------------------------------ KOMPOSISI */

export const UjiTenang2: React.FC = () => {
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
        <AbsoluteFill style={{opacity: interpolate(frame - 281, [0, 22], [0, 1], clamp)}}>
          <Interior />
        </AbsoluteFill>
      </Sequence>
      <TransisiSobek />
      <TransisiTitik />
      <Kertas />
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 55%, rgba(20,8,0,0.45) 100%)'}} />
      <Akun />
      <Subtitle />
      <AbsoluteFill style={{background: '#1a100a', opacity: 1 - redup}} />
    </AbsoluteFill>
  );
};
