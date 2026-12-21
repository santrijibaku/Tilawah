// PERCOBAAN gaya isometrik (referensi: kota 2.5D, kamera udara yang bergeser & menukik, label menempel di benda).
// Tokoh tetap model lama (Tokoh / TokohDuduk rinci, tanpa wajah). Teks, kartu & header tetap gaya lama.
// Dipakai lewat komposisi "HadistIso" untuk video 45 (Riyadus Shalihin no. 10).
import React from 'react';
import {Easing, interpolate, spring, useCurrentFrame} from 'remotion';
import {TEXT_FONT} from './fonts';
import {AlasGelap, H, HORIZON, Tokoh, TokohDuduk, W} from './ilustrasi';
import {HatiCahaya, Kilau, klem} from './adeganNiat';

/* ---------------- proyeksi & kamera ---------------- */

type Kam = [number, number, number, number, number]; // t(0-1), x, y, zoom, tilt(0 iso .. 1 hampir tegak)
const C = Math.SQRT1_2;
const proyeksi = (tilt: number) => {
  const k = 0.5 + 0.45 * tilt;
  const hz = Math.sqrt(1 - k * k);
  return (x: number, y: number, z = 0): [number, number] => [(x - y) * C, (x + y) * C * k - z * hz];
};
const PUSAT_LAYAR: [number, number] = [540, 1100]; // di bawah kartu, di atas teks

const kameraPada = (kam: Kam[], t: number) => {
  let i = 0;
  while (i < kam.length - 2 && t > kam[i + 1][0]) i++;
  const a = kam[i], b = kam[Math.min(i + 1, kam.length - 1)];
  const p = b[0] === a[0] ? 1 : Easing.inOut(Easing.quad)(Math.min(1, Math.max(0, (t - a[0]) / (b[0] - a[0]))));
  return a.map((v, j) => v + (b[j] - v) * p).slice(1) as [number, number, number, number];
};

const terang = (hex: string, f: number) => {
  const n = parseInt(hex.slice(1), 16);
  const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => Math.max(0, Math.min(255, Math.round(f > 1 ? v + (255 - v) * (f - 1) : v * f))));
  return `rgb(${c.join(',')})`;
};
const poli = (pts: [number, number][]) => pts.map((p) => p.join(' ')).join(' ');

/* ---------------- isi dunia ---------------- */

type Kotak = {x: number; y: number; w: number; d: number; h: number; z0?: number; warna: string; pintu?: number; jendela?: boolean; atapHijau?: boolean; alpha?: number; hiasan?: number};

const RUMAH: Kotak[] = [
  {x: -640, y: 200, w: 180, d: 140, h: 110, warna: '#C9A271', pintu: -550, jendela: true},
  {x: -860, y: 180, w: 160, d: 150, h: 90, warna: '#BE9662', pintu: -780, jendela: true, atapHijau: true},
  {x: -420, y: 160, w: 150, d: 170, h: 95, warna: '#D2AE7C', pintu: -345, jendela: true},
  {x: -200, y: 190, w: 170, d: 140, h: 120, warna: '#B98449', pintu: -115, jendela: true},
  {x: 20, y: 200, w: 150, d: 130, h: 85, warna: '#C9A271', pintu: 95, jendela: true, atapHijau: true},
  {x: -760, y: 520, w: 160, d: 140, h: 70, warna: '#BE9662', jendela: true},
  {x: -440, y: 450, w: 160, d: 160, h: 80, warna: '#D2AE7C', jendela: true},
  {x: -220, y: 450, w: 190, d: 150, h: 115, warna: '#C49A63', jendela: true, atapHijau: true},
  {x: 30, y: 450, w: 160, d: 140, h: 90, warna: '#B98449', jendela: true},
  {x: 440, y: 450, w: 180, d: 160, h: 100, warna: '#C9A271', jendela: true},
  {x: 440, y: 120, w: 170, d: 180, h: 95, warna: '#BE9662', jendela: true, atapHijau: true},
  {x: 440, y: -200, w: 160, d: 170, h: 110, warna: '#D2AE7C', jendela: true},
  {x: 120, y: -200, w: 150, d: 170, h: 85, warna: '#C49A63', jendela: true},
  {x: 640, y: -560, w: 160, d: 190, h: 100, warna: '#C9A271', jendela: true},
  {x: -60, y: -600, w: 170, d: 170, h: 95, warna: '#BE9662', jendela: true, atapHijau: true},
];
// Masjid Nabawi sederhana: dinding bata lumpur, bagian beratap pelepah kurma di utara, halaman terbuka
const MJ = {x: 180, y: -760, w: 360, d: 420};
const MASJID: Kotak[] = [
  {x: MJ.x, y: MJ.y, w: MJ.w, d: 14, h: 48, warna: '#B88D5C'},
  {x: MJ.x, y: MJ.y, w: 14, d: MJ.d, h: 48, warna: '#B88D5C'},
  {x: MJ.x + MJ.w - 14, y: MJ.y, w: 14, d: MJ.d, h: 48, warna: '#B88D5C'},
  {x: MJ.x, y: MJ.y + MJ.d - 14, w: 150, d: 14, h: 48, warna: '#B88D5C'},
  {x: MJ.x + 210, y: MJ.y + MJ.d - 14, w: 150, d: 14, h: 48, warna: '#B88D5C'},
  ...[0, 1, 2, 3, 4].map((i) => ({x: MJ.x + 30 + i * 70, y: MJ.y + 130, w: 10, d: 10, h: 72, warna: '#7A5634'})),
  {x: MJ.x, y: MJ.y, w: MJ.w, d: 150, h: 6, z0: 72, warna: '#6E7B3C', alpha: 0.92},
];
const POHON: [number, number][] = [[-900, 0], [-760, 420], [-260, 650], [300, 620], [700, 300], [760, -120], [-120, -300], [40, -880], [700, -820], [-500, -200]];
const JALUR: [number, number][] = [[-550, 345], [-550, 380], [350, 380], [350, -330], [350, -430]];
const WUDHU: [number, number] = [-610, 395];


