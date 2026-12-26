import React from 'react';
import {AbsoluteFill, Audio, Easing, Img, Sequence, interpolate, staticFile, useCurrentFrame} from 'remotion';
import {Akun, Debu, EMAS, H, Kantong, Kertas, Subtitle, W, clamp, ez, tangan} from './UjiKarakter';
import {H0, Langit, LantaiSiang, LatarRumah2, PalemSudut, proj} from './UjiKedalaman';
import {PoseY} from './TokohYaw';
import {TokohDetail} from './TokohDetail';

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

const AdeganMasjid: React.FC<{babak: 1 | 2; offset?: number}> = ({babak, offset = 0}) => {
  const fr = useCurrentFrame() + offset;
  const f = babak === 1 ? Math.min(fr, 100) : Math.max(fr, 101);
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
  const opAdeganMata = 1;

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
          <TokohDetail id="s1a" f={f} x={T1.X} y={T1.Y} skala={T1.s} arah={1} yaw={90} gamis="#7B6A52" kepala="sorban" jenggot pose={diam} jalan={0.8} />
          <TokohDetail id="s1b" f={f} x={T2.X} y={T2.Y} skala={T2.s} arah={-1} yaw={90} gamis="#6C7F7A" kepala="peci" pose={diam} jalan={0.8} />
        </g>
        <TokohDetail id="s1l" f={f} x={L.X} y={L.Y} skala={L.s} arah={-1} yaw={40} gamis="#6B5A3A" kain="#E4D7BC" kepala="sorban" jenggot pose={poseL} />
        <TokohDetail id="s1y" f={f} x={Y.X} y={Y.Y} skala={Y.s} arah={1} yaw={yawY} gamis="#5C4434" kepala="sorban" pose={poseY} jalan={jalan} />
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
        <TokohDetail id="s2l" f={f2} x={L.X} y={L.Y} skala={L.s} arah={-1} yaw={40} gamis="#6B5A3A" kain="#E4D7BC" kepala="sorban" jenggot pose={poseL} />
        <TokohDetail id="s2m" f={f2} x={M.X} y={M.Y} skala={M.s} arah={1} yaw={yawM} gamis="#3F6A6A" kain="#D8CDB8" kepala="peci" pose={poseM} jalan={jalan} />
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
  const A: T = [700, 1060];
  const B: T = [520, 990];
  const C: T = [260, 960];
  const D: T = [215, 640];
  const t = ez(fp, 4, 66, 0, 1, Easing.inOut(Easing.sin));
  const pos = bez(t, A, B, C, D);
  const pos2 = bez(Math.min(1, t + 0.02), A, B, C, D);
  const dxw = pos2[0] - pos[0];
  const dyw = pos2[1] - pos[1];
  const jalanY = t > 0 && t < 1 ? 1 : 0;
  const tiltDeg = lerp(60, 47, ez(fp, 0, 88, 0, 1, Easing.inOut(Easing.sin)));
  const th = (tiltDeg * Math.PI) / 180;
  const P = 1800;
  const dive = ez(fp, 66, 88, 0, 1, Easing.inOut(Easing.cubic));
  const kam: T = [lerp(lerp(650, 430, ez(fp, 0, 66, 0, 1, Easing.inOut(Easing.sin))), 250, dive), lerp(lerp(1080, 800, ez(fp, 0, 66, 0, 1, Easing.inOut(Easing.sin))), 700, dive)];
  const zoomK = 1.12 + 0.2 * dive;
  const pg = (x: number, y: number) => {
    const X = x - kam[0];
    const Y = y - kam[1];
    const Z1 = Y * Math.sin(th);
    const s = P / (P - Z1);
    return {x: 540 + X * s, y: 960 + Y * Math.cos(th) * s, s};
  };
  const kv = Math.sin(th);
  const lenteraP = 0.6 + Math.sin(fp / 6) * 0.25;

  type Kot = {x0: number; y0: number; x1: number; y1: number; h: number};
  const kotak = (b: Kot) => {
    const p00 = pg(b.x0, b.y0), p10 = pg(b.x1, b.y0), p11 = pg(b.x1, b.y1), p01 = pg(b.x0, b.y1);
    const up = (p: {s: number}) => b.h * p.s * kv;
    return {p00, p10, p11, p01, u00: up(p00), u10: up(p10), u11: up(p11), u01: up(p01)};
  };
  const poly = (pts: [number, number][]) => pts.map((q) => `${q[0].toFixed(1)},${q[1].toFixed(1)}`).join(' ');
  const Bangunan: React.FC<{b: Kot; dinding: string; sisi: string; atap: string; jendela?: boolean; lengkung?: number; pintu?: number}> = ({b, dinding, sisi, atap, jendela, lengkung = 0, pintu}) => {
    const k = kotak(b);
    const front: [number, number][] = [[k.p01.x, k.p01.y], [k.p11.x, k.p11.y], [k.p11.x, k.p11.y - k.u11], [k.p01.x, k.p01.y - k.u01]];
    const lihatKanan = b.x1 < 540;
    const lihatKiri = b.x0 > 540;
    const samping: [number, number][] | null = lihatKanan
      ? [[k.p10.x, k.p10.y], [k.p11.x, k.p11.y], [k.p11.x, k.p11.y - k.u11], [k.p10.x, k.p10.y - k.u10]]
      : lihatKiri
        ? [[k.p00.x, k.p00.y], [k.p01.x, k.p01.y], [k.p01.x, k.p01.y - k.u01], [k.p00.x, k.p00.y - k.u00]]
        : null;
    const atas: [number, number][] = [[k.p00.x, k.p00.y - k.u00], [k.p10.x, k.p10.y - k.u10], [k.p11.x, k.p11.y - k.u11], [k.p01.x, k.p01.y - k.u01]];
    const F = (u: number, v: number): [number, number] => {
      const bx = lerp(k.p01.x, k.p11.x, u);
      const by = lerp(k.p01.y, k.p11.y, u);
      const hh = lerp(k.u01, k.u11, u);
      return [bx, by - hh * v];
    };
    return (
      <g>
        {samping && <polygon points={poly(samping)} fill={sisi} />}
        <polygon points={poly(front)} fill={dinding} />
        <polygon points={poly(front)} fill="rgba(255,236,200,0.08)" />
        {/* lajur batu */}
        {Array.from({length: 7}, (_, i) => {
          const a = F(0, (i + 1) / 8);
          const c = F(1, (i + 1) / 8);
          return <path key={i} d={`M ${a[0]} ${a[1]} L ${c[0]} ${c[1]}`} stroke="rgba(110,70,30,0.16)" strokeWidth={1.6} />;
        })}
        {lengkung > 0 &&
          Array.from({length: lengkung}, (_, i) => {
            const u0 = (i + 0.18) / lengkung;
            const u1 = (i + 0.82) / lengkung;
            const a = F(u0, 0.1);
            const c = F(u1, 0.1);
            const a2 = F(u0, 0.5);
            const c2 = F(u1, 0.5);
            const m = F((u0 + u1) / 2, 0.82);
            return (
              <g key={i}>
                <path d={`M ${a[0]} ${a[1]} L ${a2[0]} ${a2[1]} Q ${a2[0]} ${F(u0, 0.72)[1]} ${m[0]} ${m[1]} Q ${c2[0]} ${F(u1, 0.72)[1]} ${c2[0]} ${c2[1]} L ${c[0]} ${c[1]} Z`} fill="#4A3220" />
                <path d={`M ${a[0]} ${a[1]} L ${a2[0]} ${a2[1]} Q ${a2[0]} ${F(u0, 0.72)[1]} ${m[0]} ${m[1]}`} stroke="#B78F5E" strokeWidth={3} fill="none" />
                <path d={`M ${m[0]} ${m[1]} Q ${c2[0]} ${F(u1, 0.72)[1]} ${c2[0]} ${c2[1]} L ${c[0]} ${c[1]}`} stroke="#B78F5E" strokeWidth={3} fill="none" />
              </g>
            );
          })}
        {jendela &&
          [0.22, 0.5, 0.78].map((u, i) => {
            const a = F(u - 0.06, 0.38);
            const c = F(u + 0.06, 0.74);
            return (
              <g key={i}>
                <rect x={a[0]} y={c[1]} width={c[0] - a[0]} height={a[1] - c[1]} fill="#3B2614" />
                <rect x={a[0]} y={c[1]} width={c[0] - a[0]} height={a[1] - c[1]} fill="#FFD98A" opacity={0.3 * lenteraP} />
                <path d={`M ${(a[0] + c[0]) / 2} ${c[1]} V ${a[1]} M ${a[0]} ${(a[1] + c[1]) / 2} H ${c[0]}`} stroke="#6E4A2A" strokeWidth={2} />
              </g>
            );
          })}
        {pintu !== undefined && (() => {
          const a = F(pintu - 0.09, 0);
          const c = F(pintu + 0.09, 0.5);
          return (
            <g>
              <rect x={a[0]} y={c[1]} width={c[0] - a[0]} height={a[1] - c[1]} rx={4} fill="#6B4527" />
              <rect x={a[0]} y={c[1]} width={c[0] - a[0]} height={a[1] - c[1]} rx={4} fill="none" stroke="#B88A4A" strokeWidth={3} />
              <circle cx={c[0] - (c[0] - a[0]) * 0.2} cy={(a[1] + c[1]) / 2} r={2.6} fill={EMAS} />
            </g>
          );
        })()}
        <polygon points={poly(atas)} fill={atap} />
        <polygon points={poly(atas)} fill="none" stroke="rgba(90,55,20,0.5)" strokeWidth={3} />
        <polygon points={poly(front)} fill="none" stroke="rgba(90,55,20,0.35)" strokeWidth={2} />
      </g>
    );
  };

  const masjid: Kot = {x0: 460, y0: 180, x1: 1010, y1: 630, h: 230};
  const rumah: Kot = {x0: 40, y0: 250, x1: 350, y1: 590, h: 150};
  const menara: Kot = {x0: 925, y0: 210, x1: 995, y1: 280, h: 420};
  const mAtas = {x: 735, y: 330};
  const kub = pg(mAtas.x, mAtas.y);
  const kubC: T = [kub.x, kub.y - masjid.h * kub.s * kv];
  const kubR = 150 * kub.s;

  const jamaah = Array.from({length: 7}, (_, k) => {
    const a: T = [260 + acak(k) * 760, 1500 + acak(k + 9) * 260];
    const b: T = [660 + acak(k + 3) * 100, 650];
    const u = frac(fp * (0.0085 + acak(k + 5) * 0.004) + acak(k + 7));
    return {x: lerp(a[0], b[0], u), y: lerp(a[1], b[1], u), u, warna: ['#EFE6D2', '#D9CDB4', '#8FA6A0', '#C9B48A'][k % 4], peci: k % 3 === 0};
  });
  const kambing = Array.from({length: 3}, (_, k) => ({
    x: 130 + k * 90 + Math.sin(fp / (40 + k * 9) + k) * 36,
    y: 790 + k * 55 + Math.cos(fp / (47 + k * 7) + k * 2) * 24,
    dir: Math.sin(fp / (40 + k * 9) + k + 1.5) > 0 ? 1 : -1,
  }));
  const palem: [number, number, number][] = [[110, 860, 1], [980, 880, 1.1], [330, 1500, 1.25], [850, 1450, 1]];
  const lentera: [number, number][] = [[430, 700], [1000, 720], [430, 1180]];

  type Item = {y: number; node: React.ReactNode};
  const item: Item[] = [];
  item.push({y: masjid.y1, node: <Bangunan key="mj" b={masjid} dinding="#E4CC9E" sisi="#C8A874" atap="#D9BF8C" lengkung={5} pintu={0.52} />});
  item.push({y: rumah.y1, node: <Bangunan key="rm" b={rumah} dinding="#B38A5E" sisi="#8E6A45" atap="#7A5638" jendela pintu={0.5} />});
  item.push({y: menara.y1, node: <Bangunan key="mn" b={menara} dinding="#E8D3A4" sisi="#C8A874" atap="#D4B882" />});
  palem.forEach(([x, y, sk], i) => {
    const p = pg(x, y);
    const tinggi = 190 * sk * p.s * (0.4 + 0.6 * kv);
    const sway = Math.sin(fp / 22 + i) * 6;
    const puncak: T = [p.x + sway, p.y - tinggi];
    item.push({
      y,
      node: (
        <g key={`pl${i}`}>
          <ellipse cx={p.x + 22 * p.s} cy={p.y + 4} rx={44 * p.s * sk} ry={12 * p.s} fill="rgba(40,20,5,0.28)" />
          <path d={`M ${p.x} ${p.y} Q ${p.x + sway * 0.4 + 10} ${p.y - tinggi * 0.5} ${puncak[0]} ${puncak[1]}`} stroke="#7A5733" strokeWidth={13 * p.s * sk} strokeLinecap="round" fill="none" />
          {Array.from({length: 9}, (_, k) => {
            const ang = (k / 9) * 360 + i * 20 + Math.sin(fp / 24 + i + k * 0.7) * 5;
            return <path key={k} d="M 0 0 Q 55 -30 125 14 Q 60 -4 0 6 Z" fill={k % 2 ? '#4F6B3A' : '#3E5A30'} transform={`translate(${puncak[0]} ${puncak[1]}) rotate(${ang}) scale(${p.s * sk * 1.05} ${p.s * sk * 0.8})`} />;
          })}
          <circle cx={puncak[0]} cy={puncak[1]} r={8 * p.s * sk} fill="#6B4A2A" />
        </g>
      ),
    });
  });
  lentera.forEach(([x, y], i) => {
    const p = pg(x, y);
    const tinggi = 90 * p.s * (0.4 + 0.6 * kv);
    item.push({
      y,
      node: (
        <g key={`lt${i}`}>
          <path d={`M ${p.x} ${p.y} V ${p.y - tinggi}`} stroke="#3A2614" strokeWidth={5 * p.s} />
          <circle cx={p.x} cy={p.y - tinggi} r={34 * p.s} fill="#FFD98A" opacity={0.22 * lenteraP} />
          <rect x={p.x - 7 * p.s} y={p.y - tinggi - 10 * p.s} width={14 * p.s} height={20 * p.s} rx={3} fill="#FFE9B0" />
        </g>
      ),
    });
  });
  kambing.forEach((g, i) => {
    const p = pg(g.x, g.y);
    const sc = p.s * 0.55;
    const kaki = Math.sin(fp / 3 + i) * 3;
    item.push({
      y: g.y,
      node: (
        <g key={`kb${i}`} transform={`translate(${p.x} ${p.y}) scale(${g.dir * sc} ${sc})`}>
          <ellipse cx={4} cy={4} rx={32} ry={8} fill="rgba(40,20,5,0.25)" />
          <path d={`M -14 -18 V 0 M -6 -18 V ${kaki} M 12 -18 V ${-kaki} M 20 -18 V 0`} stroke="#8C6B4B" strokeWidth={5} strokeLinecap="round" />
          <ellipse cx={3} cy={-28} rx={28} ry={16} fill="#EDE3D0" />
          <ellipse cx={0} cy={-24} rx={24} ry={9} fill="rgba(0,0,0,0.08)" />
          <ellipse cx={34} cy={-40} rx={11} ry={9} fill="#D9CDB4" />
          <path d="M 32 -48 L 28 -58 M 38 -48 L 40 -58" stroke="#8C6B4B" strokeWidth={3} strokeLinecap="round" />
        </g>
      ),
    });
  });
  jamaah.forEach((j, i) => {
    const p = pg(j.x, j.y);
    const vis = sm(j.u, 0, 0.06) * (1 - sm(j.u, 0.9, 1));
    item.push({
      y: j.y,
      node: (
        <g key={`jm${i}`} opacity={vis}>
          <TokohDetail id={`jm${i}`} f={fp + i * 7} x={p.x} y={p.y} skala={0.29 * p.s} arah={i % 2 ? 1 : -1} yaw={i % 2 ? 150 : 165} gamis={j.warna} kepala={j.peci ? 'peci' : 'sorban'} pose={diam} jalan={0.9} />
        </g>
      ),
    });
  });
  {
    const m = pg(640, 1090);
    item.push({
      y: 1090,
      node: <TokohDetail key="man" id="bm" f={fp} x={m.x} y={m.y} skala={0.36 * m.s} arah={-1} yaw={100} gamis="#6B5A3A" kain="#E4D7BC" kepala="sorban" jenggot pose={{kanan: [56, -112], kiri: [-60, -112]}} />,
    });
    const y1 = pg(pos[0], pos[1]);
    const yawY = 180 - 78 * (Math.abs(dxw) / (Math.abs(dxw) + Math.abs(dyw) + 0.001));
    item.push({
      y: pos[1],
      node: <TokohDetail key="yz" id="yz" f={fp} x={y1.x} y={y1.y} skala={0.38 * y1.s} arah={dxw < 0 ? -1 : 1} yaw={yawY} gamis="#3F6A6A" kain="#D8CDB8" kepala="peci" pose={diam} jalan={jalanY} />,
    });
    const kb = pg(pos[0], pos[1]);
    item.push({y: pos[1] + 1, node: <Kantong key="kt" x={kb.x - 26 * kb.s} y={kb.y - 120 * kb.s} f={fp} skala={0.28 * kb.s} />});
  }
  item.sort((a, b) => a.y - b.y);

  const jalur = `M ${A[0]} ${A[1]} C ${B[0]} ${B[1]} ${C[0]} ${C[1]} ${D[0]} ${D[1]}`;
  const L = 4000;
  const cakupan = (b: Kot): string => {
    const d = b.h * 0.55;
    return `${b.x0},${b.y0} ${b.x1},${b.y0} ${b.x1 + d},${b.y0 + d * 0.7} ${b.x1 + d},${b.y1 + d * 0.7} ${b.x0 + d},${b.y1 + d * 0.7} ${b.x0},${b.y1}`;
  };
  return (
    <div style={{position: 'absolute', inset: 0, overflow: 'hidden', background: 'linear-gradient(#BCD3DD, #F5DDB4)'}}>
      <div style={{position: 'absolute', inset: 0, transformOrigin: '0 0', transform: `translate(540px 960px) scale(${zoomK}) translate(${-lerp(540, 215, dive)}px ${-lerp(960, 640, dive) * 0.9 - 40 * dive}px)`}}>
        <svg width={W} height={H} style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
          <defs>
            <linearGradient id="tanah3" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#DCC08F" />
              <stop offset="1" stopColor="#C79F6C" />
            </linearGradient>
          </defs>
          <rect x={-2000} y={-3000} width={W + 4000} height={H + 6000} fill="url(#tanah3)" />
          {Array.from({length: 28}, (_, i) =>
            Array.from({length: 30}, (_, j) => {
              const gx = -600 + i * 110;
              const gy = -1500 + j * 110;
              if ((i + j) % 2) return null;
              const a = pg(gx, gy), b = pg(gx + 110, gy), c = pg(gx + 110, gy + 110), d = pg(gx, gy + 110);
              if (c.y < -50 || a.y > H + 50) return null;
              return <polygon key={`${i}-${j}`} points={poly([[a.x, a.y], [b.x, b.y], [c.x, c.y], [d.x, d.y]])} fill="rgba(255,240,205,0.13)" />;
            }),
          )}
          {Array.from({length: 28}, (_, i) => {
            const a = pg(-600 + i * 110, kam[1] - 2600), b = pg(-600 + i * 110, kam[1] + 1500);
            return <path key={`v${i}`} d={`M ${a.x} ${a.y} L ${b.x} ${b.y}`} stroke="rgba(110,70,30,0.17)" strokeWidth={2.5} />;
          })}
          {Array.from({length: 32}, (_, j) => {
            const y = -1500 + j * 110;
            const a = pg(-700, y), b = pg(2400, y);
            return <path key={`h${j}`} d={`M ${a.x} ${a.y} L ${b.x} ${b.y}`} stroke="rgba(110,70,30,0.17)" strokeWidth={2.5} />;
          })}
          {[masjid, rumah, menara].map((b, i) => {
            const d1 = b.h * 0.55, d2 = b.h * 0.4;
            const sh = (d: number, o: number) => {
              const q: [number, number][] = [[b.x0, b.y0], [b.x1, b.y0], [b.x1 + d, b.y0 + d * 0.7], [b.x1 + d, b.y1 + d * 0.7], [b.x0 + d, b.y1 + d * 0.7], [b.x0, b.y1]].map(([x, y]) => {
                const r = pg(x, y);
                return [r.x, r.y] as [number, number];
              });
              return <polygon points={poly(q)} fill={`rgba(40,22,6,${o})`} />;
            };
            return (
              <g key={i}>
                {sh(d1, 0.14)}
                {sh(d2, 0.14)}
              </g>
            );
          })}
          {(() => {
            const a = pg(650, 630), b = pg(820, 630), c = pg(820, 690), d = pg(650, 690);
            return <polygon points={poly([[a.x, a.y], [b.x, b.y], [c.x, c.y], [d.x, d.y]])} fill="#CDAE7B" />;
          })()}
          {(() => {
            const pts = Array.from({length: 24}, (_, k) => bez(k / 23, A, B, C, D)).map(([x, y]) => {
              const r = pg(x, y);
              return `${r.x.toFixed(1)},${r.y.toFixed(1)}`;
            });
            const pr = pg(560, 820);
            return (
              <g>
                <polyline points={pts.join(' ')} stroke="rgba(120,80,30,0.2)" strokeWidth={22 * pr.s} fill="none" strokeLinecap="round" strokeLinejoin="round" />
                <polyline points={pts.join(' ')} stroke={EMAS} strokeWidth={5 * pr.s} fill="none" strokeLinecap="round" strokeDasharray="4 20" opacity={0.5 * sm(fp, 2, 12)} />
                <ellipse cx={pr.x} cy={pr.y} rx={50 * pr.s} ry={50 * pr.s * Math.cos(th)} fill="#B78F5E" />
                <ellipse cx={pr.x} cy={pr.y} rx={42 * pr.s} ry={42 * pr.s * Math.cos(th)} fill="#7FA9BC" />
                {[0, 1, 2].map((k) => {
                  const u = frac(fp / 36 + k / 3);
                  return <ellipse key={k} cx={pr.x} cy={pr.y} rx={(8 + u * 32) * pr.s} ry={(8 + u * 32) * pr.s * Math.cos(th)} fill="none" stroke="rgba(255,255,255,0.75)" strokeWidth={3} opacity={1 - u} />;
                })}
              </g>
            );
          })()}
          {Array.from({length: 16}, (_, k) => {
            const tk = t - (k + 1) * 0.035;
            if (tk < 0) return null;
            const q = bez(tk, A, B, C, D);
            const q2 = bez(Math.min(1, tk + 0.01), A, B, C, D);
            const a2 = Math.atan2(q2[0] - q[0], -(q2[1] - q[1]));
            const sisi = k % 2 ? 1 : -1;
            const r = pg(q[0] + Math.cos(a2) * 12 * sisi, q[1] + Math.sin(a2) * 12 * sisi);
            return <ellipse key={k} cx={r.x} cy={r.y} rx={6 * r.s} ry={11 * r.s * Math.cos(th)} fill="#6E4A2A" opacity={0.38 * (1 - k / 16)} />;
          })}
          {[0, 1, 2].map((i) => {
            const r = pg(((fp * 5 + i * 620) % (W + 1400)) - 500, 300 + i * 560 + Math.sin(fp / 40 + i) * 20);
            return <ellipse key={`aw${i}`} cx={r.x} cy={r.y} rx={330 * r.s} ry={190 * r.s * Math.cos(th)} fill="rgba(40,30,10,0.13)" />;
          })}
        </svg>
        <svg width={W} height={H} style={{position: 'absolute', inset: 0, zIndex: 2, overflow: 'visible'}}>
          <defs>
            <radialGradient id="kubah3" cx="0.35" cy="0.3" r="0.85">
              <stop offset="0" stopColor="#F2DDA6" />
              <stop offset="0.6" stopColor="#C9A062" />
              <stop offset="1" stopColor="#8E6532" />
            </radialGradient>
          </defs>
          {item.map((it) => it.node)}
          {/* kubah dan menara dari belakang bangunan */}
          <g>
            <ellipse cx={kubC[0]} cy={kubC[1]} rx={kubR * 1.02} ry={kubR * 1.02 * Math.cos(th)} fill="#B88A4A" />
            <path d={`M ${kubC[0] - kubR} ${kubC[1]} A ${kubR} ${kubR * 0.95} 0 0 1 ${kubC[0] + kubR} ${kubC[1]} Z`} fill="url(#kubah3)" />
            {Array.from({length: 6}, (_, i) => (
              <path key={i} d={`M ${kubC[0]} ${kubC[1] - kubR * 0.95} Q ${kubC[0] + (i - 2.5) * kubR * 0.36} ${kubC[1] - kubR * 0.5} ${kubC[0] + (i - 2.5) * kubR * 0.4} ${kubC[1]}`} stroke="rgba(110,70,20,0.3)" strokeWidth={3} fill="none" />
            ))}
            <circle cx={kubC[0]} cy={kubC[1] - kubR * 1.05} r={9 * kub.s} fill={EMAS} />
            <path d={`M ${kubC[0]} ${kubC[1] - kubR * 1.05} v ${-24 * kub.s}`} stroke={EMAS} strokeWidth={4 * kub.s} />
          </g>
          {(() => {
            const k = kotak(menara);
            const c: T = [(k.p00.x + k.p11.x) / 2, (k.p00.y + k.p11.y) / 2 - k.u00];
            const r = 40 * k.p00.s;
            return (
              <g>
                <rect x={c[0] - r * 1.3} y={c[1] + 0.2 * k.u00 * -0.5} width={r * 2.6} height={10 * k.p00.s} fill="#B78F5E" />
                <path d={`M ${c[0] - r} ${c[1]} Q ${c[0]} ${c[1] - r * 2.4} ${c[0] + r} ${c[1]} Z`} fill="url(#kubah3)" />
                <circle cx={c[0]} cy={c[1] - r * 1.45} r={7 * k.p00.s} fill={EMAS} />
              </g>
            );
          })()}
          <Debu f={fp} jumlah={16} />
        </svg>
      </div>
      <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(rgba(245,221,180,0.55), rgba(245,221,180,0) 28%)'}} />
      <div style={{position: 'absolute', inset: 0, background: `linear-gradient(100deg, rgba(255,240,200,0) ${((fp * 0.9) % 140) - 30}%, rgba(255,240,200,0.10) ${((fp * 0.9) % 140) - 10}%, rgba(255,240,200,0) ${((fp * 0.9) % 140) + 10}%)`}} />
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
        <TokohDetail id="s3m" f={g} x={M.X} y={M.Y} skala={M.s} arah={-1} yaw={38} gamis="#3F6A6A" kain="#D8CDB8" kepala="peci" pose={poseM} />
        <Kantong x={hM[0]} y={hM[1] + 6} f={g} skala={M.s * 0.62} />
        <g opacity={1 - 0.6 * sembunyiY}>
          <TokohDetail id="s3y" f={g} x={Y.X} y={Y.Y} skala={Y.s} arah={1} yaw={150} gamis="#5C4434" kepala="sorban" jenggot pose={poseY} />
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


// Transisi "balik halaman kitab": adegan lama menjadi halaman bergambar (berbingkai kertas) yang dibalik dari kanan ke kiri,
// menyingkap adegan berikutnya. Menandakan bahwa kisah ini hidup dari lembaran kitab.
export const Halaman: React.FC<{a: number; b: number; children: React.ReactNode}> = ({a, b, children}) => {
  const f = useCurrentFrame();
  if (f >= b) return null;
  const t = ez(f, a, b, 0, 1, Easing.inOut(Easing.cubic));
  const bingkai = ez(f, a - 4, a + 6, 0, 1);
  const deg = -t * 100;
  const tepi = W * Math.cos((t * 100 * Math.PI) / 180);
  return (
    <AbsoluteFill style={{perspective: 2600}}>
      {t > 0 && (
        <div style={{position: 'absolute', top: 0, bottom: 0, left: Math.max(0, tepi), width: 320, background: `linear-gradient(90deg, rgba(25,12,2,${0.42 * (1 - t)}), rgba(25,12,2,0))`}} />
      )}
      <div style={{position: 'absolute', inset: 0, transformOrigin: '0% 50%', transform: `rotateY(${deg}deg)`, backfaceVisibility: 'hidden', overflow: 'hidden'}}>
        {children}
        <div style={{position: 'absolute', inset: 0, opacity: bingkai, border: '44px solid #E9DAB8', boxShadow: 'inset 0 0 60px rgba(90,50,10,0.55)', boxSizing: 'border-box'}} />
        <div style={{position: 'absolute', inset: 44, opacity: bingkai, border: '4px solid #B8893A', boxSizing: 'border-box'}} />
        <div style={{position: 'absolute', inset: 56, opacity: bingkai, border: '2px solid rgba(184,137,58,0.7)', boxSizing: 'border-box'}} />
        {[[44, 44], [W - 44, 44], [44, H - 44], [W - 44, H - 44]].map(([x, y], i) => (
          <div key={i} style={{position: 'absolute', left: x - 18, top: y - 18, width: 36, height: 36, borderRadius: 18, background: '#B8893A', opacity: bingkai, boxShadow: '0 0 0 5px #E9DAB8, inset 0 0 0 7px #E9DAB8'}} />
        ))}
        <div style={{position: 'absolute', inset: 0, background: `linear-gradient(90deg, rgba(20,8,0,${0.55 * t}), rgba(20,8,0,0) 75%)`, pointerEvents: 'none'}} />
        <div style={{position: 'absolute', inset: 0, background: `linear-gradient(90deg, rgba(255,240,200,0), rgba(255,240,200,${0.25 * t}))`, pointerEvents: 'none'}} />
      </div>
    </AbsoluteFill>
  );
};

export const KertasPNG: React.FC = () => (
  <Img src={staticFile('brand/kertas.png')} style={{position: 'absolute', inset: 0, width: W, height: H, mixBlendMode: 'multiply', opacity: 0.8, pointerEvents: 'none'}} />
);

/* ------------------------------------------------------------------ KOMPOSISI */

export const UjiTenang3: React.FC = () => {
  const frame = useCurrentFrame();
  const redup = interpolate(frame, [372, 389], [1, 0], clamp);
  return (
    <AbsoluteFill style={{background: '#1a100a'}}>
      <Audio src={staticFile('narasi/hadist-40-elevenlabs/narasi-lengkap.mp3')} trimBefore={460} trimAfter={460 + 389} />
      <Sequence from={281} durationInFrames={108} layout="none">
        <AbsoluteFill>
          <Interior />
        </AbsoluteFill>
      </Sequence>
      <Sequence from={218} durationInFrames={90} layout="none">
        <Halaman a={66} b={88}>
          <AbsoluteFill>
            <Burung />
          </AbsoluteFill>
        </Halaman>
      </Sequence>
      <Sequence from={90} durationInFrames={160} layout="none">
        <Halaman a={134} b={156}>
          <AbsoluteFill>
            <AdeganMasjid babak={2} offset={90} />
          </AbsoluteFill>
        </Halaman>
      </Sequence>
      <Sequence from={0} durationInFrames={112} layout="none">
        <Halaman a={90} b={110}>
          <AbsoluteFill>
            <AdeganMasjid babak={1} />
          </AbsoluteFill>
        </Halaman>
      </Sequence>
      <KertasPNG />
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 55%, rgba(20,8,0,0.45) 100%)'}} />
      <Akun />
      <Subtitle />
      <AbsoluteFill style={{background: '#1a100a', opacity: 1 - redup}} />
    </AbsoluteFill>
  );
};