/* ---------------- kota tambahan (otomatis, deterministik) ---------------- */
const acak = (i: number) => {
  const v = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
  return v - Math.floor(v);
};
type Kotak4 = [number, number, number, number];
const tabrak = (a: Kotak4, b: Kotak4) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];
const TERPAKAI: Kotak4[] = [
  ...RUMAH.map((k) => [k.x - 30, k.y - 30, k.x + k.w + 30, k.y + k.d + 30] as Kotak4),
  [MJ.x - 90, MJ.y - 90, MJ.x + MJ.w + 90, MJ.y + MJ.d + 90],
  ...JALUR.slice(0, -1).map(([ax, ay], i) => {
    const [bx, by] = JALUR[i + 1];
    return [Math.min(ax, bx) - 75, Math.min(ay, by) - 75, Math.max(ax, bx) + 75, Math.max(ay, by) + 75] as Kotak4;
  }),
  [WUDHU[0] - 80, WUDHU[1] - 80, WUDHU[0] + 80, WUDHU[1] + 80],
  // lapangan pasar & sumur
  [560, -40, 960, 330],
  [-360, -360, -120, -140],
];
const WARNA_RUMAH = ['#C9A271', '#BE9662', '#D2AE7C', '#C49A63', '#B98449', '#D8B98A', '#AF8452'];
type Isi = {jenis: 'rumah'; k: Kotak} | {jenis: 'tenda'; x: number; y: number; w: number; d: number; h: number; warna: string} | {jenis: 'kebun'; x: number; y: number; w: number; d: number};
const ISI_KOTA: Isi[] = [];
{
  let n = 0;
  for (let gx = -1700; gx <= 1500; gx += 215) {
    for (let gy = -1700; gy <= 1300; gy += 205) {
      n++;
      const r1 = acak(n), r2 = acak(n + 500), r3 = acak(n + 900);
      const x = gx + (r1 - 0.5) * 50, y = gy + (r2 - 0.5) * 50;
      const w = 120 + Math.round(r3 * 70), d = 110 + Math.round(r1 * 60);
      if (TERPAKAI.some((t) => tabrak([x - 15, y - 15, x + w + 15, y + d + 15], t))) continue;
      const pilih = acak(n + 1300);
      const jauh = Math.abs(gx) + Math.abs(gy) > 1900;
      if (jauh && pilih < 0.35) ISI_KOTA.push({jenis: 'tenda', x, y, w: w * 0.8, d: d * 0.7, h: 55 + r2 * 20, warna: ['#E8DCC2', '#6B4A3A', '#D9C7A0', '#8A5A3A'][n % 4]});
      else if (pilih < 0.12) ISI_KOTA.push({jenis: 'kebun', x, y, w, d});
      else ISI_KOTA.push({jenis: 'rumah', k: {x, y, w, d, h: 70 + Math.round(r2 * 70), warna: WARNA_RUMAH[n % WARNA_RUMAH.length], jendela: true, atapHijau: r3 > 0.68, pintu: r1 > 0.4 ? x + w * 0.5 : undefined, hiasan: n}});
      TERPAKAI.push([x, y, x + w, y + d]);
    }
  }
}
const POHON_EXTRA: [number, number][] = Array.from({length: 70}).map((_, i): [number, number] => [-1800 + acak(i + 3000) * 3400, -1800 + acak(i + 4000) * 3200])
  .filter(([x, y]) => !TERPAKAI.some((t) => tabrak([x - 20, y - 20, x + 20, y + 20], t)));
const PASAR: {x: number; y: number; warna: string}[] = [0, 1, 2, 3, 4, 5].map((i) => ({x: 600 + (i % 3) * 120, y: 0 + Math.floor(i / 3) * 170, warna: ['#B5473A', '#2F6B6B', '#C98A2E', '#6B3F7A', '#3F7A4A', '#B5473A'][i]}));
const SUMUR: [number, number] = [-240, -250];
const UNTA: [number, number, number][] = [[880, 260, 0], [930, 210, 1], [-1050, 650, 2], [1000, -400, 3], [-300, 900, 4]];
const KAMBING: [number, number][] = [[-280, -170], [-210, -180], [-330, -200], [700, 600], [740, 640], [-1100, 300]];

const titikJalur = (d: number): [number, number, number] => {
  let sisa = Math.max(0, d);
  for (let i = 0; i < JALUR.length - 1; i++) {
    const [ax, ay] = JALUR[i], [bx, by] = JALUR[i + 1];
    const l = Math.hypot(bx - ax, by - ay);
    if (sisa <= l) return [ax + ((bx - ax) * sisa) / l, ay + ((by - ay) * sisa) / l, i];
    sisa -= l;
  }
  const [x, y] = JALUR[JALUR.length - 1];
  return [x, y, JALUR.length - 2];
};
const PANJANG = JALUR.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - JALUR[i][0], p[1] - JALUR[i][1]), 0);
const JEJAK = Array.from({length: 24}).map((_, i) => 70 + i * ((PANJANG - 160) / 23));

/* ---------------- label (ruang layar) ---------------- */

const Label: React.FC<{x: number; y: number; isi: string; jenis?: 'gelap' | 'naik' | 'turun' | 'emas'; mulai?: number; tinggi?: number}> = ({x, y, isi, jenis = 'gelap', mulai = 0, tinggi = 90}) => {
  const f = useCurrentFrame();
  const p = spring({frame: f - mulai, fps: 30, config: {damping: 13}});
  if (p <= 0.01) return null;
  const warna = {gelap: ['#1E1710', '#F2C46D', '#FBF3E2'], naik: ['#2F6B4A', '#BFE3C6', '#FFFFFF'], turun: ['#8A3A32', '#F2B8A8', '#FFFFFF'], emas: ['#F2C46D', '#8E6A3A', '#2A1E12']}[jenis];
  const lebar = isi.length * 23 + 56;
  return (
    <g transform={`translate(${x} ${y}) scale(${p})`}>
      <line x1={0} y1={0} x2={0} y2={-tinggi + 30} stroke={warna[1]} strokeWidth={4} />
      <circle cx={0} cy={0} r={8} fill={warna[1]} />
      <rect x={-lebar / 2} y={-tinggi - 30} width={lebar} height={60} rx={30} fill={warna[0]} stroke={warna[1]} strokeWidth={4} />
      <text x={0} y={-tinggi + 10} textAnchor="middle" fontFamily={TEXT_FONT} fontWeight={800} fontSize={32} letterSpacing={1.5} fill={warna[2]}>{isi}</text>
    </g>
  );
};

/* ---------------- dunia ---------------- */

type LabelDunia = {x: number; y: number; z?: number; isi: string; jenis?: 'gelap' | 'naik' | 'turun' | 'emas'; mulai?: number; tinggi?: number; ikutJalan?: boolean};

type IsoProps = {
  durasi: number;
  kam?: Kam[];
  ikut?: {zoom: number; tilt: number}; // kamera mengikuti pejalan
  jalan?: [number, number];
  diam?: [number, number] | 'duduk';
  jejak?: 'hitung' | 'naik' | 'turun' | 'semua';
  jamaah?: boolean;
  malam?: boolean;
  hati?: boolean;
  wudhu?: boolean;
  label?: LabelDunia[];
  ukur?: string;
};

const Kota: React.FC<IsoProps> = ({durasi, kam = [[0, 0, 0, 1, 0.2], [1, 0, 0, 1, 0.2]], ikut, jalan, diam, jejak, jamaah, malam, hati, wudhu, label = [], ukur}) => {
  const f = useCurrentFrame();
  const t = Math.min(1, f / Math.max(1, durasi));
  const dJalan = jalan ? interpolate(t, [0, 0.92], jalan, klem) : 0;
  const [wx, wy, seg] = jalan ? titikJalur(dJalan) : diam && diam !== 'duduk' ? [diam[0], diam[1], 0] : [MJ.x + 180, MJ.y + 200, 0];
  let [cx, cy, zoom, tilt] = kameraPada(kam, t);
  if (ikut) [cx, cy, zoom, tilt] = [wx, wy, ikut.zoom, ikut.tilt];
  const P = proyeksi(tilt);
  const [px, py] = P(cx, cy);
  const keLayar = (x: number, y: number, z = 0): [number, number] => {
    const [a, b] = P(x, y, z);
    return [PUSAT_LAYAR[0] + (a - px) * zoom, PUSAT_LAYAR[1] + (b - py) * zoom];
  };

  // --- gambar kotak 3 sisi
  const kotak = (k: Kotak, kunci: string) => {
    const z0 = k.z0 ?? 0, z1 = z0 + k.h;
    const A = (x: number, y: number, z: number) => P(x, y, z);
    const atas = [A(k.x, k.y, z1), A(k.x + k.w, k.y, z1), A(k.x + k.w, k.y + k.d, z1), A(k.x, k.y + k.d, z1)];
    const selatan = [A(k.x, k.y + k.d, z0), A(k.x + k.w, k.y + k.d, z0), A(k.x + k.w, k.y + k.d, z1), A(k.x, k.y + k.d, z1)];
    const timur = [A(k.x + k.w, k.y, z0), A(k.x + k.w, k.y + k.d, z0), A(k.x + k.w, k.y + k.d, z1), A(k.x + k.w, k.y, z1)];
    const yS = k.y + k.d, xT = k.x + k.w;
    return (
      <g key={kunci} opacity={k.alpha ?? 1}>
        <polygon points={poli(selatan)} fill={terang(k.warna, 0.86)} />
        <polygon points={poli(timur)} fill={terang(k.warna, 0.68)} />
        <polygon points={poli(atas)} fill={k.atapHijau ? '#7A8A48' : terang(k.warna, 1.12)} />
        {k.h > 60 && z0 === 0 && (
          <>
            {/* bata */}
            {[0.3, 0.55, 0.8].map((r) => (
              <polyline key={r} points={poli([A(k.x, yS, z1 * r), A(xT, yS, z1 * r)])} stroke="#000" strokeOpacity={0.06} strokeWidth={2} />
            ))}
            {/* tepi atap */}
            <polyline points={poli([A(k.x, yS, z1), A(xT, yS, z1), A(xT, k.y, z1)])} fill="none" stroke={terang(k.warna, 1.25)} strokeWidth={3} />
          </>
        )}
        {k.hiasan !== undefined && !k.atapHijau && (() => {
          const hs = k.hiasan;
          const m = 10;
          const dalam = [A(k.x + m, k.y + m, z1), A(k.x + k.w - m, k.y + m, z1), A(k.x + k.w - m, k.y + k.d - m, z1), A(k.x + m, k.y + k.d - m, z1)];
          return (
            <>
              <polygon points={poli(dalam)} fill={terang(k.warna, 0.97)} />
              {acak(hs + 7) > 0.4 && [0, 1].map((j) => {
                const [gx2, gy2] = A(k.x + 30 + j * 26, k.y + 30, z1);
                return <g key={j}><ellipse cx={gx2} cy={gy2 - 10} rx={10} ry={13} fill="#A85E38" /><ellipse cx={gx2} cy={gy2 - 22} rx={5} ry={2} fill="#5A3020" /></g>;
              })}
              {acak(hs + 11) > 0.55 && (
                <>
                  <polyline points={poli([A(k.x + k.w * 0.3, k.y + k.d * 0.6, z1 + 30), A(k.x + k.w * 0.85, k.y + k.d * 0.6, z1 + 30)])} stroke="#5B3E25" strokeWidth={2} />
                  {[0.4, 0.55, 0.7].map((r, j) => {
                    const [cx2, cy2] = A(k.x + k.w * r, k.y + k.d * 0.6, z1 + 30);
                    return <rect key={j} x={cx2 - 7} y={cy2} width={14} height={18} fill={['#E8DCC2', '#7AA0B5', '#C46A4A'][j]} />;
                  })}
                </>
              )}
              {acak(hs + 13) > 0.5 && (
                <polygon points={poli([A(xT, k.y + k.d * 0.2, z1), A(xT, k.y + k.d * 0.2 + 22, z1), A(xT, k.y + k.d * 0.75 + 22, 0), A(xT, k.y + k.d * 0.75, 0)])} fill={terang(k.warna, 0.8)} stroke={terang(k.warna, 0.55)} strokeWidth={2} />
              )}
            </>
          );
        })()}
        {k.pintu !== undefined && (
          <polygon points={poli([A(k.pintu - 13, yS, 0), A(k.pintu + 13, yS, 0), A(k.pintu + 13, yS, 44), A(k.pintu - 13, yS, 44)])} fill="#5B3E25" />
        )}
        {k.jendela && [0.3, 0.7].map((r) => {
          const yy = k.y + k.d * r;
          return <polygon key={r} points={poli([A(xT, yy - 10, z1 * 0.55), A(xT, yy + 10, z1 * 0.55), A(xT, yy + 10, z1 * 0.75), A(xT, yy - 10, z1 * 0.75)])} fill={malam ? '#FFD98A' : '#4A3220'} opacity={malam ? 0.9 : 0.7} />;
        })}
        {k.atapHijau && [0.25, 0.5, 0.75].map((r) => (
          <polyline key={r} points={poli([A(k.x + k.w * r, k.y, z1), A(k.x + k.w * r, k.y + k.d, z1)])} stroke="#5E6A30" strokeWidth={3} />
        ))}
      </g>
    );
  };

  // --- billboard: tokoh berdiri / duduk / pohon kurma
  const sk = 0.15;
  const orang = (x: number, y: number, kunci: string, isi: React.ReactNode, duduk?: boolean) => {
    const [sx, sy] = P(x, y);
    return (
      <g key={kunci} transform={`translate(${sx} ${sy}) scale(${sk}) translate(0 ${-(HORIZON + (duduk ? 170 : 150))})`}>{isi}</g>
    );
  };
  const pohon = (x: number, y: number, i: number) => {
    const [sx, sy] = P(x, y);
    const g = Math.sin(f / 30 + i) * 3;
    return (
      <g key={`p${i}`} transform={`translate(${sx} ${sy})`}>
        <ellipse cx={0} cy={0} rx={34} ry={12} fill="#000" opacity={0.15} />
        <path d="M -5 0 Q 6 -60 0 -120 L 8 -120 Q 14 -60 6 0 Z" fill="#7A5634" />
        <g transform={`translate(4 -120) rotate(${g})`}>
          {[-160, -120, -80, -40, 0, 30].map((a, j) => (
            <path key={j} d="M0 0 Q 30 -18 64 4 Q 34 -4 0 0 Z" fill={j % 2 ? '#3E6B3A' : '#4C7F45'} transform={`rotate(${a})`} />
          ))}
        </g>
      </g>
    );
  };

  // --- urutkan objek dari belakang ke depan
  type Obj = {kunci: number; el: React.ReactNode};
  const objek: Obj[] = [];
  RUMAH.forEach((k, i) => objek.push({kunci: k.x + k.w / 2 + k.y + k.d / 2, el: kotak(k, `r${i}`)}));
  MASJID.forEach((k, i) => objek.push({kunci: k.z0 ? 1e6 * 0 + k.x + k.y + k.w + k.d + 400 : k.x + k.w / 2 + k.y + k.d / 2, el: kotak(k, `m${i}`)}));
  POHON.forEach(([x, y], i) => objek.push({kunci: x + y, el: pohon(x, y, i)}));
  POHON_EXTRA.forEach(([x, y], i) => objek.push({kunci: x + y, el: pohon(x, y, i + 40)}));
  ISI_KOTA.forEach((o, i) => {
    if (o.jenis === 'rumah') objek.push({kunci: o.k.x + o.k.w / 2 + o.k.y + o.k.d / 2, el: kotak(o.k, `k${i}`)});
    else if (o.jenis === 'tenda') {
      const {x, y, w, d, h, warna} = o;
      objek.push({kunci: x + w / 2 + y + d / 2, el: (
        <g key={`t${i}`}>
          <polygon points={poli([P(x, y + d), P(x + w, y + d), P(x + w, y + d / 2, h), P(x, y + d / 2, h)])} fill={terang(warna, 0.9)} />
          <polygon points={poli([P(x + w, y), P(x + w, y + d), P(x + w, y + d / 2, h)])} fill={terang(warna, 0.7)} />
          <polygon points={poli([P(x + w - 2, y + d * 0.62, 0), P(x + w - 2, y + d * 0.82, 0), P(x + w - 2, y + d * 0.62, h * 0.55)])} fill="#2A1E12" opacity={0.7} />
          {[0.25, 0.5, 0.75].map((r) => <polyline key={r} points={poli([P(x + w * r, y + d, 0), P(x + w * r, y + d / 2, h)])} stroke={terang(warna, 0.7)} strokeWidth={2} />)}
        </g>
      )});
    } else {
      const {x, y, w, d} = o;
      const pagar = [P(x, y), P(x + w, y), P(x + w, y + d), P(x, y + d)];
      objek.push({kunci: x + y - 50, el: (
        <g key={`kb${i}`}>
          <polygon points={poli(pagar)} fill="#B79B62" stroke="#8A6F45" strokeWidth={3} />
          {Array.from({length: 4}).map((_, r) => Array.from({length: 4}).map((__, c) => {
            const [sx, sy] = P(x + 18 + c * ((w - 36) / 3), y + 18 + r * ((d - 36) / 3));
            return <g key={`${r}${c}`}><ellipse cx={sx} cy={sy} rx={13} ry={6} fill="#000" opacity={0.12} /><ellipse cx={sx} cy={sy - 10} rx={12} ry={11} fill={(r + c) % 2 ? '#5E8A45' : '#6E9A50'} /></g>;
          }))}
        </g>
      )});
    }
  });
  // pasar: lapak beratap kain
  PASAR.forEach((l, i) => {
    const {x, y, warna} = l;
    const ayun = Math.sin(f / 20 + i) * 2;
    objek.push({kunci: x + 40 + y + 35, el: (
      <g key={`ps${i}`}>
        {kotak({x, y: y + 20, w: 80, d: 40, h: 30, warna: '#8A6440'}, `psm${i}`)}
        {[[x, y], [x + 80, y], [x + 80, y + 70], [x, y + 70]].map(([px2, py2], j) => <polyline key={j} points={poli([P(px2, py2, 0), P(px2, py2, 70)])} stroke="#5B3E25" strokeWidth={3} />)}
        <polygon points={poli([P(x - 6, y - 6, 72 + ayun), P(x + 86, y - 6, 72 + ayun), P(x + 86, y + 76, 60), P(x - 6, y + 76, 60)])} fill={warna} />
        {[0.2, 0.4, 0.6, 0.8].map((r) => <polyline key={r} points={poli([P(x - 6 + 92 * r, y - 6, 72 + ayun), P(x - 6 + 92 * r, y + 76, 60)])} stroke="#FFF" strokeOpacity={0.35} strokeWidth={6} />)}
        {[0, 1, 2, 3].map((j) => {
          const [gx2, gy2] = P(x + 12 + j * 18, y + 40, 30);
          return <circle key={j} cx={gx2} cy={gy2 - 5} r={7} fill={['#E0A13A', '#8A3A32', '#6E9A50', '#D9C7A0'][(j + i) % 4]} />;
        })}
      </g>
    )});
  });
  // sumur
  {
    const [sx, sy] = P(SUMUR[0], SUMUR[1]);
    objek.push({kunci: SUMUR[0] + SUMUR[1], el: (
      <g key="sumur" transform={`translate(${sx} ${sy})`}>
        <ellipse cx={0} cy={0} rx={46} ry={22} fill="#8A6F55" />
        <rect x={-46} y={-30} width={92} height={30} fill="#A0856A" />
        <ellipse cx={0} cy={-30} rx={46} ry={22} fill="#B89C7E" />
        <ellipse cx={0} cy={-30} rx={32} ry={14} fill="#2A2A3A" />
        <line x1={-38} y1={-30} x2={-38} y2={-95} stroke="#5B3E25" strokeWidth={5} />
        <line x1={38} y1={-30} x2={38} y2={-95} stroke="#5B3E25" strokeWidth={5} />
        <line x1={-44} y1={-95} x2={44} y2={-95} stroke="#5B3E25" strokeWidth={6} />
        <line x1={0} y1={-95} x2={0} y2={-55 + Math.sin(f / 15) * 8} stroke="#3A2A1A" strokeWidth={2} />
        <rect x={-7} y={-58 + Math.sin(f / 15) * 8} width={14} height={12} fill="#6B4A2A" />
      </g>
    )});
  }
  // unta & kambing
  UNTA.forEach(([x, y, i]) => {
    const [sx, sy] = P(x, y);
    const g = Math.sin(f / 25 + i) * 3;
    objek.push({kunci: x + y, el: (
      <g key={`u${i}`} transform={`translate(${sx} ${sy}) scale(${i % 2 ? -1 : 1} 1)`}>
        <ellipse cx={0} cy={2} rx={40} ry={9} fill="#000" opacity={0.15} />
        {[-22, -10, 12, 24].map((lx, j) => <rect key={j} x={lx} y={-42} width={6} height={42} fill="#A27A4A" />)}
        <ellipse cx={0} cy={-50} rx={34} ry={16} fill="#C29560" />
        <ellipse cx={-4} cy={-64} rx={16} ry={12} fill="#C29560" />
        <path d={`M 26 -54 Q 40 -70 42 ${-88 + g} L 50 ${-90 + g} L 52 ${-84 + g} L 46 ${-82 + g} Q 44 -66 32 -48 Z`} fill="#B8895A" />
        <rect x={-18} y={-70} width={26} height={10} fill="#8A3A32" opacity={0.85} />
      </g>
    )});
  });
  KAMBING.forEach(([x, y], i) => {
    const [sx, sy] = P(x + Math.sin(f / 40 + i) * 8, y);
    objek.push({kunci: x + y, el: (
      <g key={`kb2${i}`} transform={`translate(${sx} ${sy}) scale(${i % 2 ? -1 : 1} 1)`}>
        <ellipse cx={0} cy={1} rx={16} ry={4} fill="#000" opacity={0.15} />
        {[-9, -3, 4, 9].map((lx, j) => <rect key={j} x={lx} y={-14} width={3} height={14} fill="#3A2A1A" />)}
        <ellipse cx={0} cy={-18} rx={14} ry={8} fill={i % 3 ? '#F0E8DA' : '#4A3A2A'} />
        <ellipse cx={14} cy={-24 + Math.sin(f / 10 + i) * 2} rx={6} ry={5} fill={i % 3 ? '#E6DCCB' : '#3A2A1A'} />
      </g>
    )});
  });
  // warga lain yang berjalan pelan
  [[-300, 420, 0], [150, 410, 1], [380, 0, 2], [-760, 380, 3], [680, 120, 4], [780, 90, 5], [820, 200, 6], [-230, -200, 7], [300, -150, 8], [-60, 395, 9], [380, -600, 10], [-900, 380, 11]].forEach(([x, y, i]) => {
    const gx = x + Math.sin(f / 60 + i) * 30;
    objek.push({kunci: gx + y, el: orang(gx, y, `w${i}`, <Tokoh x={0} warna={['#6B5A3A', '#4E5B7A', '#7A4A4A', '#5C6B3A'][i % 4]} tinggi={i % 3 === 0 ? 290 : 330} gaya={i % 5 === 2 ? 'kerudung' : undefined} langkah balik={Math.cos(f / 60 + i) < 0} />)});
  });
  // jamaah di halaman masjid (muncul baris demi baris)
  if (jamaah || diam === 'duduk') {
    const baris = 3, kol = 6;
    for (let r = 0; r < baris; r++) for (let c = 0; c < kol; c++) {
      const x = MJ.x + 50 + c * 50, y = MJ.y + 175 + r * 55;
      const muncul = jamaah ? interpolate(f, [8 + (r * kol + c) * 3, 20 + (r * kol + c) * 3], [0, 1], klem) : 1;
      if (muncul <= 0) continue;
      objek.push({kunci: x + y, el: <g key={`j${r}${c}`} opacity={muncul}>{orang(x, y, `jj${r}${c}`, <TokohDuduk x={0} warna={['#5C4434', '#3F6A6A', '#6B5A3A', '#4E5B7A', '#7A4A4A', '#5C6B3A'][(r + c) % 6]} skala={1.2} menunduk />, true)}</g>});
    }
  }
  // tokoh utama
  const balikUtama = jalan ? seg === 0 : false;
  if (diam === 'duduk') {
    const x = MJ.x + 180, y = MJ.y + 345;
    objek.push({kunci: x + y, el: orang(x, y, 'utama', <TokohDuduk x={0} warna="#3F6A6A" kainKepala="#D8CDB8" skala={1.25} menunduk />, true)});
  } else {
    objek.push({kunci: wx + wy + 1, el: orang(wx, wy, 'utama', <Tokoh x={0} warna="#3F6A6A" kainKepala="#D8CDB8" tinggi={360} langkah={!!jalan} balik={balikUtama} gerak={wudhu ? 'angkat' : 'diam'} />)});
  }
  if (wudhu) {
    const [sx, sy] = P(WUDHU[0] + 30, WUDHU[1] - 10);
    objek.push({kunci: WUDHU[0] + WUDHU[1] - 20, el: (
      <g key="kendi" transform={`translate(${sx} ${sy})`}>
        <ellipse cx={0} cy={-16} rx={14} ry={17} fill="#B0643C" />
        <rect x={-5} y={-40} width={10} height={9} fill="#9A5532" />
        {[0, 1, 2].map((i) => <circle key={i} cx={-24 + Math.sin(f / 4 + i) * 3} cy={-30 + ((f * 2 + i * 12) % 36)} r={3} fill="#9FD6E8" />)}
      </g>
    )});
  }
  objek.sort((a, b) => a.kunci - b.kunci);

  // --- tanah & jalan
  const tanah = poli([P(-3000, -3000), P(3000, -3000), P(3000, 3000), P(-3000, 3000)]);
  const jalanPoli = JALUR.slice(0, -1).map(([ax, ay], i) => {
    const [bx, by] = JALUR[i + 1];
    const x0 = Math.min(ax, bx) - 36, x1 = Math.max(ax, bx) + 36, y0 = Math.min(ay, by) - 36, y1 = Math.max(ay, by) + 36;
    return poli([P(x0, y0), P(x1, y0), P(x1, y1), P(x0, y1)]);
  });

  // --- jejak langkah
  const sudahLewat = (d: number) => (jejak === 'semua' ? true : jalan ? dJalan >= d : false);
  const jejakTerakhir = JEJAK.reduce((n, d, i) => (sudahLewat(d) ? i : n), -1);

  const zv = [Math.round(zoom * 100) / 100];
  void zv;
  const [ls0, ls1] = keLayar(wx, wy);

  return (
    <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} style={{position: 'absolute'}}>
      <defs>
        <linearGradient id="langitIso" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={malam ? '#141A38' : '#CFE3E8'} />
          <stop offset="1" stopColor={malam ? '#2E2A4A' : '#F3E2C0'} />
        </linearGradient>
        <radialGradient id="cahayaMasjid">
          <stop offset="0" stopColor="#FFD98A" stopOpacity={0.65} />
          <stop offset="1" stopColor="#FFD98A" stopOpacity={0} />
        </radialGradient>
      </defs>
      <rect x={0} y={0} width={W} height={H} fill="url(#langitIso)" />
      <g transform={`translate(${PUSAT_LAYAR[0]} ${PUSAT_LAYAR[1]}) scale(${zoom}) translate(${-px} ${-py})`}>
        <polygon points={tanah} fill={malam ? '#3A3346' : '#D9C08F'} />
        {Array.from({length: 120}).map((_, i) => {
          const [x, y] = P(((i * 397) % 2600) - 1300, ((i * 613) % 2600) - 1300);
          return <ellipse key={i} cx={x} cy={y} rx={6 + (i % 4) * 3} ry={3 + (i % 3)} fill="#000" opacity={0.06} />;
        })}
        {[[-1300, -2300, 900, 260], [-200, -2500, 1100, 340], [900, -2300, 800, 220]].map(([bx, by, bw, bh], i) => (
          <g key={`bk${i}`}>
            <polygon points={poli([P(bx, by + bw * 0.5), P(bx + bw, by + bw * 0.5), P(bx + bw * 0.5, by + bw * 0.25, bh)])} fill={malam ? '#3A3048' : '#B9875A'} />
            <polygon points={poli([P(bx + bw, by), P(bx + bw, by + bw * 0.5), P(bx + bw * 0.5, by + bw * 0.25, bh)])} fill={malam ? '#2E263A' : '#9C6E45'} />
          </g>
        ))}
        {jalanPoli.map((pts, i) => <polygon key={i} points={pts} fill={malam ? '#4A4256' : '#E9D6A8'} />)}
        {/* lantai halaman masjid */}
        <polygon points={poli([P(MJ.x, MJ.y), P(MJ.x + MJ.w, MJ.y), P(MJ.x + MJ.w, MJ.y + MJ.d), P(MJ.x, MJ.y + MJ.d)])} fill={malam ? '#4A4058' : '#E6D2A2'} />
        {/* tikar di bagian beratap */}
        <polygon points={poli([P(MJ.x + 20, MJ.y + 20), P(MJ.x + MJ.w - 20, MJ.y + 20), P(MJ.x + MJ.w - 20, MJ.y + 140), P(MJ.x + 20, MJ.y + 140)])} fill="#A8844F" opacity={0.8} />
        {/* jejak langkah */}
        {JEJAK.map((d, i) => {
          if (!sudahLewat(d)) return null;
          const [x, y] = titikJalur(d);
          const [sx, sy] = P(x, y);
          const warna = jejak === 'turun' ? '#F2B8A8' : jejak === 'naik' || jejak === 'semua' ? '#F2C46D' : '#8A6F45';
          return (
            <g key={i}>
              <ellipse cx={sx - 6} cy={sy} rx={7} ry={4} fill={warna} opacity={0.9} />
              <ellipse cx={sx + 6} cy={sy + 3} rx={7} ry={4} fill={warna} opacity={0.9} />
            </g>
          );
        })}
        {malam && <ellipse cx={P(MJ.x + 180, MJ.y + 200)[0]} cy={P(MJ.x + 180, MJ.y + 200)[1]} rx={520} ry={360} fill="url(#cahayaMasjid)" />}
        {objek.map((o) => o.el)}
        {(hati || diam === 'duduk' || malam) && (
          <circle cx={P(MJ.x + 180, MJ.y + 345)[0]} cy={P(MJ.x + 180, MJ.y + 345)[1] - 30} r={90} fill="#FFE7A3" opacity={diam === 'duduk' || malam ? 0.25 + Math.sin(f / 12) * 0.05 : 0} />
        )}
      </g>
      {malam && <rect x={0} y={0} width={W} height={H} fill="#0E0B24" opacity={0.25} />}
      {/* lapisan layar: hati, kilau, label */}
      {hati && <HatiCahaya x={ls0} y={ls1 - 360 * sk * zoom * 0.62} skala={0.55 * zoom / 2} />}
      {(diam === 'duduk' || malam) && (() => {
        const [a, b] = keLayar(MJ.x + 180, MJ.y + 300);
        return <Kilau x={a} y={b} lebar={260 * zoom} jumlah={14} />;
      })()}
      {jejak && jejak !== 'semua' && JEJAK.map((d, i) => {
        if (i > jejakTerakhir || i < jejakTerakhir - 2) return null;
        const [x, y] = titikJalur(d);
        const [a, b] = keLayar(x, y);
        const isi = jejak === 'naik' ? '+1 DERAJAT' : jejak === 'turun' ? '−1 KESALAHAN' : String(i + 1);
        const umur = jalan ? (dJalan - d) / 60 : 1;
        return (
          <g key={i} opacity={i === jejakTerakhir ? 1 : 0.55} transform={`translate(0 ${-Math.min(1, umur) * 20})`}>
            <Label x={a} y={b} isi={isi} jenis={jejak === 'naik' ? 'naik' : jejak === 'turun' ? 'turun' : 'emas'} tinggi={jejak === 'hitung' ? 60 : 80} />
          </g>
        );
      })}
      {jejak === 'hitung' && <Label x={ls0} y={ls1 - 360 * sk * zoom} isi={`LANGKAH ${jejakTerakhir + 1}`} tinggi={50} />}
      {ukur && (() => {
        const [a0, b0] = keLayar(JALUR[1][0], JALUR[1][1] + 60);
        const [a1, b1] = keLayar(JALUR[2][0], JALUR[2][1] + 60);
        const p = interpolate(f, [5, 35], [0, 1], klem);
        return (
          <g>
            <line x1={a0} y1={b0} x2={a0 + (a1 - a0) * p} y2={b0 + (b1 - b0) * p} stroke="#F2C46D" strokeWidth={5} />
            <circle cx={a0} cy={b0} r={8} fill="#F2C46D" />
            {p > 0.98 && <circle cx={a1} cy={b1} r={8} fill="#F2C46D" />}
            <Label x={(a0 + a1) / 2} y={(b0 + b1) / 2} isi={ukur} jenis="emas" mulai={30} tinggi={70} />
          </g>
        );
      })()}
      {label.map((l, i) => {
        const [a, b] = l.ikutJalan ? [ls0, ls1 - 360 * sk * zoom] : keLayar(l.x, l.y, l.z ?? 0);
        return <Label key={i} x={a} y={b} isi={l.isi} jenis={l.jenis} mulai={l.mulai ?? 4} tinggi={l.tinggi ?? 90} />;
      })}
      <AlasGelap />
    </svg>
  );
};

/* ---------------- adegan (video 45) ---------------- */

const RUMAH_UTAMA = {x: -550, y: 270, z: 110};
const GERBANG = {x: 350, y: -340, z: 48};
const TENGAH_MASJID = {x: MJ.x + 180, y: MJ.y + 220, z: 60};

export const latarIso = (latar: string, durasi: number): React.ReactNode | null => {
  switch (latar) {
    case 'iso_langkah':
      return <Kota durasi={durasi} kam={[[0, -560, 330, 2.3, 0.1], [1, -300, 380, 1.7, 0.2]]} jalan={[0, 330]} jejak="hitung"
        label={[{...RUMAH_UTAMA, isi: 'RUMAH', mulai: 2}]} />;
    case 'iso_niat':
      return <Kota durasi={durasi} kam={[[0, -220, 380, 1.8, 0.2], [1, -200, 380, 2.9, 0.12]]} jalan={[330, 380]} hati
        label={[{x: 0, y: 0, isi: 'NIAT: SHALAT', ikutJalan: true, mulai: 8, tinggi: 160}]} />;
    case 'iso_jamaah':
      return <Kota durasi={durasi} kam={[[0, -100, 0, 0.7, 0.15], [0.45, 360, -520, 1.0, 0.55], [1, 360, -580, 1.5, 0.85]]} jamaah diam={[350, -300]}
        label={[{...GERBANG, isi: 'MASJID', mulai: 6}, {...TENGAH_MASJID, isi: 'BERJAMAAH', jenis: 'naik', mulai: Math.round(durasi * 0.45)}, {x: MJ.x + 300, y: MJ.y + 60, z: 80, isi: '20+ DERAJAT', jenis: 'emas', mulai: Math.round(durasi * 0.65), tinggi: 150}]} />;
    case 'iso_wudhu':
      return <Kota durasi={durasi} kam={[[0, -600, 380, 2.8, 0.1], [1, -580, 370, 2.1, 0.18]]} diam={[WUDHU[0], WUDHU[1]]} wudhu
        label={[{x: WUDHU[0], y: WUDHU[1], z: 70, isi: 'WUDHU', jenis: 'naik', mulai: 6, tinggi: 120}, {...RUMAH_UTAMA, isi: 'TUJUAN: SHALAT', mulai: Math.round(durasi * 0.5)}]} />;
    case 'iso_derajat':
      return <Kota durasi={durasi} ikut={{zoom: 1.8, tilt: 0.3}} jalan={[380, 1250]} jejak="naik" />;
    case 'iso_hapus':
      return <Kota durasi={durasi} ikut={{zoom: 1.8, tilt: 0.35}} jalan={[1250, 1560]} jejak="turun" />;
    case 'iso_menunggu':
      return <Kota durasi={durasi} kam={[[0, 360, -520, 1.3, 0.65], [1, 360, -440, 2.3, 0.9]]} diam="duduk"
        label={[{x: MJ.x + 180, y: MJ.y + 345, z: 50, isi: 'MENUNGGU SHALAT', mulai: 8, tinggi: 130}]} />;
    case 'iso_doa':
      return <Kota durasi={durasi} kam={[[0, 360, -480, 1.1, 0.5], [1, 360, -480, 1.5, 0.7]]} diam="duduk" malam
        label={[{x: MJ.x + 180, y: MJ.y + 345, z: 50, isi: 'DIDOAKAN', jenis: 'emas', mulai: 10, tinggi: 150}]} />;
    case 'iso_pintu':
      return <Kota durasi={durasi} kam={[[0, 350, -240, 2.5, 0.2], [1, 350, -320, 2.0, 0.3]]} jalan={[1500, 1660]}
        label={[{...GERBANG, isi: 'HANYA UNTUK SHALAT', mulai: 10, tinggi: 150}]} />;
    case 'iso_rute':
      return <Kota durasi={durasi} kam={[[0, -100, 30, 0.8, 0.35], [1, -100, 0, 0.72, 0.7]]} diam={[350, -300]} jejak="semua" ukur="24 LANGKAH"
        label={[{x: -100, y: 380, z: 0, isi: '+ DERAJAT', jenis: 'naik', mulai: 40, tinggi: 260}, {x: 350, y: 0, z: 0, isi: '− KESALAHAN', jenis: 'turun', mulai: 50, tinggi: 200}]} />;
    case 'iso_jam':
      return <Kota durasi={durasi} kam={[[0, 360, -460, 1.6, 0.75], [1, 360, -460, 1.3, 0.6]]} diam="duduk" malam
        label={[{x: MJ.x + 180, y: MJ.y + 345, z: 50, isi: 'MALAIKAT MENDOAKAN', jenis: 'emas', mulai: 8, tinggi: 150}]} />;
    default:
      return null;
  }
};

// peta latar lama -> latar isometrik untuk uji video 45
export const PETA_ISO_45: Record<string, string> = {
  f_langkah: 'iso_langkah', f_niat: 'iso_niat', f_shaf: 'iso_jamaah', wudhu_tokoh: 'iso_wudhu',
  f_tangga: 'iso_derajat', f_buku: 'iso_hapus', menunggu_shalat: 'iso_menunggu', f_lentera: 'iso_doa',
  f_pintu: 'iso_pintu', f_timbangan: 'iso_rute', f_jam: 'iso_jam',
};
