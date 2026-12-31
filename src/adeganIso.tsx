// PERCOBAAN gaya isometrik (referensi: kota 2.5D, kamera udara yang bergeser & menukik, label menempel di benda).
// Tokoh tetap model lama (Tokoh / TokohDuduk rinci, tanpa wajah). Teks, kartu & header tetap gaya lama.
// Dipakai lewat komposisi "HadistIso" untuk video 45 (Riyadus Shalihin no. 10).
import React from 'react';
import {Easing, interpolate, spring, useCurrentFrame} from 'remotion';
import {TEXT_FONT} from './fonts';
import {AlasGelap, H, HORIZON, NurSosok, Tokoh, TokohDuduk, W} from './ilustrasi';
import type {GayaTokoh} from './ilustrasi';
import {HatiCahaya, Kilau, klem} from './adeganNiat';

/* ---------------- proyeksi & kamera ---------------- */

type Kam = [number, number, number, number, number]; // t(0-1), x, y, zoom, tilt(0 iso .. 1 hampir tegak)
const C = Math.SQRT1_2;
const klem01 = (v: number) => Math.min(1, Math.max(0, v));
const proyeksi = (tilt: number, yaw = 0) => {
  const k = 0.5 + 0.45 * tilt;
  const hz = Math.sqrt(1 - k * k);
  if (!yaw) return (x: number, y: number, z = 0): [number, number] => [(x - y) * C, (x + y) * C * k - z * hz];
  const cs = Math.cos(yaw), sn = Math.sin(yaw);
  return (x0: number, y0: number, z = 0): [number, number] => {
    const x = x0 * cs - y0 * sn, y = x0 * sn + y0 * cs;
    return [(x - y) * C, (x + y) * C * k - z * hz];
  };
};
const PUSAT_LAYAR: [number, number] = [540, 1100]; // di bawah kartu, di atas teks

// Gaya kamera sinematik: dipilih lewat akhiran nama latar, mis. "iso_syukur@dekat".
// dekat = close-up tokoh, samping = sudut hampir setinggi mata, rendah = sudut rendah,
// dolly = maju mendekat sambil turun, geser = kamera bergeser menyamping (truck), orbit = memutar pelan.
export type GayaKamera = 'dekat' | 'samping' | 'rendah' | 'dolly' | 'geser' | 'orbit' | 'putar';
const GayaCtx = React.createContext<GayaKamera | undefined>(undefined);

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
const WARNA_BURUK = ['#8C7B6B', '#7E6E60', '#948272', '#6F6257', '#857263'];
type Isi = {jenis: 'rumah'; k: Kotak} | {jenis: 'tenda'; x: number; y: number; w: number; d: number; h: number; warna: string} | {jenis: 'kebun'; x: number; y: number; w: number; d: number};
type Zona = 'biasa' | 'buruk' | 'baik' | null;
const isiOtomatis = (terpakai: Kotak4[], zona: (x: number, y: number) => Zona, seed = 0): Isi[] => {
  const hasil: Isi[] = [];
  let n = seed;
  for (let gx = -1700; gx <= 1500; gx += 215) {
    for (let gy = -1700; gy <= 1300; gy += 205) {
      n++;
      const r1 = acak(n), r2 = acak(n + 500), r3 = acak(n + 900);
      const x = gx + (r1 - 0.5) * 50, y = gy + (r2 - 0.5) * 50;
      const w = 120 + Math.round(r3 * 70), d = 110 + Math.round(r1 * 60);
      const z = zona(x + w / 2, y + d / 2);
      if (!z) continue;
      if (terpakai.some((t) => tabrak([x - 15, y - 15, x + w + 15, y + d + 15], t))) continue;
      const pilih = acak(n + 1300);
      const jauh = Math.abs(gx) + Math.abs(gy) > 1900;
      if (z === 'buruk') hasil.push({jenis: 'rumah', k: {x, y, w, d, h: 55 + Math.round(r2 * 60), warna: WARNA_BURUK[n % WARNA_BURUK.length], jendela: true, hiasan: r3 > 0.5 ? n : undefined}});
      else if (z === 'biasa' && jauh && pilih < 0.35) hasil.push({jenis: 'tenda', x, y, w: w * 0.8, d: d * 0.7, h: 55 + r2 * 20, warna: ['#E8DCC2', '#6B4A3A', '#D9C7A0', '#8A5A3A'][n % 4]});
      else if (pilih < (z === 'baik' ? 0.3 : 0.12)) hasil.push({jenis: 'kebun', x, y, w, d});
      else hasil.push({jenis: 'rumah', k: {x, y, w, d, h: 70 + Math.round(r2 * 70), warna: WARNA_RUMAH[n % WARNA_RUMAH.length], jendela: true, atapHijau: r3 > (z === 'baik' ? 0.5 : 0.68), pintu: r1 > 0.4 ? x + w * 0.5 : undefined, hiasan: n}});
      terpakai.push([x, y, x + w, y + d]);
    }
  }
  return hasil;
};
const ISI_KOTA: Isi[] = isiOtomatis(TERPAKAI, () => 'biasa');
const POHON_EXTRA: [number, number][] = Array.from({length: 70}).map((_, i): [number, number] => [-1800 + acak(i + 3000) * 3400, -1800 + acak(i + 4000) * 3200])
  .filter(([x, y]) => !TERPAKAI.some((t) => tabrak([x - 20, y - 20, x + 20, y + 20], t)));
const PASAR: {x: number; y: number; warna: string}[] = [0, 1, 2, 3, 4, 5].map((i) => ({x: 600 + (i % 3) * 120, y: 0 + Math.floor(i / 3) * 170, warna: ['#B5473A', '#2F6B6B', '#C98A2E', '#6B3F7A', '#3F7A4A', '#B5473A'][i]}));
const SUMUR: [number, number] = [-240, -250];
const UNTA: [number, number, number][] = [[880, 260, 0], [930, 210, 1], [-1050, 650, 2], [1000, -400, 3], [-300, 900, 4]];
const KAMBING: [number, number][] = [[-280, -170], [-210, -180], [-330, -200], [700, 600], [740, 640], [-1100, 300]];
const WARGA_MADINAH: [number, number, number][] = [[-300, 420, 0], [150, 410, 1], [380, 0, 2], [-760, 380, 3], [680, 120, 4], [780, 90, 5], [820, 200, 6], [-230, -200, 7], [300, -150, 8], [-60, 395, 9], [380, -600, 10], [-900, 380, 11]];

type Titik = [number, number];

const titikJalur = (jalur: Titik[], d: number): [number, number, number] => {
  let sisa = Math.max(0, d);
  for (let i = 0; i < jalur.length - 1; i++) {
    const [ax, ay] = jalur[i], [bx, by] = jalur[i + 1];
    const l = Math.hypot(bx - ax, by - ay);
    if (sisa <= l) return [ax + ((bx - ax) * sisa) / l, ay + ((by - ay) * sisa) / l, i];
    sisa -= l;
  }
  const [x, y] = jalur[jalur.length - 1];
  return [x, y, jalur.length - 2];
};
const panjangJalur = (jalur: Titik[]) => jalur.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - jalur[i][0], p[1] - jalur[i][1]), 0);
const jejakDari = (jalur: Titik[]) => {
  const pj = panjangJalur(jalur);
  return Array.from({length: 24}).map((_, i) => 70 + i * ((pj - 160) / 23));
};

/* ---------------- peta: DUA NEGERI (kisah pembunuh 100 orang, perjalanan, gurun) ---------------- */
const NB = {x: -650, y: 650}; // negeri buruk (kiri layar)
const NG = {x: 650, y: -650}; // negeri baik (kanan layar)
const JALUR_DN: Titik[] = [[-380, 380], [-150, 200], [0, 0], [200, -150], [380, -380]];
const RAHIB: Kotak = {x: -760, y: -560, w: 130, d: 120, h: 80, warna: '#A89070', pintu: -695, jendela: true};
const ALIM: Kotak = {x: 420, y: 520, w: 150, d: 130, h: 90, warna: '#C9A271', pintu: 495, jendela: true, atapHijau: true};
const LAPANGAN_NG = {x: 520, y: -800, w: 240, d: 200};
const OASE: Titik = [700, 1300]; // tempat singgah kafilah di gurun
const JALUR_KAFILAH: Titik[] = [[-700, 1700], [200, 1450], [1100, 1150], [1800, 900]];
const TERPAKAI_DN: Kotak4[] = [
  ...JALUR_DN.slice(0, -1).map(([ax, ay], i) => {
    const [bx, by] = JALUR_DN[i + 1];
    return [Math.min(ax, bx) - 90, Math.min(ay, by) - 90, Math.max(ax, bx) + 90, Math.max(ay, by) + 90] as Kotak4;
  }),
  [RAHIB.x - 150, RAHIB.y - 150, RAHIB.x + 280, RAHIB.y + 270],
  [ALIM.x - 150, ALIM.y - 150, ALIM.x + 300, ALIM.y + 280],
  [-640, -440, -540, 400], // jalan ke rahib
  [LAPANGAN_NG.x - 40, LAPANGAN_NG.y - 40, LAPANGAN_NG.x + LAPANGAN_NG.w + 40, LAPANGAN_NG.y + LAPANGAN_NG.d + 40],
];
const ISI_DN: Isi[] = isiOtomatis(TERPAKAI_DN, (x, y) => {
  if (Math.hypot(x - NB.x, y - NB.y) < 470) return 'buruk';
  if (Math.hypot(x - NG.x, y - NG.y) < 490) return 'baik';
  return null;
}, 7000);
const POHON_DN: Titik[] = ([
  ...Array.from({length: 40}).map((_, i): Titik => [NG.x - 550 + acak(i + 5000) * 1100, NG.y - 550 + acak(i + 5100) * 1100]),
  ...Array.from({length: 14}).map((_, i): Titik => [OASE[0] - 400 + acak(i + 5200) * 800, OASE[1] - 350 + acak(i + 5300) * 500]),
  ...([[ALIM.x - 60, ALIM.y + 60], [ALIM.x + 200, ALIM.y + 40], [ALIM.x + 90, ALIM.y - 80], [RAHIB.x - 60, RAHIB.y + 30], [RAHIB.x + 180, RAHIB.y - 40]] as Titik[]),
] as Titik[]).filter(([x, y]) => !ISI_DN.some((o) => o.jenis !== 'tenda' && tabrak([x - 20, y - 20, x + 20, y + 20], o.jenis === 'rumah' ? [o.k.x, o.k.y, o.k.x + o.k.w, o.k.y + o.k.d] : [o.x, o.y, o.x + o.w, o.y + o.d]))
  && !tabrak([x - 20, y - 20, x + 20, y + 20], [LAPANGAN_NG.x, LAPANGAN_NG.y, LAPANGAN_NG.x + LAPANGAN_NG.w, LAPANGAN_NG.y + LAPANGAN_NG.d])
  && !TERPAKAI_DN.slice(0, 4).some((t) => tabrak([x - 20, y - 20, x + 20, y + 20], t))
  && Math.hypot(x - OASE[0] - 0, y - OASE[1]) > 170
  && !JALUR_KAFILAH.some(([kx, ky], i) => i > 0 && Math.abs((x - kx) * (ky - JALUR_KAFILAH[i - 1][1]) - (y - ky) * (kx - JALUR_KAFILAH[i - 1][0])) / Math.hypot(kx - JALUR_KAFILAH[i - 1][0], ky - JALUR_KAFILAH[i - 1][1]) < 70 && Math.min(kx, JALUR_KAFILAH[i - 1][0]) - 40 < x && x < Math.max(kx, JALUR_KAFILAH[i - 1][0]) + 40));

type Dunia = {
  rumah: Kotak[]; masjid: Kotak[]; isi: Isi[]; pohon: Titik[]; pasar: typeof PASAR; sumur?: Titik;
  unta: [number, number, number][]; kambing: Titik[]; jalur: Titik[]; warga: [number, number, number][];
  bercak: {x: number; y: number; rx: number; ry: number; warna: string}[]; adaMasjid: boolean; bukit: boolean; bukitPasir: boolean;
};
const DUNIA: Record<'madinah' | 'dua_negeri' | 'kosong', Dunia> = {
  kosong: {rumah: [], masjid: [], isi: [], pohon: [], pasar: [], unta: [], kambing: [], jalur: [[0, 0], [1, 0]], warga: [], bercak: [], adaMasjid: false, bukit: false, bukitPasir: false},
  madinah: {
    rumah: RUMAH, masjid: MASJID, isi: ISI_KOTA, pohon: [...POHON, ...POHON_EXTRA], pasar: PASAR, sumur: SUMUR,
    unta: UNTA, kambing: KAMBING, jalur: JALUR, warga: WARGA_MADINAH, bercak: [], adaMasjid: true, bukit: true, bukitPasir: false,
  },
  dua_negeri: {
    rumah: [RAHIB, ALIM], masjid: [], isi: ISI_DN, pohon: POHON_DN, pasar: [], sumur: [NG.x + 250, NG.y + 380],
    unta: [[-150, 950, 1], [OASE[0] - 220, OASE[1] - 120, 2], [OASE[0] + 230, OASE[1] - 160, 3], [1250, 100, 4]], kambing: [[NG.x + 300, NG.y + 470], [NG.x + 340, NG.y + 500], [NG.x + 260, NG.y + 520], [ALIM.x - 80, ALIM.y + 200]],
    jalur: JALUR_DN,
    warga: [[NB.x + 80, NB.y - 260, 20], [NB.x + 260, NB.y + 60, 21], [NB.x - 200, NB.y + 330, 22], [NG.x - 330, NG.y + 120, 23], [NG.x - 80, NG.y + 400, 24], [NG.x + 380, NG.y + 250, 25]],
    bercak: [{x: NB.x, y: NB.y, rx: 560, ry: 560, warna: '#6E5E50'}, {x: NG.x, y: NG.y, rx: 580, ry: 580, warna: '#9AAE6A'}],
    adaMasjid: false, bukit: true, bukitPasir: true,
  },
};

/* ---------------- label (ruang layar) ---------------- */

const Label: React.FC<{x: number; y: number; isi: string; jenis?: 'gelap' | 'naik' | 'turun' | 'emas'; mulai?: number; tinggi?: number}> = ({x, y, isi, jenis = 'gelap', mulai = 0, tinggi = 90}) => {
  const f = useCurrentFrame();
  const p = spring({frame: f - mulai, fps: 30, config: {damping: 13}});
  if (p <= 0.01) return null;
  const warna = {gelap: ['#1E1710', '#F2C46D', '#FBF3E2'], naik: ['#2F6B4A', '#BFE3C6', '#FFFFFF'], turun: ['#8A3A32', '#F2B8A8', '#FFFFFF'], emas: ['#F2C46D', '#8E6A3A', '#2A1E12']}[jenis];
  const lebar = isi.length * 23 + 56;
  // pil digeser agar tidak terpotong tepi layar (pin tetap di tempatnya)
  const dx = Math.min(Math.max(x, lebar / 2 + 24), W - lebar / 2 - 24) - x;
  return (
    <g transform={`translate(${x} ${y}) scale(${p})`}>
      <line x1={0} y1={0} x2={0} y2={-tinggi + 30} stroke={warna[1]} strokeWidth={4} />
      <circle cx={0} cy={0} r={8} fill={warna[1]} />
      <rect x={dx - lebar / 2} y={-tinggi - 30} width={lebar} height={60} rx={30} fill={warna[0]} stroke={warna[1]} strokeWidth={4} />
      <text x={dx} y={-tinggi + 10} textAnchor="middle" fontFamily={TEXT_FONT} fontWeight={800} fontSize={32} letterSpacing={1.5} fill={warna[2]}>{isi}</text>
    </g>
  );
};

/* ---------------- dunia ---------------- */

type LabelDunia = {x: number; y: number; z?: number; isi: string; jenis?: 'gelap' | 'naik' | 'turun' | 'emas'; mulai?: number; tinggi?: number; ikutJalan?: boolean; sampai?: number};

// tokoh tambahan (model lama, ditempel sebagai papan)
type Figur = {
  x: number; y: number; pose?: 'berdiri' | 'duduk' | 'baring' | 'unta' | 'kambing' | 'sapi';
  jenggot?: boolean; // jenggot hitam (tokoh tetap video 47)
  uban?: boolean; // jenggot putih (orang tua)
  warna?: string; gaya?: GayaTokoh; tinggi?: number; balik?: boolean; gerak?: 'tegur' | 'angkat' | 'diam'; menunduk?: boolean;
  kain?: string; muncul?: number; hilang?: number; langkah?: boolean; ikutJalur?: number; // jarak di belakang tokoh utama
  z?: number; tanpaPenunggang?: boolean;
};
type Garis = {dari: Titik; ke: Titik; isi?: string; jenis?: 'gelap' | 'naik' | 'turun' | 'emas'; mulai?: number; warna?: string; tinggi?: number};

type IsoProps = {
  durasi: number;
  peta?: 'madinah' | 'dua_negeri' | 'kosong';
  kam?: Kam[];
  ikut?: {zoom: number; tilt: number}; // kamera mengikuti pejalan
  jalur?: Titik[];
  jalan?: [number, number];
  diam?: [number, number] | 'duduk';
  utama?: Partial<Figur>;
  tanpaUtama?: boolean;
  jejak?: 'hitung' | 'naik' | 'turun' | 'semua';
  jamaah?: boolean;
  jamaahDi?: {x: number; y: number; baris: number; kol: number; muncul?: boolean};
  malam?: boolean;
  waktu?: 'siang' | 'malam' | 'fajar' | 'merah';
  matahari?: 'timur' | 'lintas' | 'barat' | 'tenggelam';
  arahMata?: boolean; // tulisan TIMUR / BARAT
  hati?: boolean;
  wudhu?: boolean;
  nur?: Titik; // cahaya Rasulullah ﷺ (pilihan B, tanpa wajah)
  figur?: Figur[];
  label?: LabelDunia[];
  garis?: Garis[];
  ukur?: string;
  pintuBarat?: {buka?: number; tutup?: number; x?: number; y0?: number; y1?: number; h?: number};
  sorot?: {x: number; y: number; mulai?: number};
  cahayaDoa?: Titik[]; // titik-titik cahaya kecil (orang bertaubat)
  // DIORAMA: panggung isometrik kecil (ruangan / pulau pasir) untuk adegan yang bukan soal kota/jarak
  pulau?: {w: number; d: number; lantai: string; sisi?: string; dinding?: string; jendela?: boolean; pintuKiri?: boolean; tikar?: boolean; gunung?: boolean; gurun?: boolean};
  benda?: Kotak[];
  pohonD?: Titik[];
  tendaD?: {x: number; y: number; w: number; d: number; h: number; warna: string}[];
  lampu?: [number, number, number][];
  // gua (video 47): luar = bukit batu dengan mulut gua; batu besar menutup (geser 0..1 ke kanan, jatuh 0..1 dari atas)
  gua?: {x: number; y: number; batu?: boolean; geser?: number; jatuh?: number; potong?: boolean; celah?: number};
  // dalam gua: dinding batu belakang dengan celah cahaya (0 tertutup .. 1 terbuka)
  celah?: number;
  // gunung tinggi berbatu (video 66): puncak di (x, y) setinggi h; guncang 0..1 = getaran
  gunungBesar?: {x: number; y: number; r: number; h: number; guncang?: number};
  // perahu kayu di laut (video 66): terbalik 0..1
  perahu?: {x: number; y: number; terbalik?: number};
};

const PINTU_X = -2050, PINTU_Y0 = -760, PINTU_Y1 = 560, PINTU_H = 720;

const Kota: React.FC<IsoProps> = ({durasi, peta = 'madinah', kam = [[0, 0, 0, 1, 0.2], [1, 0, 0, 1, 0.2]], ikut, jalur: jalurProp, jalan, diam, utama, tanpaUtama, jejak, jamaah, jamaahDi, malam: malamProp, waktu = 'siang', matahari, arahMata, hati, wudhu, nur, figur = [], label = [], garis = [], ukur, pintuBarat, sorot, cahayaDoa = [], pulau, benda = [], pohonD = [], tendaD = [], lampu = [], gua, celah, gunungBesar, perahu}) => {
  const f = useCurrentFrame();
  const D0 = DUNIA[pulau ? 'kosong' : peta];
  const D: Dunia = pulau ? {...D0, pohon: pohonD, isi: tendaD.map((t) => ({jenis: 'tenda' as const, ...t}))} : D0;
  const JALUR = jalurProp ?? D.jalur;
  const JEJAK = jejakDari(JALUR);
  const malam = malamProp || waktu === 'malam';
  const t = Math.min(1, f / Math.max(1, durasi));
  const dJalan = jalan ? interpolate(t, [0, 0.92], jalan, klem) : 0;
  const [wx, wy, seg] = jalan ? titikJalur(JALUR, dJalan) : diam && diam !== 'duduk' ? [diam[0], diam[1], 0] : [MJ.x + 180, MJ.y + 200, 0];
  let [cx, cy, zoom, tilt] = kameraPada(kam, t);
  if (ikut) [cx, cy, zoom, tilt] = [wx, wy, ikut.zoom, ikut.tilt];
  if (pulau) zoom *= 0.62; // diorama: seluruh panggung terlihat
  const gaya = React.useContext(GayaCtx);
  let yaw = 0;
  if (gaya) {
    const u = Easing.inOut(Easing.cubic)(t);
    const fz = (figur[0]?.z ?? 0) * 0.6; // tokoh di ketinggian (puncak gunung): titik fokus ikut naik
    const fk: Titik = figur[0] && nur ? [(figur[0].x + nur[0]) / 2, (figur[0].y + nur[1]) / 2] : figur[0] ? [figur[0].x - fz, figur[0].y - fz] : !tanpaUtama ? [wx, wy] : nur ?? [cx, cy];
    const dekati = (r: number) => { cx += (fk[0] - cx) * r; cy += (fk[1] - cy) * r; };
    if (gaya === 'dekat') { dekati(0.85); zoom *= 2.7 + 0.35 * u; tilt = Math.min(tilt, 0.05); }
    else if (gaya === 'samping') { dekati(0.4); zoom *= 1.7 + 0.15 * u; tilt = -0.5 + 0.12 * u; }
    else if (gaya === 'rendah') { dekati(0.7); zoom *= 2.1 + 0.2 * u; tilt = -0.75; }
    else if (gaya === 'dolly') { dekati(0.6 * u); zoom *= 0.9 + 1.6 * u; tilt = tilt * (1 - u) - 0.35 * u; }
    else if (gaya === 'geser') {
      // ada cahaya Rasulullah ﷺ: geser pelan di sekitar cahaya agar tidak terpotong tepi layar
      if (nur) { cx += (nur[0] - cx) * 0.8; cy += (nur[1] - cy) * 0.8; const s = -70 + 140 * u; cx += s; cy -= s; }
      else { const s = -200 + 400 * u; dekati(0.3); cx += s; cy -= s; }
      zoom *= 1.7; tilt = -0.25;
    }
    else if (gaya === 'putar') { yaw = -0.22 + 0.44 * u; }
    else if (gaya === 'orbit') { dekati(0.5); zoom *= 1.6 + 0.2 * u; tilt = -0.15; yaw = (-0.3 + 0.6 * u); }
  }
  const P = proyeksi(tilt, yaw);
  const [px, py] = P(cx, cy);
  const keLayar = (x: number, y: number, z = 0): [number, number] => {
    const [a, b] = P(x, y, z);
    return [PUSAT_LAYAR[0] + (a - px) * zoom, PUSAT_LAYAR[1] + (b - py) * zoom];
  };
  const tampak = (m?: number, h?: number) => (m === undefined ? 1 : interpolate(f, [m, m + 12], [0, 1], klem)) * (h === undefined ? 1 : interpolate(f, [h, h + 12], [1, 0], klem));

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
            {[0.3, 0.55, 0.8].map((r) => (
              <polyline key={r} points={poli([A(k.x, yS, z1 * r), A(xT, yS, z1 * r)])} stroke="#000" strokeOpacity={0.06} strokeWidth={2} />
            ))}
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
  const sk = pulau ? 0.32 : 0.15; // tokoh lebih besar di diorama
  const orang = (x: number, y: number, kunci: string, isi: React.ReactNode, duduk?: boolean, z = 0) => {
    const [sx, sy] = P(x, y, z);
    return (
      <g key={kunci} transform={`translate(${sx} ${sy}) scale(${sk}) translate(0 ${-(HORIZON + (duduk ? 170 : 150))})`}>{isi}</g>
    );
  };
  const untaGambar = (i: number) => {
    const g = Math.sin(f / 25 + i) * 3;
    return (
      <>
        <ellipse cx={0} cy={2} rx={40} ry={9} fill="#000" opacity={0.15} />
        {[-22, -10, 12, 24].map((lx, j) => <rect key={j} x={lx} y={-42} width={6} height={42} fill="#A27A4A" />)}
        <ellipse cx={0} cy={-50} rx={34} ry={16} fill="#C29560" />
        <ellipse cx={-4} cy={-64} rx={16} ry={12} fill="#C29560" />
        <path d={`M 26 -54 Q 40 -70 42 ${-88 + g} L 50 ${-90 + g} L 52 ${-84 + g} L 46 ${-82 + g} Q 44 -66 32 -48 Z`} fill="#B8895A" />
        <rect x={-18} y={-70} width={26} height={10} fill="#8A3A32" opacity={0.85} />
      </>
    );
  };
  const gambarFigur = (fg: Figur, x: number, y: number, kunci: string): React.ReactNode => {
    const warna = fg.warna ?? '#3F6A6A';
    const kain = fg.kain ?? '#D8CDB8';
    const op = tampak(fg.muncul, fg.hilang);
    if (op <= 0) return null;
    const z = fg.z ?? 0;
    const [sx, sy] = P(x, y, z);
    if (fg.pose === 'unta') {
      return (
        <g key={kunci} opacity={op} transform={`translate(${sx} ${sy}) scale(${fg.balik ? -1 : 1} 1)`}>
          {untaGambar(x)}
          {!fg.tanpaPenunggang && <g transform={`translate(-2 -58) scale(${sk * 1.25}) translate(0 ${-(HORIZON + 170)})`}>
            <TokohDuduk x={0} warna={warna} kainKepala={kain} gaya={fg.gaya} />
          </g>}
        </g>
      );
    }
    if (fg.pose === 'kambing' || fg.pose === 'sapi') {
      const sapi = fg.pose === 'sapi';
      const [ax, ay] = P(x + Math.sin(f / 40 + x) * 6, y, z);
      const tubuh = fg.warna ?? (sapi ? '#8A5A3A' : '#F0E8DA');
      return (
        <g key={kunci} opacity={op} transform={`translate(${ax} ${ay}) scale(${(fg.balik ? -1 : 1) * (sapi ? 2.6 : 1.9) * (fg.tinggi ? fg.tinggi / 100 : 1)} ${(sapi ? 2.6 : 1.9) * (fg.tinggi ? fg.tinggi / 100 : 1)})`}>
          <ellipse cx={0} cy={1} rx={17} ry={4} fill="#000" opacity={0.15} />
          {[-9, -3, 4, 9].map((lx, j) => <rect key={j} x={lx} y={-14} width={3} height={14} fill={sapi ? '#4A3020' : '#3A2A1A'} />)}
          <ellipse cx={0} cy={-18} rx={14} ry={sapi ? 9 : 8} fill={tubuh} />
          {sapi && <ellipse cx={-4} cy={-20} rx={5} ry={4} fill="#EDE3D0" opacity={0.8} />}
          <ellipse cx={14} cy={-24 + Math.sin(f / 10 + x) * 2} rx={6} ry={5} fill={sapi ? '#6E4428' : terang(tubuh, 0.92)} />
          {sapi && <path d="M 12 -29 l -3 -5 M 17 -29 l 3 -5" stroke="#E8DCC2" strokeWidth={1.5} />}
        </g>
      );
    }
    if (fg.pose === 'duduk') {
      return <g key={kunci} opacity={op}>{orang(x, y, kunci, <TokohDuduk x={0} warna={warna} kainKepala={kain} skala={1.25} menunduk={fg.menunduk} balik={fg.balik} gaya={fg.gaya} jenggot={fg.jenggot || fg.uban} warnaJenggot={fg.uban ? '#C8C4BC' : '#3A2A20'} />, true, z)}</g>;
    }
    if (fg.pose === 'baring') {
      return (
        <g key={kunci} opacity={op} transform={`translate(${sx} ${sy}) scale(${sk} ${sk * 0.7}) rotate(${fg.balik ? 90 : -90}) translate(0 ${-(HORIZON + 150)})`}>
          <Tokoh x={0} warna={warna} kainKepala={kain} tinggi={fg.tinggi ?? 340} gaya={fg.gaya} jenggot={fg.jenggot} />
        </g>
      );
    }
    return (
      <g key={kunci} opacity={op}>
        {orang(x, y, kunci, <Tokoh x={0} warna={warna} kainKepala={kain} tinggi={fg.tinggi ?? 340} gaya={fg.gaya} jenggot={fg.jenggot} balik={fg.balik} gerak={fg.gerak ?? 'diam'} menunduk={fg.menunduk} langkah={fg.langkah} />, false, z)}
      </g>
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
  D.rumah.forEach((k, i) => objek.push({kunci: k.x + k.w / 2 + k.y + k.d / 2, el: kotak(k, `r${i}`)}));
  D.masjid.forEach((k, i) => objek.push({kunci: k.z0 ? k.x + k.y + k.w + k.d + 400 : k.x + k.w / 2 + k.y + k.d / 2, el: kotak(k, `m${i}`)}));
  D.pohon.forEach(([x, y], i) => objek.push({kunci: x + y, el: pohon(x, y, i)}));
  D.isi.forEach((o, i) => {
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
  D.pasar.forEach((l, i) => {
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
  if (D.sumur) {
    const SUMUR = D.sumur;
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
  D.unta.forEach(([x, y, i]) => {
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
  D.kambing.forEach(([x, y], i) => {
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
  D.warga.forEach(([x, y, i]) => {
    const gx = x + Math.sin(f / 60 + i) * 30;
    const buruk = i >= 20 && i < 23;
    objek.push({kunci: gx + y, el: orang(gx, y, `w${i}`, <Tokoh x={0} warna={buruk ? ['#4A3A3A', '#3A3A44', '#4A4034'][i % 3] : ['#6B5A3A', '#4E5B7A', '#7A4A4A', '#5C6B3A'][i % 4]} tinggi={i % 3 === 0 ? 290 : 330} gaya={i % 5 === 2 ? 'kerudung' : undefined} langkah balik={Math.cos(f / 60 + i) < 0} />)});
  });
  // jamaah di halaman masjid (muncul baris demi baris)
  const barisJamaah = jamaahDi ?? (jamaah || diam === 'duduk' ? {x: MJ.x + 50, y: MJ.y + 175, baris: 3, kol: 6, muncul: jamaah} : undefined);
  if (barisJamaah) {
    const {baris, kol} = barisJamaah;
    for (let r = 0; r < baris; r++) for (let c = 0; c < kol; c++) {
      const x = barisJamaah.x + c * 50, y = barisJamaah.y + r * 55;
      const muncul = barisJamaah.muncul ? interpolate(f, [8 + (r * kol + c) * 3, 20 + (r * kol + c) * 3], [0, 1], klem) : 1;
      if (muncul <= 0) continue;
      objek.push({kunci: x + y, el: <g key={`j${r}${c}`} opacity={muncul}>{orang(x, y, `jj${r}${c}`, <TokohDuduk x={0} warna={['#5C4434', '#3F6A6A', '#6B5A3A', '#4E5B7A', '#7A4A4A', '#5C6B3A'][(r + c) % 6]} skala={1.2} menunduk />, true)}</g>});
    }
  }
  // bukit batu bertingkat (kontur), dipakai untuk gua dan bukit-bukit di sekitarnya
  const bukitBatu = (cx: number, cy: number, R0: number, TINGGI: number, biji: number, kunci: string) => {
    const LAPIS = R0 > 150 ? 9 : 6;
    return (
      <g key={kunci}>
        <ellipse cx={P(cx, cy)[0]} cy={P(cx, cy)[1] + R0 * 0.08} rx={R0 * 1.35} ry={R0 * 0.55} fill="#000" opacity={0.13} />
        {Array.from({length: LAPIS}).map((_, l) => {
          const u = l / LAPIS;
          const r = R0 * (1 - u * 0.86) * (l === 0 ? 1.08 : 1);
          const z = TINGGI * (1 - Math.pow(1 - u, 1.6));
          const pts = Array.from({length: 40}).map((_, q) => {
            const a = (q / 40) * Math.PI * 2;
            const rr = r * (1 + 0.1 * Math.sin(a * 3 + l * 1.7 + biji) + 0.06 * Math.sin(a * 7 + l + biji * 2));
            return P(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * 0.95, z);
          });
          const w = terang(['#8A7560', '#958068', '#9E8A70', '#A89378'][(l + biji) % 4], malam ? 0.55 : 0.92 + u * 0.18);
          return <polygon key={l} points={poli(pts)} fill={w} stroke={terang(w, 0.88)} strokeWidth={2} />;
        })}
        {[[0.2, 1.1, 0.3], [0.9, 0.6, 0.5], [1.7, 0.8, 0.25], [2.6, 0.5, 0.6], [4.2, 0.9, 0.35], [5.3, 0.7, 0.2]].map(([a, k, h], q) => {
          const [bx, by] = P(cx + Math.cos(a + biji) * R0 * k * 0.8, cy + Math.sin(a + biji) * R0 * k * 0.8, TINGGI * h);
          const sk2 = R0 / 250;
          return <g key={`bt${q}`}><ellipse cx={bx} cy={by} rx={22 * sk2} ry={13 * sk2} fill={malam ? '#4A4036' : '#7A6A58'} /><ellipse cx={bx - 5 * sk2} cy={by - 4 * sk2} rx={11 * sk2} ry={6 * sk2} fill={malam ? '#5A4E42' : '#8E7E6A'} /></g>;
        })}
        {[[3.6, 0.75, 0.3], [0.5, 0.45, 0.7], [5.9, 0.85, 0.15]].map(([a, k, h], q) => {
          const [bx, by] = P(cx + Math.cos(a + biji) * R0 * k, cy + Math.sin(a + biji) * R0 * k, TINGGI * h);
          return <g key={`sm${q}`}><ellipse cx={bx - 10} cy={by - 8} rx={16} ry={12} fill={malam ? '#3E5040' : '#7E9A5A'} /><ellipse cx={bx + 8} cy={by - 11} rx={17} ry={13} fill={malam ? '#465A46' : '#8FAA66'} /></g>;
        })}
      </g>
    );
  };
  // bongkah batu besar tak beraturan (bukan bulat): sisi gelap, muka terang, retakan
  const bongkah = (rx: number, ry: number) => {
    const tepi = Array.from({length: 16}).map((_, q) => {
      const a = (q / 16) * Math.PI * 2;
      const n = 1 + 0.13 * Math.sin(a * 3 + 0.6) + 0.07 * Math.sin(a * 5 + 2.1);
      return [Math.cos(a) * rx * n, Math.sin(a) * ry * n * (Math.sin(a) > 0 ? 0.82 : 1)] as [number, number];
    });
    const muka = tepi.map(([x, y]) => [x * 0.62 - rx * 0.16, y * 0.58 - ry * 0.2] as [number, number]);
    return (
      <>
        <ellipse cx={0} cy={ry * 0.78} rx={rx * 1.05} ry={ry * 0.22} fill="#000" opacity={0.2} />
        <polygon points={poli(tepi)} fill={malam ? '#6E6252' : '#6E6253'} stroke={malam ? '#8A7C68' : '#5A5044'} strokeWidth={3} />
        <polygon points={poli(muka)} fill={malam ? '#857764' : '#857865'} />
        <path d={`M ${-rx * 0.4} ${ry * 0.3} L ${-rx * 0.1} ${ry * 0.12} L ${rx * 0.22} ${ry * 0.36} M ${rx * 0.3} ${-ry * 0.55} L ${rx * 0.46} ${-ry * 0.18} L ${rx * 0.66} ${-ry * 0.1}`} stroke="#4A4034" strokeWidth={4} fill="none" />
      </>
    );
  };
  const batuKecil = (x: number, y: number, n: number, kunci: string, besar = 1) => (
    <g key={kunci}>
      {Array.from({length: n}).map((_, q) => {
        const [bx, by] = P(x + (acak(q * 7 + x) - 0.5) * 90 * besar, y + (acak(q * 13 + y) - 0.5) * 70 * besar);
        const r = (8 + acak(q * 17 + x + y) * 16) * besar;
        return <g key={q}><ellipse cx={bx} cy={by} rx={r} ry={r * 0.62} fill={malam ? '#4A4036' : '#857462'} /><ellipse cx={bx - r * 0.25} cy={by - r * 0.2} rx={r * 0.5} ry={r * 0.3} fill={malam ? '#5A4E42' : '#9C8B74'} /></g>;
      })}
    </g>
  );
  const semak = (x: number, y: number, kunci: string) => {
    const [bx, by] = P(x, y);
    return (
      <g key={kunci}>
        <ellipse cx={bx} cy={by} rx={30} ry={10} fill="#000" opacity={0.1} />
        <ellipse cx={bx - 12} cy={by - 10} rx={18} ry={14} fill={malam ? '#3E5040' : '#7E8A4A'} />
        <ellipse cx={bx + 10} cy={by - 13} rx={20} ry={15} fill={malam ? '#465A46' : '#8F9A58'} />
      </g>
    );
  };
  // gua dari luar: bukit berbatu (lapisan kontur bertingkat), mulut gua di lereng depan, batu besar
  if (gua) {
    const [mx, my] = [gua.x, gua.y]; // titik mulut gua di tanah
    const R0 = 250, TINGGI = 360;
    const cx = mx - R0 * 0.72, cy = my - R0 * 0.72; // pusat bukit di belakang mulut
    const [sx0, sy0] = P(mx, my, 0);
    const busur = Array.from({length: 15}).map((_, q) => {
      const a = Math.PI * (q / 14);
      return [sx0 + Math.cos(a) * 66, sy0 - 6 - Math.sin(a) * 120 - 20] as [number, number];
    });
    objek.push({kunci: cx + cy, el: (
      <g key="bukit">
        {bukitBatu(cx, cy, R0, TINGGI, 0, 'bk0')}
        {!gua.potong && <polygon points={poli([[sx0 + 66, sy0 - 26], ...busur, [sx0 - 66, sy0 - 26], [sx0 - 74, sy0 + 4], [sx0 + 74, sy0 + 4]])} fill={terang('#8A7560', malam ? 0.45 : 0.75)} />}
        {!gua.potong && <polygon points={poli([[sx0 + 58, sy0], ...busur.map(([x, y]) => [sx0 + (x - sx0) * 0.86, y + 10] as [number, number]), [sx0 - 58, sy0]])} fill={gua.batu && malam && (gua.geser ?? 0) > 0 ? '#3A2410' : '#140E09'} />}
      </g>
    )});
    // potongan depan bukit: rongga gua terlihat dari luar (tiga orang di dalamnya), batu besar di sisi kanan rongga
    if (gua.potong) {
      const c = klem01(gua.celah ?? 0);
      const rim = Array.from({length: 36}).map((_, q) => {
        const a = (q / 36) * Math.PI * 2;
        const n = 1 + 0.06 * Math.sin(a * 5) + 0.04 * Math.sin(a * 9 + 1);
        return [sx0 + Math.cos(a) * 250 * n, sy0 - 100 + Math.sin(a) * 165 * n] as [number, number];
      });
      const rongga = rim.map(([x, y]) => [sx0 + (x - sx0) * 0.86, sy0 - 100 + (y - sy0 + 100) * 0.84] as [number, number]);
      const bx = sx0 + 178 + c * 60, by = sy0 - 70;
      objek.push({kunci: cx + cy + 0.5, el: (
        <g key="rongga">
          <polygon points={poli(rim)} fill={terang('#7A6650', malam ? 0.6 : 0.85)} />
          <polygon points={poli(rongga)} fill="#231A13" />
          <ellipse cx={sx0} cy={sy0 + 6} rx={200} ry={52} fill="#3E3328" />
          {[[-150, -190], [-60, -230], [70, -225], [150, -185]].map(([dx, dy], q) => (
            <path key={q} d={`M ${sx0 + dx - 14} ${sy0 + dy} L ${sx0 + dx} ${sy0 + dy + 34 + (q % 2) * 14} L ${sx0 + dx + 14} ${sy0 + dy} Z`} fill="#3A2E24" />
          ))}
          {c > 0 && <polygon points={poli([[bx - 70, by - 70], [bx - 70 + 14 + c * 46, by - 80], [sx0 + 40, sy0 + 40], [sx0 - 90, sy0 + 30]])} fill="#FFE9B0" opacity={0.12 + c * 0.3} />}
          {c > 0 && <polygon points={poli([[bx - 72, by - 80], [bx - 72 + 6 + c * 40, by - 86], [bx - 72 + 6 + c * 40, by + 60], [bx - 72, by + 64]])} fill="#FFF1C8" opacity={0.5 + c * 0.5} />}
          <g transform={`translate(${bx} ${by}) rotate(${c * 12})`}>{bongkah(80, 96)}</g>
        </g>
      )});
    }
    // hiasan di sekitar mulut gua: bongkah batu, semak, sisa api unggun pelancong
    [[mx + 170, my - 60], [mx - 40, my + 150], [mx + 260, my + 120]].forEach(([x, y], q) => objek.push({kunci: x + y, el: batuKecil(x, y, 3 + q, `gm${q}`)}));
    [[mx + 120, my + 40], [mx - 150, my + 90], [mx + 300, my - 150]].forEach(([x, y], q) => objek.push({kunci: x + y, el: semak(x, y, `gsm${q}`)}));
    if (gua.batu) {
      const g = Easing.inOut(Easing.cubic)(klem01(gua.geser ?? 0));
      const j = gua.jatuh === undefined ? 1 : Easing.in(Easing.quad)(klem01(gua.jatuh));
      const [bx, by] = P(mx + 25 + g * 110, my + 25 - g * 110, 70 + (1 - j) * 320);
      const putar = (1 - j) * -50 + g * 18;
      objek.push({kunci: mx + my + 60, el: (
        <g key="batuBesar">
          {g > 0 && malam && <ellipse cx={sx0} cy={sy0 - 60} rx={60 * g + 20} ry={70} fill="#FFB860" opacity={0.25 * g} />}
          <g transform={`translate(${bx} ${by}) rotate(${putar})`}>{bongkah(92, 84)}</g>
        </g>
      )});
    }
  }
  // dalam gua: celah cahaya di dinding belakang
  if (celah !== undefined && pulau) {
    const {w, d} = pulau;
    const yW = -d / 2 + 30, cx = -30;
    const c = klem01(celah);
    const lebar = 20 + c * 120;
    objek.push({kunci: -999, el: (
      <g key="celah">
        <polygon points={poli([P(cx - 70, yW, 0), P(cx + 70, yW, 0), P(cx + 70, yW, 170), P(cx - 70, yW, 170)])} fill="#4A4036" />
        <polygon points={poli([P(cx + 70 - lebar, yW, 6), P(cx + 70, yW, 6), P(cx + 70, yW, 160), P(cx + 70 - lebar, yW, 160)])} fill="#FFE9B0" opacity={0.25 + c * 0.75} />
        <polygon points={poli([P(cx + 70 - lebar, yW, 0), P(cx + 70, yW, 0), P(cx + 90, yW + 200 + c * 120, 0), P(cx + 70 - lebar - 40, yW + 200 + c * 120, 0)])} fill="#FFE9B0" opacity={0.1 + c * 0.25} />
      </g>
    )});
    // dinding batu belakang (dua sisi)
    [{x: -w / 2, y: -d / 2, w, d: 30, h: 210, warna: '#7E7060'}, {x: -w / 2, y: -d / 2, w: 30, d, h: 210, warna: '#706352'}].forEach((k, i) =>
      objek.push({kunci: -1000 - i, el: kotak(k, `dg${i}`)}));
  }
  if (gunungBesar) {
    const {x: gx, y: gy, r, h} = gunungBesar;
    const g = gunungBesar.guncang ?? 0;
    const dx = g * Math.sin(f * 0.9) * 7, dy = g * Math.cos(f * 1.1) * 3;
    // jalan setapak melingkar menuju puncak
    const jalurNaik = Array.from({length: 60}).map((_, q) => {
      const u = q / 59;
      const a = 1.2 + u * Math.PI * 2.2;
      const rr = r * (1 - u * 0.86) * 0.98;
      return P(gx + Math.cos(a) * rr, gy + Math.sin(a) * rr * 0.95, h * (1 - Math.pow(1 - u, 1.6)) + 4);
    });
    objek.push({kunci: gx + gy, el: (
      <g key="gunungBesar" transform={`translate(${dx} ${dy})`}>
        {bukitBatu(gx, gy, r, h, 2, 'gb0')}
        <polyline points={poli(jalurNaik)} fill="none" stroke={malam ? '#6A5C4C' : '#C9B48E'} strokeWidth={7} strokeDasharray="16 10" opacity={0.85} />
        {g > 0 && [0.3, 0.55, 0.8].map((k, q) => {
          const [bx, by] = P(gx + r * k * 0.7, gy + r * (1 - k) * 0.6, h * (1 - k) * 0.5);
          return <path key={q} d={`M ${bx - 18} ${by} l 8 -14 l 8 12 l 8 -16 l 8 14`} stroke="#4A3A2A" strokeWidth={3} fill="none" opacity={g} />;
        })}
      </g>
    )});
  }
  if (perahu) {
    const {x: bx0, y: by0} = perahu;
    const t = klem01(perahu.terbalik ?? 0);
    const ayun = Math.sin(f / 14) * 4;
    // garis gelombang di permukaan laut
    const ombak = Array.from({length: 14}).map((_, q) => {
      const ox = -300 + acak(q * 5) * 600, oy = -260 + acak(q * 11) * 520;
      const [sx, sy] = P(ox + Math.sin(f / 30 + q) * 12, oy);
      return <path key={`om${q}`} d={`M ${sx - 26} ${sy} q 13 -8 26 0 q 13 8 26 0`} stroke="#DCEEF7" strokeWidth={3} fill="none" opacity={0.55} />;
    });
    const L = 170, B = 52;
    const tepi = (z: number, kecil: number) => Array.from({length: 24}).map((_, q) => {
      const a = (q / 24) * Math.PI * 2;
      const ujung = Math.pow(Math.abs(Math.sin(a)), 0.7);
      return P(bx0 + Math.cos(a) * L * kecil, by0 + Math.sin(a) * B * kecil * ujung, z);
    });
    const dek = tepi(46, 1), lunas = tepi(0, 0.78);
    const sisi: [number, number][] = [...dek.slice(0, 13), ...lunas.slice(0, 13).reverse()];
    const [mx, my] = P(bx0 - 10, by0, 46), [tx, ty] = P(bx0 - 10, by0, 300);
    const [lx, ly] = P(bx0 + 120, by0, 70);
    const [cx0, cy0] = P(bx0, by0, 20);
    objek.push({kunci: bx0 + by0 - 1, el: (
      <g key="perahu">
        {ombak}
        <ellipse cx={cx0} cy={cy0 + 26} rx={L * 1.25 + t * 60} ry={B * 1.1 + t * 30} fill="#2E5A78" opacity={0.35} />
        <g transform={`translate(0 ${ayun + t * 30}) rotate(${t * 28} ${cx0} ${cy0})`} opacity={1 - klem01(t * 1.6)}>
          <polygon points={poli(sisi)} fill={malam ? '#4A3020' : '#7A5634'} stroke="#4A3020" strokeWidth={3} />
          <polygon points={poli(dek)} fill={malam ? '#6A4A30' : '#A87A4A'} stroke="#5A3A22" strokeWidth={3} />
          {[-80, -20, 40, 100].map((k, q) => { const [a1, b1] = P(bx0 + k, by0 - B * 0.8, 46), [a2, b2] = P(bx0 + k, by0 + B * 0.8, 46); return <line key={q} x1={a1} y1={b1} x2={a2} y2={b2} stroke="#7A5634" strokeWidth={3} />; })}
          <line x1={mx} y1={my} x2={tx} y2={ty} stroke="#5A3A22" strokeWidth={7} />
          <polygon points={poli([[tx + 4, ty + 6], [lx, ly], [mx + 4, my - 14]])} fill="#F2EBDD" stroke="#C9B79A" strokeWidth={3} opacity={1 - t} />
        </g>
        {t > 0.3 && (() => {
          // perahu terbalik: lambung di atas air, lunas menghadap ke langit
          const op = klem01((t - 0.3) / 0.5);
          const atas = tepi(18, 0.95), bawah = tepi(-6, 1);
          const sisi2: [number, number][] = [...atas.slice(0, 13), ...bawah.slice(0, 13).reverse()];
          const [k1x, k1y] = P(bx0 - L * 0.8, by0, 22), [k2x, k2y] = P(bx0 + L * 0.8, by0, 22);
          return (
            <g opacity={op} transform={`translate(0 ${ayun * 0.6})`}>
              <polygon points={poli(sisi2)} fill="#4A3020" />
              <polygon points={poli(atas)} fill={malam ? '#5A3A26' : '#6E4A2C'} stroke="#3A2416" strokeWidth={3} />
              <line x1={k1x} y1={k1y} x2={k2x} y2={k2y} stroke="#3A2416" strokeWidth={6} />
            </g>
          );
        })()}
        {t > 0 && [0, 1, 2].map((q) => <ellipse key={`cp${q}`} cx={cx0} cy={cy0 + 30} rx={(L + q * 50) * (0.6 + t * 0.6)} ry={(B + q * 18) * (0.6 + t * 0.6)} fill="none" stroke="#EAF6FB" strokeWidth={4} opacity={t * (0.6 - q * 0.15)} />)}
      </g>
    )});
  }
  // tokoh tambahan
  figur.forEach((fg, i) => {
    let [x, y] = [fg.x, fg.y];
    let balik = fg.balik;
    if (fg.ikutJalur !== undefined && jalan) {
      const [jx, jy, js] = titikJalur(JALUR, dJalan - fg.ikutJalur);
      [x, y] = [jx, jy];
      const [ax, ay] = JALUR[js], [bx, by] = JALUR[js + 1];
      balik = bx - ax - (by - ay) < 0;
    }
    objek.push({kunci: x + y + 0.5, el: gambarFigur({...fg, balik}, x, y, `fg${i}`)});
  });
  // tokoh utama
  if (!tanpaUtama) {
    if (diam === 'duduk') {
      const x = MJ.x + 180, y = MJ.y + 345;
      objek.push({kunci: x + y, el: orang(x, y, 'utama', <TokohDuduk x={0} warna="#3F6A6A" kainKepala="#D8CDB8" skala={1.25} menunduk />, true)});
    } else {
      let balikUtama = false;
      if (jalan) {
        const [ax, ay] = JALUR[seg], [bx, by] = JALUR[seg + 1];
        balikUtama = bx - ax - (by - ay) < 0;
      }
      const u: Figur = {x: wx, y: wy, tinggi: 360, langkah: !!jalan, balik: balikUtama, gerak: wudhu ? 'angkat' : 'diam', ...utama};
      objek.push({kunci: wx + wy + 1, el: gambarFigur(u, wx, wy, 'utama')});
    }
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
  // cahaya Rasulullah ﷺ (pilihan B: sosok samar tertutup sinar, tanpa wajah)
  if (nur) {
    objek.push({kunci: nur[0] + nur[1] + 2, el: orang(nur[0], nur[1], 'nur', <NurSosok x={0} />)});
  }
  // pintu taubat di arah barat (cahaya)
  if (pintuBarat) {
    const PX = pintuBarat.x ?? PINTU_X, PY0 = pintuBarat.y0 ?? PINTU_Y0, PY1 = pintuBarat.y1 ?? PINTU_Y1, PH = pintuBarat.h ?? PINTU_H;
    const tb = pintuBarat.x === undefined ? 80 : 36;
    const buka = pintuBarat.buka === undefined ? 1 : interpolate(f, [pintuBarat.buka, pintuBarat.buka + 30], [0, 1], klem);
    const tutup = pintuBarat.tutup === undefined ? 0 : interpolate(f, [pintuBarat.tutup, pintuBarat.tutup + 40], [0, 1], klem);
    const lebar = (PY1 - PY0) * (1 - tutup);
    const tengah = (PY0 + PY1) / 2;
    const y0 = tengah - lebar / 2, y1 = tengah + lebar / 2;
    objek.push({kunci: PX + PY0 - 200 + (pintuBarat.x === undefined ? 0 : 160), el: (
      <g key="pintuBarat" opacity={buka}>
        <polygon points={poli([P(PX, y0, 0), P(PX, y1, 0), P(PX, y1, PH), P(PX, y0, PH)])} fill="url(#cahayaPintu)" opacity={0.85 + Math.sin(f / 14) * 0.08} />
        {kotak({x: PX - tb / 2, y: PY0 - tb, w: tb, d: tb, h: PH + tb * 0.75, warna: '#E9C987'}, 'tiang1')}
        {kotak({x: PX - tb / 2, y: PY1, w: tb, d: tb, h: PH + tb * 0.75, warna: '#E9C987'}, 'tiang2')}
        {kotak({x: PX - tb / 2, y: PY0 - tb, w: tb, d: PY1 - PY0 + tb * 2, h: tb * 0.9, z0: PH + tb * 0.75, warna: '#F2D9A0'}, 'ambang')}
        {tutup > 0 && (
          <>
            <polygon points={poli([P(PX, PY0, 0), P(PX, y0, 0), P(PX, y0, PH), P(PX, PY0, PH)])} fill="#5B3E25" />
            <polygon points={poli([P(PX, y1, 0), P(PX, PY1, 0), P(PX, PY1, PH), P(PX, y1, PH)])} fill="#4A3220" />
          </>
        )}
      </g>
    )});
  }
  if (pulau) {
    const {w, d} = pulau;
    const dind: Kotak[] = pulau.dinding ? [
      {x: -w / 2, y: -d / 2, w, d: 18, h: 250, warna: pulau.dinding},
      {x: -w / 2, y: -d / 2, w: 18, d, h: 250, warna: pulau.dinding},
      ...(pulau.jendela ? [{x: -70, y: -d / 2 + 18, w: 140, d: 2, h: 90, z0: 110, warna: malam ? '#1E2A50' : '#A9D4E2'}] : []),
      ...(pulau.pintuKiri ? [{x: -w / 2 + 18, y: d * 0.05, w: 2, d: 90, h: 150, warna: '#5B3E25'}] : []),
    ] : [];
    dind.forEach((k, i) => objek.push({kunci: k.x + k.w / 2 + k.y + k.d / 2 - 2000, el: kotak(k, `dd${i}`)}));
  }
  benda.forEach((k, i) => objek.push({kunci: k.x + k.w / 2 + k.y + k.d / 2 + (k.z0 ? 5 : 0), el: kotak(k, `bd${i}`)}));
  objek.sort((a, b) => a.kunci - b.kunci);

  // --- tanah & jalan
  const tanah = poli([P(-3600, -3600), P(3600, -3600), P(3600, 3600), P(-3600, 3600)]);
  const jalanPoli = JALUR.slice(0, -1).map(([ax, ay], i) => {
    const [bx, by] = JALUR[i + 1];
    const l = Math.hypot(bx - ax, by - ay);
    const nx = (-(by - ay) / l) * 36, ny = ((bx - ax) / l) * 36;
    const ex = ((bx - ax) / l) * 36, ey = ((by - ay) / l) * 36;
    return poli([P(ax - ex + nx, ay - ey + ny), P(bx + ex + nx, by + ey + ny), P(bx + ex - nx, by + ey - ny), P(ax - ex - nx, ay - ey - ny)]);
  });

  // --- jejak langkah
  const sudahLewat = (d: number) => (jejak === 'semua' ? true : jalan ? dJalan >= d : false);
  const jejakTerakhir = JEJAK.reduce((n, d, i) => (sudahLewat(d) ? i : n), -1);
  const [ls0, ls1] = keLayar(wx, wy);
  const warnaTanah = malam ? '#3A3346' : waktu === 'merah' ? '#C99A70' : '#D9C08F';

  // --- lingkungan di sekitar diorama: gurun, kebun kurma, rumah & tenda jauh, bukit (supaya tidak kosong)
  const T_PULAU = 70;
  const hzNow = Math.sqrt(1 - (0.5 + 0.45 * tilt) ** 2);
  const sekitar = pulau ? (() => {
    const {w, d} = pulau;
    const isi: {kunci: number; el: React.ReactNode}[] = [];
    const wr = ['#C9A271', '#BE9662', '#D2AE7C', '#B98449', '#C49A63'];
    let n = 0;
    for (let gx = -3000; gx <= 3000; gx += 270) {
      for (let gy = -3000; gy <= 3000; gy += 270) {
        n++;
        const x = gx + (acak(n + 900) - 0.5) * 110, y = gy + (acak(n + 1900) - 0.5) * 110;
        const sxy = x + y, lxy = Math.abs(x - y);
        const belakang = sxy < -(w + d) / 2 - 260;
        const samping = lxy > (w + d) / 2 + 380 && sxy < 700;
        if (!belakang && !samping) continue;
        const j = acak(n + 2900);
        if (pulau.gunung) {
          // pegunungan batu: bukit kecil, bongkah batu, semak, sesekali kurma
          if (j < 0.16) isi.push({kunci: sxy, el: bukitBatu(x, y, 70 + acak(n + 77) * 70, 80 + acak(n + 88) * 110, n % 5, `gb${n}`)});
          else if (j < 0.5) isi.push({kunci: sxy, el: batuKecil(x, y, 4, `gk${n}`, 1.4)});
          else if (j < 0.7) isi.push({kunci: sxy, el: semak(x, y, `gs${n}`)});
          else if (j < 0.78) isi.push({kunci: sxy, el: pohon(x, y, 200 + n)});
          continue;
        }
        if (pulau.gurun) {
          // padang pasir terbuka: hanya batu, semak kering, dan sedikit kurma
          if (j < 0.12) isi.push({kunci: sxy, el: pohon(x, y, 200 + n)});
          else if (j < 0.4) isi.push({kunci: sxy, el: batuKecil(x, y, 3, `gk${n}`, 1.1)});
          else if (j < 0.55) isi.push({kunci: sxy, el: semak(x, y, `gs${n}`)});
          continue;
        }
        if (j < 0.4) isi.push({kunci: sxy, el: pohon(x, y, 200 + n)});
        else if (j < 0.52) {
          [[0, 0], [70, 40], [-40, 80]].forEach(([ox, oy], q) => isi.push({kunci: sxy + ox + oy, el: pohon(x + ox, y + oy, 300 + n * 3 + q)}));
        } else if (j < 0.72) {
          const k: Kotak = {x, y, w: 120 + acak(n + 3900) * 90, d: 110 + acak(n + 4900) * 80, h: 60 + acak(n + 5900) * 70, warna: wr[n % wr.length], jendela: true, hiasan: n, atapHijau: acak(n + 6900) > 0.75};
          isi.push({kunci: x + k.w / 2 + y + k.d / 2, el: kotak(k, `sk${n}`)});
        } else if (j < 0.8) {
          const tw = 120, td = 100, th = 70, warna = ['#E8DCC2', '#C9B48A', '#A8845A'][n % 3];
          isi.push({kunci: sxy, el: (
            <g key={`st${n}`}>
              <polygon points={poli([P(x, y + td), P(x + tw, y + td), P(x + tw, y + td / 2, th), P(x, y + td / 2, th)])} fill={terang(warna, 0.9)} />
              <polygon points={poli([P(x + tw, y), P(x + tw, y + td), P(x + tw, y + td / 2, th)])} fill={terang(warna, 0.7)} />
            </g>
          )});
        } else {
          const [bx, by] = P(x, y);
          isi.push({kunci: sxy, el: (
            <g key={`sm${n}`}>
              <ellipse cx={bx} cy={by} rx={34} ry={12} fill="#000" opacity={0.1} />
              <ellipse cx={bx - 14} cy={by - 12} rx={20} ry={16} fill={malam ? '#3E5040' : '#7E9A5A'} />
              <ellipse cx={bx + 12} cy={by - 16} rx={22} ry={18} fill={malam ? '#465A46' : '#8FAA66'} />
              <ellipse cx={bx + 40} cy={by - 2} rx={16} ry={8} fill={malam ? '#5A5266' : '#B8A27A'} />
            </g>
          )});
        }
      }
    }
    isi.sort((a, b) => a.kunci - b.kunci);
    // bukit di kejauhan, dua lapis (makin jauh makin pucat)
    const punggung = (jarak: number, tinggi: number, biji: number, warna: string) => {
      const kiri = Array.from({length: 15}).map((_, i): [number, number] => P(-jarak, jarak - i * (jarak / 7), i === 0 || i === 14 ? 0 : tinggi * (0.45 + acak(biji + i) * 0.55)));
      const kanan = Array.from({length: 15}).map((_, i): [number, number] => P(-jarak + i * (jarak / 7), -jarak, i === 0 || i === 14 ? 0 : tinggi * (0.45 + acak(biji + 50 + i) * 0.55)));
      return (
        <g key={`bk${biji}`}>
          <polygon points={poli([...kiri, P(-jarak, -jarak), P(-jarak, jarak)])} fill={warna} />
          <polygon points={poli([...kanan, P(jarak, -jarak), P(-jarak, -jarak)])} fill={warna} />
        </g>
      );
    };
    return (
      <g transform={`translate(0 ${T_PULAU * hzNow})`}>
        <polygon points={poli([P(-4200, -4200), P(4200, -4200), P(4200, 4200), P(-4200, 4200)])} fill={warnaTanah} />
        {punggung(4200, 900, 11, malam ? '#4A4560' : '#D8C3A0')}
        {punggung(3500, 520, 23, malam ? '#423C52' : '#CDB088')}
        {Array.from({length: 90}).map((_, i) => {
          const [x, y] = P(((i * 397) % 6000) - 3000, ((i * 613) % 6000) - 3000);
          return <ellipse key={`bs${i}`} cx={x} cy={y} rx={10 + (i % 4) * 6} ry={4 + (i % 3) * 2} fill="#000" opacity={0.05} />;
        })}
        {Array.from({length: 7}).map((_, i) => {
          const x = -2400 + acak(i + 8800) * 4000, y = -2400 + acak(i + 8900) * 1400;
          const [bx, by] = P(x, y);
          return <path key={`gp${i}`} d={`M ${bx - 180} ${by} Q ${bx - 30} ${by - 60} ${bx + 180} ${by} Z`} fill={malam ? '#463E52' : '#E6CC98'} opacity={0.8} />;
        })}
        {isi.map((o) => o.el)}
      </g>
    );
  })() : null;

  // --- langit hidup: awan / bintang, burung, debu (ruang layar)
  const awan = malam
    ? Array.from({length: 40}).map((_, i) => (
        <circle key={`bn${i}`} cx={acak(i + 70) * W} cy={acak(i + 170) * 900} r={1.5 + acak(i + 270) * 2.5} fill="#FFF6D8" opacity={0.4 + Math.sin(f / 9 + i) * 0.3} />
      ))
    : Array.from({length: 6}).map((_, i) => {
        const lebar = 160 + acak(i + 40) * 160;
        const x = ((acak(i + 10) * 1600 + f * (0.4 + acak(i + 20) * 0.5)) % 1700) - 300;
        const y = 120 + acak(i + 30) * 520;
        return (
          <g key={`aw${i}`} opacity={0.75}>
            <ellipse cx={x} cy={y} rx={lebar * 0.6} ry={lebar * 0.16} fill="#FFFFFF" />
            <ellipse cx={x - lebar * 0.2} cy={y - lebar * 0.1} rx={lebar * 0.28} ry={lebar * 0.18} fill="#FFFFFF" />
            <ellipse cx={x + lebar * 0.15} cy={y - lebar * 0.14} rx={lebar * 0.32} ry={lebar * 0.22} fill="#FFFFFF" />
          </g>
        );
      });
  const burung = malam ? null : Array.from({length: 4}).map((_, i) => {
    const x = ((acak(i + 500) * 1300 + f * (1.6 + i * 0.3)) % 1500) - 200;
    const y = 260 + acak(i + 600) * 380 + Math.sin(f / 20 + i) * 18;
    const kepak = Math.sin(f / 3 + i * 2) * 8;
    return <path key={`br${i}`} d={`M ${x - 14} ${y - kepak} Q ${x - 6} ${y - 4} ${x} ${y} Q ${x + 6} ${y - 4} ${x + 14} ${y - kepak}`} fill="none" stroke="#4A4038" strokeWidth={3} strokeLinecap="round" />;
  });
  const debu = Array.from({length: 22}).map((_, i) => {
    const x = (acak(i + 1200) * W + Math.sin(f / 40 + i) * 30) % W;
    const y = H - ((acak(i + 1300) * H + f * (0.6 + acak(i + 1400) * 0.8)) % H);
    return <circle key={`db${i}`} cx={x} cy={y} r={2 + acak(i + 1500) * 3} fill={malam ? '#FFE7A3' : '#FFF8E6'} opacity={0.25 + Math.sin(f / 12 + i) * 0.15} />;
  });

  // --- matahari (ruang layar)
  const posMatahari = (): [number, number, string] | null => {
    if (!matahari) return null;
    if (matahari === 'timur') return [880, interpolate(t, [0, 1], [560, 400]), '#FFD45A'];
    if (matahari === 'tenggelam') return [190, interpolate(t, [0, 1], [400, 620]), '#FF9A4A'];
    if (matahari === 'barat') return [190, interpolate(t, [0, 1], [600, 400]), '#FF6A3A'];
    const u = t;
    return [880 - 690 * u, 460 - Math.sin(u * Math.PI) * 170, '#FFD45A'];
  };
  const mt = posMatahari();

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
        <radialGradient id="cahayaPintu">
          <stop offset="0" stopColor="#FFF6D8" stopOpacity={1} />
          <stop offset="0.7" stopColor="#FFE29A" stopOpacity={0.75} />
          <stop offset="1" stopColor="#F2C46D" stopOpacity={0.3} />
        </radialGradient>
        <radialGradient id="cahayaKecil">
          <stop offset="0" stopColor="#FFF2C4" stopOpacity={0.95} />
          <stop offset="1" stopColor="#FFD98A" stopOpacity={0} />
        </radialGradient>
        <linearGradient id="sorotRahmat" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFF6D8" stopOpacity={0} />
          <stop offset="1" stopColor="#FFF2C4" stopOpacity={0.75} />
        </linearGradient>
        <radialGradient id="mataGlow">
          <stop offset="0" stopColor={mt ? mt[2] : '#FFD45A'} stopOpacity={0.7} />
          <stop offset="1" stopColor={mt ? mt[2] : '#FFD45A'} stopOpacity={0} />
        </radialGradient>
      </defs>
      <rect x={0} y={0} width={W} height={H} fill="url(#langitIso)" />
      {awan}
      {burung}
      <g transform={`translate(${PUSAT_LAYAR[0]} ${PUSAT_LAYAR[1]}) scale(${zoom}) translate(${-px} ${-py})`}>
        {sekitar}
        {pulau ? (() => {
          const {w, d} = pulau;
          const T = 70;
          const sisi = pulau.sisi ?? '#8A6440';
          return (
            <g>
              <ellipse cx={P(0, 0)[0]} cy={P(0, 0)[1] + 120} rx={w * 0.95} ry={d * 0.42} fill="#000" opacity={0.12} />
              <polygon points={poli([P(-w / 2, d / 2, 0), P(w / 2, d / 2, 0), P(w / 2, d / 2, -T), P(-w / 2, d / 2, -T)])} fill={terang(sisi, malam ? 0.6 : 1)} />
              <polygon points={poli([P(w / 2, -d / 2, 0), P(w / 2, d / 2, 0), P(w / 2, d / 2, -T), P(w / 2, -d / 2, -T)])} fill={terang(sisi, malam ? 0.45 : 0.78)} />
              <polygon points={poli([P(-w / 2, -d / 2), P(w / 2, -d / 2), P(w / 2, d / 2), P(-w / 2, d / 2)])} fill={terang(pulau.lantai, malam ? 0.6 : 1)} />
              {pulau.dinding && Array.from({length: 7}).map((_, i) => (
                <polyline key={i} points={poli([P(-w / 2, -d / 2 + (i + 1) * (d / 8)), P(w / 2, -d / 2 + (i + 1) * (d / 8))])} stroke="#000" strokeOpacity={0.06} strokeWidth={3} />
              ))}
              {pulau.gunung && (
                <>
                  {[0.25, 0.5, 0.75].map((r) => (
                    <g key={r}>
                      <polyline points={poli([P(-w / 2, d / 2, -T * r), P(w / 2, d / 2, -T * r)])} stroke="#000" strokeOpacity={0.12} strokeWidth={3} />
                      <polyline points={poli([P(w / 2, -d / 2, -T * r), P(w / 2, d / 2, -T * r)])} stroke="#000" strokeOpacity={0.12} strokeWidth={3} />
                    </g>
                  ))}
                  {Array.from({length: 14}).map((_, q) => {
                    const sisiDepan = q < 7;
                    const u = ((q % 7) + 0.5) / 7;
                    const [bx, by] = sisiDepan ? P(-w / 2 + u * w, d / 2, 0) : P(w / 2, -d / 2 + u * d, 0);
                    const r = 18 + acak(q * 31) * 22;
                    return <g key={`tp${q}`}><ellipse cx={bx} cy={by} rx={r * 1.3} ry={r * 0.7} fill={terang(sisi, malam ? 0.7 : 1.15)} /><ellipse cx={bx - r * 0.3} cy={by - r * 0.25} rx={r * 0.6} ry={r * 0.32} fill={terang(sisi, malam ? 0.8 : 1.3)} /></g>;
                  })}
                  {Array.from({length: 26}).map((_, q) => {
                    const [bx, by] = P((acak(q * 11 + 5) - 0.5) * w * 0.9, (acak(q * 23 + 9) - 0.5) * d * 0.9);
                    return q % 3 === 0
                      ? <path key={`rp${q}`} d={`M ${bx - 8} ${by} l 3 -12 l 3 10 l 3 -14 l 3 12 l 3 -9 l 2 10`} stroke={malam ? '#5A6A4A' : '#9A8A4A'} strokeWidth={2} fill="none" />
                      : <ellipse key={`kr${q}`} cx={bx} cy={by} rx={4 + (q % 4) * 2} ry={2.5 + (q % 3)} fill={malam ? '#4A4036' : '#A08A6E'} opacity={0.8} />;
                  })}
                </>
              )}
              {pulau.tikar && <polygon points={poli([P(-w * 0.3, -d * 0.2), P(w * 0.3, -d * 0.2), P(w * 0.3, d * 0.3), P(-w * 0.3, d * 0.3)])} fill="#A8844F" opacity={0.85} stroke="#8A6A3A" strokeWidth={4} />}
            </g>
          );
        })() : <polygon points={tanah} fill={warnaTanah} />}
        {D.bercak.map((b, i) => {
          const pts = Array.from({length: 24}).map((_, j) => P(b.x + Math.cos((j / 24) * Math.PI * 2) * b.rx, b.y + Math.sin((j / 24) * Math.PI * 2) * b.ry));
          return <polygon key={`bc${i}`} points={poli(pts)} fill={malam ? terang(b.warna, 0.45) : b.warna} opacity={0.45} />;
        })}
        {!pulau && Array.from({length: 160}).map((_, i) => {
          const [x, y] = P(((i * 397) % 3600) - 1800, ((i * 613) % 3600) - 1800);
          return <ellipse key={i} cx={x} cy={y} rx={6 + (i % 4) * 3} ry={3 + (i % 3)} fill="#000" opacity={0.06} />;
        })}
        {D.bukitPasir && Array.from({length: 18}).map((_, i) => {
          const x = -1200 + acak(i + 8000) * 2600, y = -1500 + acak(i + 8100) * 3000;
          if (Math.hypot(x - NB.x, y - NB.y) < 620 || Math.hypot(x - NG.x, y - NG.y) < 620 || Math.hypot(x - OASE[0], y - OASE[1]) < 300) return null;
          const [sx, sy] = P(x, y);
          return <path key={`bp${i}`} d={`M ${sx - 120} ${sy} Q ${sx - 20} ${sy - 46} ${sx + 120} ${sy} Z`} fill={malam ? '#463E52' : '#E6CC98'} opacity={0.9} />;
        })}
        {D.bukit && [[-1300, -2600, 900, 260], [-200, -2800, 1100, 340], [900, -2600, 800, 220]].map(([bx, by, bw, bh], i) => (
          <g key={`bk${i}`}>
            <polygon points={poli([P(bx, by + bw * 0.5), P(bx + bw, by + bw * 0.5), P(bx + bw * 0.5, by + bw * 0.25, bh)])} fill={malam ? '#3A3048' : '#B9875A'} />
            <polygon points={poli([P(bx + bw, by), P(bx + bw, by + bw * 0.5), P(bx + bw * 0.5, by + bw * 0.25, bh)])} fill={malam ? '#2E263A' : '#9C6E45'} />
          </g>
        ))}
        {(!pulau || jalurProp) && jalanPoli.map((pts, i) => <polygon key={i} points={pts} fill={malam ? '#4A4256' : '#E9D6A8'} />)}
        {D.adaMasjid && (
          <>
            <polygon points={poli([P(MJ.x, MJ.y), P(MJ.x + MJ.w, MJ.y), P(MJ.x + MJ.w, MJ.y + MJ.d), P(MJ.x, MJ.y + MJ.d)])} fill={malam ? '#4A4058' : '#E6D2A2'} />
            <polygon points={poli([P(MJ.x + 20, MJ.y + 20), P(MJ.x + MJ.w - 20, MJ.y + 20), P(MJ.x + MJ.w - 20, MJ.y + 140), P(MJ.x + 20, MJ.y + 140)])} fill="#A8844F" opacity={0.8} />
          </>
        )}
        {peta === 'dua_negeri' && (
          <polygon points={poli([P(LAPANGAN_NG.x, LAPANGAN_NG.y), P(LAPANGAN_NG.x + LAPANGAN_NG.w, LAPANGAN_NG.y), P(LAPANGAN_NG.x + LAPANGAN_NG.w, LAPANGAN_NG.y + LAPANGAN_NG.d), P(LAPANGAN_NG.x, LAPANGAN_NG.y + LAPANGAN_NG.d)])} fill={malam ? '#4A4058' : '#E6D2A2'} stroke="#B88D5C" strokeWidth={6} />
        )}
        {JEJAK.map((d, i) => {
          if (!jejak || !sudahLewat(d)) return null;
          const [x, y] = titikJalur(JALUR, d);
          const [sx, sy] = P(x, y);
          const warna = jejak === 'turun' ? '#F2B8A8' : jejak === 'naik' || jejak === 'semua' ? '#F2C46D' : '#8A6F45';
          return (
            <g key={i}>
              <ellipse cx={sx - 6} cy={sy} rx={7} ry={4} fill={warna} opacity={0.9} />
              <ellipse cx={sx + 6} cy={sy + 3} rx={7} ry={4} fill={warna} opacity={0.9} />
            </g>
          );
        })}
        {malam && D.adaMasjid && <ellipse cx={P(MJ.x + 180, MJ.y + 200)[0]} cy={P(MJ.x + 180, MJ.y + 200)[1]} rx={520} ry={360} fill="url(#cahayaMasjid)" />}
        {objek.map((o) => o.el)}
        {lampu.map(([x, y, z], i) => {
          const [sx, sy] = P(x, y, z);
          return (
            <g key={`lp${i}`}>
              <circle cx={sx} cy={sy - 14} r={150 + Math.sin(f / 8 + i) * 8} fill="url(#cahayaKecil)" opacity={malam ? 0.85 : 0.4} />
              <ellipse cx={sx} cy={sy} rx={16} ry={7} fill="#A85E38" />
              <path d={`M ${sx - 4} ${sy - 4} Q ${sx} ${sy - 26 - Math.sin(f / 5) * 3} ${sx + 4} ${sy - 4} Z`} fill="#FFD45A" />
            </g>
          );
        })}
        {cahayaDoa.map(([x, y], i) => {
          const [sx, sy] = P(x, y);
          const m = interpolate(f, [10 + i * 9, 30 + i * 9], [0, 1], klem);
          return <circle key={`cd${i}`} cx={sx} cy={sy - 40} r={70 * m} fill="url(#cahayaKecil)" opacity={0.8 + Math.sin(f / 10 + i) * 0.15} />;
        })}
        {D.adaMasjid && (hati || diam === 'duduk' || malam) && (
          <circle cx={P(MJ.x + 180, MJ.y + 345)[0]} cy={P(MJ.x + 180, MJ.y + 345)[1] - 30} r={90} fill="#FFE7A3" opacity={diam === 'duduk' || (malam && diam) ? 0.25 + Math.sin(f / 12) * 0.05 : 0} />
        )}
      </g>
      {debu}
      {malam && <rect x={0} y={0} width={W} height={H} fill="#0E0B24" opacity={0.25} />}
      {waktu === 'fajar' && <rect x={0} y={0} width={W} height={H} fill="#FF9E6A" opacity={0.12} />}
      {waktu === 'merah' && <rect x={0} y={0} width={W} height={H} fill="#7A1E10" opacity={0.18 + Math.sin(f / 9) * 0.04} />}
      {sorot && (() => {
        const [a, b] = keLayar(sorot.x, sorot.y);
        const m = interpolate(f, [sorot.mulai ?? 0, (sorot.mulai ?? 0) + 30], [0, 1], klem);
        const lb = 170 * zoom;
        return (
          <g opacity={m}>
            <polygon points={`${a - lb * 0.5},0 ${a + lb * 0.5},0 ${a + lb},${b} ${a - lb},${b}`} fill="url(#sorotRahmat)" />
            <ellipse cx={a} cy={b} rx={lb * 1.1} ry={lb * 0.45} fill="#FFF2C4" opacity={0.45} />
            <Kilau x={a} y={b - 40 * zoom} lebar={lb * 2} jumlah={12} />
          </g>
        );
      })()}
      {mt && (
        <g>
          <circle cx={mt[0]} cy={mt[1]} r={190} fill="url(#mataGlow)" />
          <circle cx={mt[0]} cy={mt[1]} r={62} fill={mt[2]} />
          <circle cx={mt[0]} cy={mt[1]} r={62} fill="none" stroke="#FFF6D8" strokeWidth={5} opacity={0.6} />
        </g>
      )}
      {arahMata && (
        <>
          <Label x={150} y={760} isi="BARAT" tinggi={40} jenis={matahari === 'barat' ? 'turun' : 'gelap'} />
          <Label x={930} y={760} isi="TIMUR" tinggi={40} />
        </>
      )}
      {hati && <HatiCahaya x={ls0} y={ls1 - 360 * sk * zoom * 0.62} skala={0.55 * zoom / 2} />}
      {D.adaMasjid && (diam === 'duduk' || (malam && diam)) && (() => {
        const [a, b] = keLayar(MJ.x + 180, MJ.y + 300);
        return <Kilau x={a} y={b} lebar={260 * zoom} jumlah={14} />;
      })()}
      {jejak && jejak !== 'semua' && JEJAK.map((d, i) => {
        if (i > jejakTerakhir || i < jejakTerakhir - 2) return null;
        const [x, y] = titikJalur(JALUR, d);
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
      {garis.map((g, i) => {
        const m0 = g.mulai ?? 5;
        const [a0, b0] = keLayar(g.dari[0], g.dari[1]);
        const [a1, b1] = keLayar(g.ke[0], g.ke[1]);
        const p = interpolate(f, [m0, m0 + 30], [0, 1], klem);
        if (p <= 0) return null;
        const w = g.warna ?? '#F2C46D';
        return (
          <g key={`gr${i}`}>
            <line x1={a0} y1={b0} x2={a0 + (a1 - a0) * p} y2={b0 + (b1 - b0) * p} stroke={w} strokeWidth={6} strokeDasharray="18 10" />
            <circle cx={a0} cy={b0} r={10} fill={w} />
            {p > 0.98 && <circle cx={a1} cy={b1} r={10} fill={w} />}
            {g.isi && <Label x={(a0 + a1) / 2} y={(b0 + b1) / 2} isi={g.isi} jenis={g.jenis ?? 'emas'} mulai={m0 + 28} tinggi={g.tinggi ?? 70} />}
          </g>
        );
      })}
      {label.map((l, i) => {
        if (l.sampai !== undefined && f > l.sampai) return null;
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

const TW = titikJalur(JALUR_DN, 600);
const KAAB = '#2F5A7A';
const KAMAR = {w: 520, d: 460, lantai: '#C9A87A', sisi: '#7A5634', dinding: '#D9BC8C', jendela: true, pintuKiri: true};
const PASIR = {w: 520, d: 460, lantai: '#E2C892', sisi: '#B08850'};
const MUSAFIR_50: Partial<Figur> = {warna: '#6B5A3A', kain: '#E8DCC2', gaya: 'sorban'};
// tokoh tetap video 63-67 (warna & gaya sama di semua adegan)
const FATHIMAH: Partial<Figur> = {warna: '#5A4A5A', gaya: 'kerudung', tinggi: 310};
const PUTRI_64: Partial<Figur> = {warna: '#4E5B7A', gaya: 'kerudung', tinggi: 310};
const SAAD_64: Figur = {x: -200, y: 60, pose: 'duduk', warna: '#6B5A3A', gaya: 'sorban'};
const RAJA_65: Partial<Figur> = {warna: '#6A2A4A', kain: '#D9A520', gaya: 'sorban', tinggi: 370};
const SIHIR_65: Partial<Figur> = {warna: '#2A2A30', kain: '#4A2A5A', uban: true, tinggi: 350};
const RAHIB_65: Partial<Figur> = {warna: '#5C4434', kain: '#5C4434', uban: true, tinggi: 350};
const PEMUDA_65: Partial<Figur> = {warna: '#3F6A6A', gaya: 'peci', tinggi: 310};
const TEMAN_65: Partial<Figur> = {warna: '#7A4A4A', kain: '#C9A271', tinggi: 340};
const JALAN_65: Kotak[] = [{x: -340, y: -60, w: 680, d: 120, h: 2, warna: '#CDB07A'}];
const PERABOT: Kotak[] = [
  {x: -240, y: -210, w: 120, d: 40, h: 70, warna: '#7A5634'}, // rak
  {x: -232, y: -206, w: 30, d: 30, h: 22, z0: 70, warna: '#8A3A32'}, // kitab
  {x: -196, y: -206, w: 30, d: 30, h: 16, z0: 70, warna: '#3F6A6A'},
  {x: 170, y: -210, w: 50, d: 50, h: 40, warna: '#A85E38'}, // gentong
]; // titik wafat: lewat separuh jalan

export const latarIso = (nama: string, durasi: number): React.ReactNode | null => {
  const [latar, gaya] = nama.split('@') as [string, GayaKamera | undefined];
  const el = latarIsoDasar(latar, durasi);
  return el && gaya ? <GayaCtx.Provider value={gaya}>{el}</GayaCtx.Provider> : el;
};

const latarIsoDasar = (latar: string, durasi: number): React.ReactNode | null => {
  const fr = (x: number) => Math.round(durasi * x);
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

    /* ===== umum ===== */
    case 'iso_nur':
      return <Kota durasi={durasi} kam={[[0, 360, -520, 1.5, 0.35], [1, 360, -580, 2.1, 0.5]]} tanpaUtama nur={[MJ.x + 180, MJ.y + 95]}
        jamaahDi={{x: MJ.x + 55, y: MJ.y + 200, baris: 3, kol: 6}} label={[{x: MJ.x + 180, y: MJ.y + 95, z: 60, isi: 'RASULULLAH ﷺ BERSABDA', jenis: 'emas', mulai: 10, tinggi: 190}]} />;
    case 'iso_bersama':
      return <Kota durasi={durasi} kam={[[0, 360, -500, 1.1, 0.45], [1, 360, -560, 1.6, 0.7]]} jamaah tanpaUtama
        cahayaDoa={[[MJ.x + 100, MJ.y + 230], [MJ.x + 250, MJ.y + 230], [MJ.x + 175, MJ.y + 290]]}
        label={[{x: MJ.x + 180, y: MJ.y + 250, z: 60, isi: 'BERSAMA YANG DICINTAI', jenis: 'emas', mulai: fr(0.35), tinggi: 170}]} />;

    /* ===== kitab 16 & 17: siang, malam, matahari ===== */
    case 'iso_siang':
      return <Kota durasi={durasi} kam={[[0, 760, 140, 1.5, 0.2], [1, 300, 60, 0.85, 0.35]]} tanpaUtama matahari="timur" arahMata
        label={[{x: 720, y: 100, z: 80, isi: 'SIANG HARI', mulai: 8, tinggi: 150}]} />;
    case 'iso_malam_taubat':
      return <Kota durasi={durasi} waktu="malam" kam={[[0, -260, 300, 1.7, 0.3], [1, -200, 320, 1.15, 0.45]]} tanpaUtama
        figur={[{x: -550, y: 362, pose: 'duduk', menunduk: true}, {x: -345, y: 362, pose: 'duduk', menunduk: true, warna: '#6B5A3A'}, {x: -115, y: 362, pose: 'duduk', menunduk: true, warna: '#4E5B7A'}, {x: 95, y: 362, pose: 'duduk', menunduk: true, warna: '#7A4A4A', gaya: 'kerudung'}]}
        cahayaDoa={[[-550, 362], [-345, 362], [-115, 362], [95, 362]]}
        label={[{x: -550, y: 362, z: 40, isi: 'BERTAUBAT', jenis: 'naik', mulai: 14, tinggi: 120}, {x: -115, y: 362, z: 40, isi: 'BERTAUBAT', jenis: 'naik', mulai: 32, tinggi: 120}, {x: -230, y: 362, z: 40, isi: 'MALAM HARI', mulai: 4, tinggi: 260}]} />;
    case 'iso_siang_taubat':
      return <Kota durasi={durasi} matahari="timur" kam={[[0, 500, 120, 1.6, 0.3], [1, 300, 60, 1.1, 0.4]]} tanpaUtama
        figur={[{x: 560, y: 250, pose: 'duduk', menunduk: true, warna: '#5C6B3A'}, {x: 380, y: -100, pose: 'duduk', menunduk: true}, {x: 230, y: 430, pose: 'duduk', menunduk: true, warna: '#7A4A4A'}]}
        cahayaDoa={[[560, 250], [380, -100], [230, 430]]}
        label={[{x: 560, y: 250, z: 40, isi: 'BERTAUBAT', jenis: 'naik', mulai: 14, tinggi: 120}, {x: 380, y: -100, z: 40, isi: 'BERTAUBAT', jenis: 'naik', mulai: 30, tinggi: 120}, {x: 420, y: 150, z: 40, isi: 'SIANG HARI', mulai: 4, tinggi: 280}]} />;
    case 'iso_siklus':
      return <Kota durasi={durasi} matahari="lintas" arahMata kam={[[0, -1000, 0, 0.6, 0.25], [1, -1250, -50, 0.55, 0.35]]} tanpaUtama pintuBarat={{}}
        label={[{x: PINTU_X, y: (PINTU_Y0 + PINTU_Y1) / 2, z: PINTU_H, isi: 'PINTU TAUBAT TERBUKA', jenis: 'naik', mulai: 12, tinggi: 120}]} />;
    case 'iso_barat':
      return <Kota durasi={durasi} waktu="merah" matahari="barat" arahMata kam={[[0, -1050, -50, 0.62, 0.25], [1, -1300, -80, 0.55, 0.3]]} tanpaUtama pintuBarat={{tutup: fr(0.45)}}
        label={[{x: -500, y: 0, z: 0, isi: 'TERBIT DARI BARAT', jenis: 'turun', mulai: 8, tinggi: 220}, {x: PINTU_X, y: (PINTU_Y0 + PINTU_Y1) / 2, z: PINTU_H, isi: 'PINTU TAUBAT DITUTUP', jenis: 'turun', mulai: fr(0.6), tinggi: 120}]} />;
    case 'iso_terbit_timur':
      return <Kota durasi={durasi} waktu="fajar" matahari="timur" arahMata kam={[[0, 200, 100, 0.8, 0.25], [1, 500, 120, 1.1, 0.3]]} jalan={[0, 420]}
        label={[{x: 760, y: 120, z: 60, isi: 'TERBIT DARI TIMUR', jenis: 'emas', mulai: 8, tinggi: 180}]} />;
    case 'iso_diterima':
      return <Kota durasi={durasi} waktu="fajar" ikut={{zoom: 1.8, tilt: 0.3}} jalan={[420, 1250]} hati
        label={[{x: 0, y: 0, isi: 'TAUBAT DITERIMA', jenis: 'naik', ikutJalan: true, mulai: fr(0.3), tinggi: 150}]} />;
    case 'iso_langkah_taubat':
      return <Kota durasi={durasi} matahari="timur" kam={[[0, -560, 330, 2.2, 0.15], [1, -320, 380, 1.6, 0.25]]} jalan={[0, 340]} jejak="hitung"
        label={[{x: 0, y: 0, isi: 'MASIH ADA WAKTU', jenis: 'naik', ikutJalan: true, mulai: fr(0.35), tinggi: 210}]} />;

    /* ===== kitab 18: ajal ===== */
    case 'iso_jalan_hidup':
      return <Kota durasi={durasi} ikut={{zoom: 1.15, tilt: 0.35}} jalan={[0, 1500]}
        label={[{x: -550, y: 380, z: 0, isi: 'MUDA', mulai: 4, tinggi: 150}, {x: -100, y: 380, z: 0, isi: 'DEWASA', mulai: fr(0.25), tinggi: 150}, {x: 350, y: 100, z: 0, isi: 'TUA', mulai: fr(0.55), tinggi: 150}, {x: 350, y: -330, z: 48, isi: 'PINTU TAUBAT TERBUKA', jenis: 'naik', mulai: fr(0.7), tinggi: 150}]} />;
    case 'iso_pintu_taubat':
      return <Kota durasi={durasi} kam={[[0, 350, -200, 2.4, 0.2], [1, 350, -300, 1.9, 0.3]]} jalan={[1420, 1640]} sorot={{x: 350, y: -340, mulai: 6}}
        label={[{x: 350, y: -340, z: 48, isi: 'TAUBAT DITERIMA', jenis: 'naik', mulai: fr(0.3), tinggi: 170}]} />;
    case 'iso_ujung_hidup':
      return <Kota durasi={durasi} waktu="malam" kam={[[0, -470, 360, 3.0, 0.3], [1, -480, 370, 2.4, 0.45]]} tanpaUtama
        figur={[{x: -490, y: 372, pose: 'baring', warna: '#E8DCC2'}, {x: -420, y: 345, menunduk: true, warna: '#6B5A3A'}, {x: -590, y: 350, menunduk: true, warna: '#4E5B7A', gaya: 'kerudung', tinggi: 300}, {x: -520, y: 420, pose: 'duduk', menunduk: true, warna: '#5C6B3A'}]}
        label={[{x: -490, y: 372, z: 30, isi: 'NYAWA DI TENGGOROKAN', jenis: 'turun', mulai: fr(0.3), tinggi: 210}]} />;

    /* ===== kitab 19: Zirr, kafilah, pintu di barat ===== */
    case 'iso_zirr_datang':
      return <Kota durasi={durasi} jalur={[[350, -150], [350, 380], [95, 380], [95, 352]]} kam={[[0, 340, 150, 1.3, 0.25], [1, 150, 360, 1.9, 0.3]]} jalan={[0, 830]} utama={{warna: '#4E5B7A'}}
        figur={[{x: 70, y: 352, warna: '#6B5A3A', tinggi: 370, gaya: 'sorban'}]}
        label={[{x: 0, y: 0, isi: 'ZIRR BIN HUBAISY', ikutJalan: true, mulai: 6, tinggi: 120, sampai: fr(0.6)}, {x: 70, y: 352, z: 60, isi: "SHAFWAN BIN 'ASSAL", jenis: 'emas', mulai: fr(0.62), tinggi: 160}]} />;
    case 'iso_kafilah':
      return <Kota durasi={durasi} peta="dua_negeri" jalur={JALUR_KAFILAH} ikut={{zoom: 1.5, tilt: 0.3}} jalan={[450, 1250]} utama={{pose: 'unta', warna: '#4E5B7A'}}
        figur={[{x: 0, y: 0, pose: 'unta', ikutJalur: 130, warna: '#6B5A3A'}, {x: 0, y: 0, pose: 'unta', ikutJalur: 260, warna: '#5C6B3A'}, {x: 0, y: 0, pose: 'unta', ikutJalur: 390, warna: '#7A4A4A'}]}
        label={[{x: 0, y: 0, isi: 'DALAM PERJALANAN', ikutJalan: true, mulai: 8, tinggi: 150}]} />;
    case 'iso_badui':
    case 'iso_kafilah_nur': {
      const badui = latar === 'iso_badui';
      const [ox, oy] = OASE;
      return <Kota durasi={durasi} peta="dua_negeri" kam={[[0, ox + 80, oy, 2.2, 0.3], [1, ox + 80, oy + 10, 2.7, 0.35]]} tanpaUtama nur={[ox, oy - 60]}
        figur={[
          {x: ox - 60, y: oy + 40, pose: 'duduk', warna: '#6B5A3A'}, {x: ox + 30, y: oy + 50, pose: 'duduk', warna: '#4E5B7A', balik: true}, {x: ox - 100, y: oy - 10, pose: 'duduk', warna: '#5C6B3A'}, {x: ox + 90, y: oy - 10, pose: 'duduk', warna: '#7A4A4A', balik: true},
          {x: ox + 200, y: oy + 90, warna: '#8A5A3A', tinggi: 330, gerak: badui ? 'tegur' : 'diam', balik: true, kain: '#B5473A'},
          {x: ox - 230, y: oy - 90, pose: 'unta'}, {x: ox + 250, y: oy - 170, pose: 'unta', balik: true},
        ]}
        label={badui ? [{x: ox + 200, y: oy + 90, z: 60, isi: 'SEORANG BADUI', mulai: 6, tinggi: 170}, {x: ox + 200, y: oy + 90, z: 60, isi: 'SUARA KERAS', jenis: 'turun', mulai: fr(0.45), tinggi: 260}]
          : [{x: ox, y: oy - 60, z: 60, isi: 'RASULULLAH ﷺ MENJAWAB', jenis: 'emas', mulai: 8, tinggi: 190}]} />;
    }
    case 'iso_pintu_barat':
      return <Kota durasi={durasi} arahMata kam={[[0, -900, -100, 0.6, 0.25], [1, -1500, -100, 0.85, 0.3]]} tanpaUtama pintuBarat={{buka: 6}}
        label={[{x: PINTU_X, y: (PINTU_Y0 + PINTU_Y1) / 2, z: PINTU_H, isi: 'PINTU TAUBAT', jenis: 'emas', mulai: 30, tinggi: 120}]} />;
    case 'iso_pintu_barat_ukur':
      return <Kota durasi={durasi} kam={[[0, PINTU_X + 300, -100, 0.75, 0.25], [1, PINTU_X + 300, -100, 0.68, 0.3]]} pintuBarat={{}}
        jalur={[[PINTU_X + 200, PINTU_Y0], [PINTU_X + 200, PINTU_Y1]]} jalan={[0, 420]} utama={{pose: 'unta'}}
        garis={[{dari: [PINTU_X + 120, PINTU_Y0], ke: [PINTU_X + 120, PINTU_Y1], isi: '40 / 70 TAHUN PERJALANAN', mulai: 10, tinggi: 90}]} />;

    /* ===== kitab 20: pembunuh 100 orang ===== */
    case 'iso_negeri_buruk':
      return <Kota durasi={durasi} peta="dua_negeri" waktu="merah" kam={[[0, NB.x + 150, NB.y - 150, 1.7, 0.25], [1, NB.x + 200, NB.y - 180, 1.15, 0.3]]} diam={[-380, 380]} utama={{warna: '#3A3030', kain: '#5A4A40'}}
        label={[{x: 0, y: 0, isi: '100 NYAWA', jenis: 'turun', ikutJalan: true, mulai: 10, tinggi: 120}, {x: NB.x, y: NB.y, z: 80, isi: 'NEGERI YANG BURUK', mulai: fr(0.4), tinggi: 140}]} />;
    case 'iso_dua_negeri':
      return <Kota durasi={durasi} peta="dua_negeri" kam={[[0, -150, 60, 0.66, 0.3], [1, 0, 0, 0.54, 0.38]]} diam={[-380, 380]} utama={{warna: '#3A3030', kain: '#5A4A40'}}
        label={[{x: NB.x, y: NB.y, z: 80, isi: 'NEGERI BURUK', jenis: 'turun', mulai: 6, tinggi: 140}, {x: NG.x, y: NG.y, z: 80, isi: 'NEGERI ORANG SALEH', jenis: 'naik', mulai: 20, tinggi: 140}]}
        jamaahDi={{x: LAPANGAN_NG.x + 40, y: LAPANGAN_NG.y + 40, baris: 3, kol: 5}} />;
    case 'iso_cari_alim':
      return <Kota durasi={durasi} peta="dua_negeri" jalur={[[-380, 380], [-590, 300], [-590, -405], [-680, -405]]} ikut={{zoom: 1.4, tilt: 0.3}} jalan={[0, 900]} utama={{warna: '#3A3030', kain: '#5A4A40'}}
        label={[{x: 0, y: 0, isi: '99 NYAWA', jenis: 'turun', ikutJalan: true, mulai: 6, tinggi: 120}, {x: 0, y: 0, isi: 'MENCARI ORANG ALIM', ikutJalan: true, mulai: fr(0.3), tinggi: 220}]} />;
    case 'iso_rahib':
    case 'iso_rahib_100': {
      const seratus = latar === 'iso_rahib_100';
      return <Kota durasi={durasi} peta="dua_negeri" waktu={seratus ? 'merah' : 'siang'} kam={[[0, -680, -410, 2.6, 0.25], [1, -680, -420, 2.2, 0.3]]} diam={[-700, -395]} utama={{warna: '#3A3030', kain: '#5A4A40'}}
        figur={[{x: -650, y: -428, warna: '#2A2A30', kain: '#2A2A30', tinggi: 350, balik: true, hilang: seratus ? fr(0.25) : undefined}]}
        label={seratus ? [{x: -700, y: -395, z: 60, isi: '100 NYAWA', jenis: 'turun', mulai: fr(0.4), tinggi: 180}]
          : [{x: -650, y: -428, z: 60, isi: 'RAHIB', mulai: 6, tinggi: 150}, {x: -650, y: -428, z: 60, isi: '"TIDAK ADA TAUBAT"', jenis: 'turun', mulai: fr(0.45), tinggi: 240}]} />;
    }
    case 'iso_alim':
      return <Kota durasi={durasi} peta="dua_negeri" kam={[[0, 490, 690, 2.6, 0.25], [1, 500, 680, 2.2, 0.3]]} diam={[455, 705]} utama={{warna: '#3A3030', kain: '#5A4A40'}}
        figur={[{x: 520, y: 672, warna: '#3F6A6A', tinggi: 370, gaya: 'sorban', balik: true, gerak: 'tegur'}]}
        label={[{x: 520, y: 672, z: 60, isi: 'ORANG ALIM', mulai: 6, tinggi: 150}, {x: 520, y: 672, z: 60, isi: '"ADA TAUBAT!"', jenis: 'naik', mulai: fr(0.4), tinggi: 240}]} />;
    case 'iso_perjalanan':
      return <Kota durasi={durasi} peta="dua_negeri" ikut={{zoom: 1.5, tilt: 0.3}} jalan={[0, 600]} utama={{warna: '#3A3030', kain: '#5A4A40'}} hati
        label={[{x: 0, y: 0, isi: 'MENUJU NEGERI ORANG SALEH', jenis: 'naik', ikutJalan: true, mulai: 10, tinggi: 200}]} />;
    case 'iso_wafat':
    case 'iso_rahmat_kata':
    case 'iso_azab_kata':
    case 'iso_rahmat': {
      const L: LabelDunia[] = {
        iso_wafat: [{x: TW[0], y: TW[1], z: 20, isi: 'WAFAT DI TENGAH JALAN', mulai: 10, tinggi: 160}],
        iso_rahmat_kata: [{x: TW[0], y: TW[1], z: 20, isi: 'RAHMAT: "IA DATANG BERTAUBAT"', jenis: 'naik', mulai: 8, tinggi: 180}],
        iso_azab_kata: [{x: TW[0], y: TW[1], z: 20, isi: 'AZAB: "BELUM PERNAH BERBUAT BAIK"', jenis: 'turun', mulai: 8, tinggi: 180}],
        iso_rahmat: [{x: TW[0], y: TW[1], z: 20, isi: 'RAHMAT ALLAH', jenis: 'emas', mulai: fr(0.35), tinggi: 220}],
      }[latar] as LabelDunia[];
      return <Kota durasi={durasi} peta="dua_negeri" waktu={latar === 'iso_azab_kata' ? 'merah' : 'siang'} kam={[[0, TW[0], TW[1], 3.0, 0.3], [1, TW[0], TW[1], 2.4, 0.4]]}
        diam={[TW[0], TW[1]]} utama={{pose: 'baring', warna: '#3A3030', kain: '#5A4A40'}} label={L} sorot={latar === 'iso_rahmat' ? {x: TW[0], y: TW[1], mulai: 6} : undefined} />;
    }
    case 'iso_ukur':
    case 'iso_ukur_hasil': {
      const hasil = latar === 'iso_ukur_hasil';
      return <Kota durasi={durasi} peta="dua_negeri" kam={[[0, 0, 0, 0.62, 0.35], [1, 0, 0, 0.56, 0.45]]} diam={[TW[0], TW[1]]} utama={{pose: 'baring', warna: '#3A3030', kain: '#5A4A40'}}
        garis={[
          {dari: [TW[0], TW[1]], ke: JALUR_DN[0], isi: hasil ? 'LEBIH JAUH' : 'UKUR?', jenis: hasil ? 'turun' : 'emas', mulai: 6, warna: hasil ? '#F2B8A8' : '#F2C46D'},
          {dari: [TW[0], TW[1]], ke: JALUR_DN[JALUR_DN.length - 1], isi: hasil ? 'LEBIH DEKAT' : 'UKUR?', jenis: hasil ? 'naik' : 'emas', mulai: 20, warna: hasil ? '#BFE3C6' : '#F2C46D'},
        ]}
        label={[{x: NB.x, y: NB.y, z: 80, isi: 'NEGERI BURUK', mulai: 4, tinggi: 120}, {x: NG.x, y: NG.y, z: 80, isi: 'NEGERI ORANG SALEH', mulai: 4, tinggi: 120}]}
        sorot={hasil ? {x: TW[0], y: TW[1], mulai: fr(0.55)} : undefined} />;
    }

    /* ===== video 63-67: Fathimah, cucu Nabi ﷺ, kisah pemuda dan raja (3 bagian) ===== */
    case 'iso_v63_kamar':
    case 'iso_v63_fathimah':
    case 'iso_v63_tenang':
    case 'iso_v63_sunyi':
    case 'iso_v63_firdaus': {
      // Nabi ﷺ hanya cahaya nur; setelah wafat ruangan sunyi tanpa cahaya beliau
      const j = latar.slice(8);
      const adaNur = j === 'kamar' || j === 'fathimah' || j === 'tenang';
      const L: LabelDunia[] = {
        kamar: [{x: -60, y: -80, z: 60, isi: 'SAKIT BELIAU ﷺ SEMAKIN BERAT', jenis: 'turun', mulai: 10, tinggi: 250}],
        fathimah: [{x: 110, y: 90, z: 40, isi: '"ADUHAI, BERATNYA PENDERITAAN AYAHKU"', jenis: 'turun', mulai: 8, tinggi: 230}],
        tenang: [{x: -60, y: -80, z: 60, isi: '"TIDAK ADA LAGI PENDERITAAN"', jenis: 'emas', mulai: 8, tinggi: 250}],
        sunyi: [{x: 110, y: 90, z: 40, isi: 'MEMENUHI PANGGILAN RABBNYA', jenis: 'emas', mulai: 10, tinggi: 230}],
        firdaus: [{x: -60, y: -80, z: 40, isi: 'SURGA FIRDAUS', jenis: 'emas', mulai: fr(0.2), tinggi: 260}],
      }[j] as LabelDunia[];
      return <Kota durasi={durasi} waktu={j === 'sunyi' ? 'merah' : j === 'kamar' || j === 'fathimah' ? 'malam' : 'fajar'} kam={[[0, 0, 0, 1.8, 0.25], [1, 10, 10, 2.1, 0.33]]} tanpaUtama
        pulau={{...KAMAR, w: 560, d: 500, dinding: '#E0C9A0'}} benda={[{x: -170, y: -150, w: 210, d: 110, h: 22, warna: '#7A5634'}, {x: -166, y: -146, w: 202, d: 102, h: 10, z0: 22, warna: '#F2EBDD'}]}
        nur={adaNur ? [-60, -80] : undefined} lampu={[[200, -170, 0]]}
        figur={[{...FATHIMAH, x: 110, y: 90, pose: 'duduk', menunduk: j !== 'tenang'}]}
        sorot={j === 'firdaus' || j === 'tenang' ? {x: -60, y: -80, mulai: 6} : undefined} label={L} />;
    }
    case 'iso_v63_makam':
      return <Kota durasi={durasi} waktu="merah" kam={[[0, 0, 0, 1.8, 0.25], [1, 0, 0, 2.1, 0.32]]} tanpaUtama pulau={{...PASIR, w: 600, d: 520}}
        benda={[{x: -120, y: -110, w: 170, d: 80, h: 26, warna: '#8A6A44'}]} pohonD={[[230, -200], [-260, 170]]}
        figur={[{...FATHIMAH, x: 120, y: 70, menunduk: true, balik: true}, {x: -200, y: 80, warna: '#6B5A3A', menunduk: true}, {x: -60, y: 140, warna: '#4E5B7A', menunduk: true}, {x: 220, y: -60, warna: '#5C6B3A', menunduk: true, balik: true}]}
        label={[{x: 120, y: 70, z: 40, isi: '"RELAKAH HATI KALIAN?"', jenis: 'turun', mulai: 10, tinggi: 240}]} />;
    case 'iso_v64_utusan':
      return <Kota durasi={durasi} kam={[[0, 0, 0, 1.8, 0.25], [1, 0, 0, 2.1, 0.32]]} tanpaUtama pulau={{...PASIR, w: 600, d: 520}}
        benda={[{x: -250, y: -230, w: 210, d: 160, h: 120, warna: '#C9A271', pintu: -150, jendela: true}]} pohonD={[[220, -190], [-260, 170]]}
        figur={[{...PUTRI_64, x: -90, y: 0}, {x: 130, y: 70, warna: '#5C6B3A', balik: true, gerak: 'tegur'}]}
        label={[{x: -90, y: 0, z: 40, isi: '"PUTRAKU MENJELANG WAFAT"', jenis: 'turun', mulai: 8, tinggi: 230}, {x: 130, y: 70, z: 40, isi: 'SABAR & MENGHARAP PAHALA', jenis: 'naik', mulai: fr(0.5), tinggi: 230}]} />;
    case 'iso_v64_berangkat':
      return <Kota durasi={durasi} kam={[[0, 0, 0, 1.6, 0.25], [1, 20, 20, 1.9, 0.32]]} tanpaUtama pulau={{...PASIR, w: 640, d: 560}} pohonD={[[260, -220], [-280, 190]]}
        nur={[-160, -120]} figur={[{...SAAD_64, x: -60, y: -50, pose: 'berdiri'}, {x: 20, y: 10, warna: '#4E5B7A'}, {x: 100, y: 70, warna: '#5C6B3A'}, {x: 180, y: 130, warna: '#7A4A4A'}]}
        label={[{x: -160, y: -120, z: 60, isi: 'BERANGKAT BERSAMA PARA SAHABAT', jenis: 'emas', mulai: 8, tinggi: 250}]} />;
    case 'iso_v64_pangku':
    case 'iso_v64_saad':
    case 'iso_v64_rahmat': {
      const j = latar.slice(8);
      const L: LabelDunia[] = j === 'pangku' ? [{x: -70, y: -90, z: 60, isi: 'MATA BELIAU ﷺ BERLINANG', jenis: 'emas', mulai: 10, tinggi: 250}]
        : j === 'saad' ? [{x: SAAD_64.x, y: SAAD_64.y, z: 40, isi: '"APA INI, WAHAI RASULULLAH?"', mulai: 8, tinggi: 220}]
        : [{x: -70, y: -90, z: 60, isi: 'RAHMAT DI HATI HAMBA-NYA', jenis: 'emas', mulai: 8, tinggi: 250}];
      return <Kota durasi={durasi} kam={[[0, 0, 0, 1.8, 0.25], [1, 0, 0, 2.1, 0.33]]} tanpaUtama pulau={{...KAMAR, w: 600, d: 520, dinding: '#E0C9A0', tikar: true}}
        nur={[-70, -90]} lampu={[[-200, -170, 0]]}
        figur={[{x: -10, y: -30, pose: 'baring', warna: '#E8DCC2', kain: '#E8DCC2', tinggi: 180, z: 10}, {...PUTRI_64, x: 150, y: 90, pose: 'duduk', menunduk: true, balik: true},
          {...SAAD_64, gerak: j === 'saad' ? 'tegur' : 'diam'}, {x: 120, y: -90, pose: 'duduk', warna: '#4E5B7A', balik: true}]}
        cahayaDoa={j === 'rahmat' ? [[-70, -90], [150, 90]] : []} label={L} />;
    }
    case 'iso_v65_istana':
    case 'iso_v66_tanya':
    case 'iso_v66_kembali':
    case 'iso_v67_istana': {
      const k = latar;
      const L: LabelDunia[] = {
        iso_v65_istana: [{x: -140, y: -20, z: 60, isi: 'RAJA & TUKANG SIHIR', mulai: 8, tinggi: 250}, {x: 150, y: 90, z: 40, isi: 'DIAJARI SIHIR', jenis: 'turun', mulai: fr(0.5), tinggi: 200}],
        iso_v66_tanya: [{x: 150, y: 90, z: 40, isi: '"RABBKU DAN RABBMU ADALAH ALLAH"', jenis: 'emas', mulai: fr(0.3), tinggi: 230}],
        iso_v66_kembali: [{x: 150, y: 90, z: 40, isi: '"ALLAH TELAH MELINDUNGIKU"', jenis: 'emas', mulai: 10, tinggi: 220}],
        iso_v67_istana: [{x: 150, y: 90, z: 40, isi: '"BISMILLAH, RABB PEMUDA INI"', jenis: 'emas', mulai: fr(0.3), tinggi: 220}],
      }[k] as LabelDunia[];
      const lawan: Figur = k === 'iso_v65_istana' ? {...SIHIR_65, x: 150, y: 90, balik: true} : k === 'iso_v66_tanya' ? {...TEMAN_65, x: 150, y: 90, balik: true}
        : {...PEMUDA_65, x: 150, y: 90, balik: true, gerak: 'tegur'};
      return <Kota durasi={durasi} kam={[[0, 0, 0, 1.75, 0.25], [1, 0, 0, 2.05, 0.33]]} tanpaUtama pulau={{...KAMAR, w: 620, d: 540, lantai: '#CDB48A', dinding: '#E8D8B8', tikar: true}}
        benda={[{x: -250, y: -150, w: 120, d: 100, h: 30, warna: '#8A3A32'}, {x: 200, y: -250, w: 16, d: 16, h: 260, warna: '#C9A271'}, {x: -290, y: 160, w: 16, d: 16, h: 260, warna: '#C9A271'}]}
        lampu={[[-280, -230, 0], [230, 180, 0]]}
        figur={[{...RAJA_65, x: -190, y: -100, z: 30}, lawan, ...(k === 'iso_v65_istana' ? [{...PEMUDA_65, x: 40, y: 150, balik: true, muncul: fr(0.4)}] : [])]} label={L} />;
    }
    case 'iso_v65_rahib':
      return <Kota durasi={durasi} kam={[[0, 0, 0, 1.9, 0.25], [1, 0, 0, 2.2, 0.32]]} tanpaUtama pulau={{...PASIR, w: 600, d: 520}}
        benda={[{x: -260, y: -230, w: 170, d: 140, h: 100, warna: '#A89070', pintu: -190, jendela: true}]} pohonD={[[220, -190], [-270, 170], [240, 150]]}
        figur={[{...RAHIB_65, x: -90, y: -10, pose: 'duduk', gerak: 'tegur'}, {...PEMUDA_65, x: 70, y: 60, pose: 'duduk', balik: true}]}
        label={[{x: -90, y: -10, z: 40, isi: 'SEORANG RAHIB', mulai: 8, tinggi: 200}, {x: 70, y: 60, z: 40, isi: 'PEMUDA ITU KAGUM', jenis: 'naik', mulai: fr(0.45), tinggi: 190}]} />;
    case 'iso_v65_jalan':
      // pemuda berjalan di jalan menuju rumah tukang sihir, lalu berhenti di dekat rahib yang duduk di tepi jalan
      return <Kota durasi={durasi} kam={[[0, 120, 0, 2.3, 0.25], [1, -10, -40, 2.6, 0.3]]} pulau={{...PASIR, w: 700, d: 620}}
        benda={[...JALAN_65, {x: -340, y: -250, w: 150, d: 130, h: 100, warna: '#8A7A6A', pintu: -270, jendela: true}, {x: -90, y: -270, w: 120, d: 100, h: 80, warna: '#A89070', pintu: -40}]}
        pohonD={[[-300, 230], [300, 200], [200, -250]]}
        jalur={[[320, 10], [160, 10], [10, 10], [-20, 10]]} jalan={[0, 330]} utama={{...PEMUDA_65}}
        figur={[{...RAHIB_65, x: -40, y: -110, pose: 'duduk', gerak: 'tegur'}]}
        label={[{x: -270, y: -190, z: 120, isi: 'RUMAH TUKANG SIHIR', mulai: 6, tinggi: 120}, {x: 0, y: 0, isi: 'DI JALAN', ikutJalan: true, mulai: 6, tinggi: 150, sampai: fr(0.55)},
          {x: -40, y: -110, z: 40, isi: 'BERTEMU SEORANG RAHIB', jenis: 'naik', mulai: fr(0.6), tinggi: 210}]} />;
    case 'iso_v65_hadang':
    case 'iso_v65_lempar': {
      const lempar = latar === 'iso_v65_lempar';
      const antre: Figur[] = [{x: 230, y: 20, warna: '#6B5A3A', balik: true}, {x: 300, y: -20, warna: '#4E5B7A', balik: true}, {x: -200, y: 0, warna: '#7A4A4A'}, {x: -270, y: 30, warna: '#5C6B3A'}];
      return <Kota durasi={durasi} kam={[[0, 40, 10, 2.2, 0.25], [1, 40, 10, 2.45, 0.32]]} tanpaUtama pulau={{...PASIR, w: 700, d: 620}} pohonD={[[290, -230], [-300, 220], [180, -290]]}
        benda={JALAN_65}
        figur={[{x: 0, y: 0, pose: 'sapi', warna: '#3A2A20', tinggi: 175, hilang: lempar ? fr(0.55) : undefined}, ...antre,
          ...(lempar ? [{...PEMUDA_65, x: 150, y: 50, balik: true, gerak: 'angkat' as const}] : [{...PEMUDA_65, x: 160, y: 50, balik: true}])]}
        label={lempar ? [{x: 150, y: 50, z: 40, isi: 'MELEMPAR BATU SAMBIL BERDOA', jenis: 'emas', mulai: 8, tinggi: 230, sampai: fr(0.55)}, {x: 0, y: 0, z: 20, isi: 'BINATANG ITU MATI, JALAN TERBUKA', jenis: 'naik', mulai: fr(0.6), tinggi: 200}]
          : [{x: 0, y: 0, z: 20, isi: 'BINATANG BESAR MENGHALANGI JALAN', jenis: 'turun', mulai: 8, tinggi: 260}]} />;
    }
    case 'iso_v65_diuji':
      // pemuda melapor kepada rahib; lalu orang-orang sakit datang berobat
      return <Kota durasi={durasi} kam={[[0, 0, 0, 1.8, 0.25], [1, 0, 0, 2.05, 0.32]]} tanpaUtama pulau={{...PASIR, w: 620, d: 540}}
        benda={[{x: -270, y: -240, w: 170, d: 140, h: 100, warna: '#A89070', pintu: -200, jendela: true}]} pohonD={[[230, -200], [-270, 180]]}
        figur={[{...RAHIB_65, x: -110, y: -40, pose: 'duduk', gerak: 'tegur'}, {...PEMUDA_65, x: 30, y: 20, balik: true},
          {x: 150, y: 100, warna: '#6B5A3A', menunduk: true, balik: true, muncul: fr(0.5)}, {x: 60, y: 170, warna: '#4E5B7A', pose: 'duduk', menunduk: true, balik: true, muncul: fr(0.55)}, {x: 210, y: 10, warna: '#5C6B3A', menunduk: true, balik: true, muncul: fr(0.6)}]}
        cahayaDoa={[]}
        label={[{x: -110, y: -40, z: 40, isi: '"ENGKAU AKAN DIUJI"', mulai: 8, tinggi: 210, sampai: fr(0.5)}, {x: 120, y: 90, z: 40, isi: 'MENGOBATI ORANG SAKIT', jenis: 'naik', mulai: fr(0.55), tinggi: 240}]} />;
    case 'iso_v65_obati':
      return <Kota durasi={durasi} kam={[[0, 0, 0, 1.8, 0.25], [1, 0, 0, 2.1, 0.32]]} tanpaUtama pulau={{...PASIR, w: 600, d: 520}} pohonD={[[230, -200], [-260, 170]]}
        figur={[{...PEMUDA_65, x: -40, y: -30}, {x: 120, y: 40, warna: '#6B5A3A', pose: 'duduk', balik: true, menunduk: true}, {x: -170, y: 110, warna: '#4E5B7A', menunduk: true}, {x: 60, y: 160, warna: '#5C6B3A', pose: 'duduk', balik: true}]}
        cahayaDoa={[[120, 40], [-170, 110], [60, 160]]}
        label={[{x: -40, y: -30, z: 40, isi: 'BERDOA KEPADA ALLAH', jenis: 'emas', mulai: 8, tinggi: 230}]} />;
    case 'iso_v65_hadiah':
      // teman raja yang buta datang dituntun pelayan yang membawa hadiah
      return <Kota durasi={durasi} kam={[[0, 60, 40, 2.3, 0.25], [1, 0, -10, 2.5, 0.32]]} pulau={{...PASIR, w: 640, d: 560}} pohonD={[[240, -220], [-280, 190]]}
        jalur={[[330, 50], [180, 50], [60, 50]]} jalan={[0, 270]} utama={{...TEMAN_65, menunduk: true, balik: true}}
        figur={[{...PEMUDA_65, x: -120, y: -60}, {x: 0, y: 0, ikutJalur: -80, warna: '#5C4434', tinggi: 300, gerak: 'tegur', langkah: true}, {x: 0, y: 0, ikutJalur: 90, warna: '#5C4434', tinggi: 300, gerak: 'angkat', langkah: true}]}
        benda={[{x: -20, y: -10, w: 44, d: 36, h: 28, warna: '#D9A520'}, {x: 30, y: -40, w: 36, d: 32, h: 22, warna: '#B5473A'}]}
        label={[{x: 0, y: 0, isi: 'TEMAN RAJA YANG BUTA', ikutJalan: true, mulai: 8, tinggi: 160, sampai: fr(0.55)}, {x: 10, y: -20, z: 30, isi: 'MEMBAWA BANYAK HADIAH', jenis: 'emas', mulai: fr(0.6), tinggi: 160}]} />;
    case 'iso_v65_sembuh':
      return <Kota durasi={durasi} waktu="fajar" kam={[[0, 0, 0, 1.9, 0.25], [1, 0, 0, 2.2, 0.32]]} tanpaUtama pulau={{...PASIR, w: 600, d: 520}} pohonD={[[230, -200], [-260, 170]]}
        benda={[{x: 30, y: 10, w: 50, d: 40, h: 30, warna: '#D9A520'}, {x: 90, y: -20, w: 40, d: 36, h: 24, warna: '#B5473A'}, {x: 40, y: -40, w: 34, d: 30, h: 22, warna: '#E8B830'}]}
        figur={[{...PEMUDA_65, x: -110, y: -30, gerak: 'angkat'}, {...TEMAN_65, x: 130, y: 70, balik: true}]}
        cahayaDoa={[[130, 70]]} sorot={{x: 130, y: 70, mulai: fr(0.3)}}
        label={[{x: 130, y: 70, z: 40, isi: 'IA BERIMAN, ALLAH MENYEMBUHKANNYA', jenis: 'naik', mulai: fr(0.35), tinggi: 230}]} />;
    case 'iso_v66_teguh':
      return <Kota durasi={durasi} waktu="merah" kam={[[0, 0, 0, 1.8, 0.25], [1, 0, 0, 1.6, 0.3]]} tanpaUtama pulau={{...KAMAR, w: 620, d: 540, lantai: '#CDB48A', dinding: '#E8D8B8'}}
        benda={[{x: 200, y: -250, w: 16, d: 16, h: 260, warna: '#C9A271'}, {x: -290, y: 160, w: 16, d: 16, h: 260, warna: '#C9A271'}]} lampu={[[-100, -80, 0]]}
        cahayaDoa={[[-150, 40], [0, 90], [150, 40]]}
        label={[{x: 0, y: 0, z: 0, isi: 'MENOLAK MENINGGALKAN AGAMANYA', jenis: 'emas', mulai: 10, tinggi: 260}]} />;
    case 'iso_v66_gunung':
    case 'iso_v66_guncang': {
      const guncang = latar === 'iso_v66_guncang';
      const fNow = useCurrentFrame();
      const g = guncang ? interpolate(fNow, [fr(0.25), fr(0.35), fr(0.6), fr(0.7)], [0, 1, 1, 0], klem) : 0;
      const [gx, gy, gh] = [-40, -40, 360];
      const pasukan: Figur[] = [{x: gx - 30, y: gy + 5}, {x: gx + 25, y: gy + 20, balik: true}, {x: gx - 5, y: gy + 35}].map((p) => ({...p, z: gh, warna: '#5A4A40', kain: '#8A3A32', tinggi: 290, hilang: guncang ? fr(0.42) : undefined}));
      return <Kota durasi={durasi} waktu={guncang ? 'merah' : 'siang'} kam={[[0, gx - 120, gy - 120, 1.35, 0.25], [1, gx - 110, gy - 110, 1.5, 0.3]]} tanpaUtama pulau={{...PASIR_GUA, w: 680, d: 600}}
        gunungBesar={{x: gx, y: gy, r: 250, h: gh, guncang: g}} pohonD={[[250, 230], [-300, 220]]}
        figur={[{...PEMUDA_65, x: gx, y: gy - 10, z: gh, gerak: guncang ? 'angkat' : 'diam'}, ...pasukan]}
        label={guncang ? [{x: gx, y: gy, z: gh + 20, isi: 'GUNUNG BERGUNCANG', jenis: 'turun', mulai: fr(0.3), tinggi: 220}] : [{x: gx, y: gy, z: gh + 20, isi: 'DIBAWA KE PUNCAK GUNUNG', mulai: 8, tinggi: 220}]} />;
    }
    case 'iso_v66_perahu': {
      const t = interpolate(useCurrentFrame(), [fr(0.5), fr(0.75)], [0, 1], klem);
      const naik: Figur[] = [{...PEMUDA_65, x: -10, y: 0}, {x: -80, y: -10, warna: '#5A4A40', kain: '#8A3A32', tinggi: 290}, {x: 70, y: 10, warna: '#5A4A40', kain: '#8A3A32', tinggi: 290, balik: true}];
      return <Kota durasi={durasi} kam={[[0, 0, 0, 1.7, 0.25], [1, 0, 0, 1.95, 0.32]]} tanpaUtama pulau={{w: 700, d: 620, lantai: '#4F86A8', sisi: '#2E5A78'}}
        perahu={{x: 0, y: 0, terbalik: t}} figur={naik.map((n) => ({...n, z: 46, hilang: fr(0.45)}))}
        label={[{x: 0, y: 0, z: 60, isi: 'DIBAWA KE TENGAH LAUT', mulai: 8, tinggi: 330, sampai: fr(0.48)}, {x: 0, y: 0, z: 30, isi: 'PERAHU MEREKA TERBALIK', jenis: 'turun', mulai: fr(0.55), tinggi: 300}]} />;
    }
    case 'iso_v67_lapangan':
    case 'iso_v67_beriman': {
      const beriman = latar === 'iso_v67_beriman';
      const kerumunan: Figur[] = Array.from({length: 12}).map((_, i): Figur => ({x: -200 + (i % 4) * 120, y: 40 + Math.floor(i / 4) * 90, warna: ['#6B5A3A', '#4E5B7A', '#5C6B3A', '#7A4A4A', '#5C4434', '#3F6A6A'][i % 6], tinggi: 290, balik: true, gerak: beriman && i % 3 === 0 ? 'angkat' : 'diam'}));
      return <Kota durasi={durasi} waktu={beriman ? 'fajar' : 'siang'} kam={[[0, 0, 0, 1.6, 0.25], [1, 0, 0, 1.9, 0.32]]} tanpaUtama pulau={{...PASIR, w: 680, d: 600}}
        pohonD={[[-40, -200], [280, -230]]} figur={[{...RAJA_65, x: 200, y: -120, balik: true}, ...kerumunan]}
        cahayaDoa={beriman ? kerumunan.filter((_, i) => i % 2 === 0).map((k): Titik => [k.x, k.y]) : []}
        label={beriman ? [{x: -20, y: 130, z: 40, isi: '"KAMI BERIMAN KEPADA RABB PEMUDA INI"', jenis: 'naik', mulai: 10, tinggi: 300}]
          : [{x: -20, y: 130, z: 40, isi: 'ORANG-ORANG DIKUMPULKAN', mulai: 8, tinggi: 300}]} />;
    }
    case 'iso_v67_parit':
    case 'iso_v67_ibu': {
      const ibu = latar === 'iso_v67_ibu';
      const api: [number, number, number][] = [-240, -160, -80, 0, 80, 160, 240].map((x): [number, number, number] => [x, -120, 0]);
      return <Kota durasi={durasi} waktu="merah" kam={[[0, 0, 0, 1.7, 0.25], [1, 0, 0, 2.0, 0.32]]} tanpaUtama pulau={{...PASIR, w: 680, d: 580, lantai: '#C9A87A'}}
        benda={[{x: -300, y: -160, w: 600, d: 80, h: 6, warna: '#3A2418'}]} lampu={api}
        figur={ibu ? [{x: 40, y: 90, warna: '#5A4A5A', gaya: 'kerudung', tinggi: 310, menunduk: true}, {x: 85, y: 110, warna: '#E8DCC2', kain: '#E8DCC2', tinggi: 150, pose: 'duduk'}]
          : [{...RAJA_65, x: 220, y: 180, balik: true}]}
        label={ibu ? [{x: 40, y: 90, z: 40, isi: 'SEORANG IBU & BAYINYA', mulai: 8, tinggi: 230}, {x: 40, y: 90, z: 40, isi: '"BERSABARLAH, IBU"', jenis: 'emas', mulai: fr(0.5), tinggi: 330}]
          : [{x: 0, y: -120, z: 20, isi: 'PARIT API', jenis: 'turun', mulai: 10, tinggi: 200}]} />;
    }

    /* ===== video 48-50: istighfar, taubat 100 kali, unta yang hilang ===== */
    case 'iso_v48_nur_istighfar':
    case 'iso_v48_hitung70':
    case 'iso_v49_hitung100':
    case 'iso_v48_takwa': {
      // Nabi ﷺ hanya sebagai cahaya nur di ruangan; angka istighfar naik pelan
      const target = latar === 'iso_v49_hitung100' ? 100 : latar === 'iso_v48_takwa' ? 0 : 70;
      const n = Math.round(interpolate(useCurrentFrame(), [fr(0.1), fr(0.8)], [0, target], klem));
      const L: LabelDunia[] = latar === 'iso_v48_takwa' ? [{x: -40, y: -60, z: 60, isi: 'MANUSIA PALING BERTAKWA', jenis: 'emas', mulai: 10, tinggi: 260}]
        : latar === 'iso_v48_nur_istighfar' ? [{x: -40, y: -60, z: 60, isi: 'BERISTIGHFAR SETIAP HARI', jenis: 'emas', mulai: 10, tinggi: 260}]
        : [{x: -40, y: -60, z: 60, isi: `ISTIGHFAR ${n}${n >= target ? (target === 70 ? '+' : '') : ''} KALI`, jenis: 'emas', mulai: 6, tinggi: 260},
          {x: -40, y: -60, z: 60, isi: target === 70 ? 'LEBIH DARI 70 KALI SEHARI' : 'SERATUS KALI SEHARI', jenis: 'naik', mulai: fr(0.8), tinggi: 150}];
      return <Kota durasi={durasi} waktu="fajar" kam={[[0, -20, -20, 1.9, 0.25], [1, -20, -20, 2.25, 0.33]]} tanpaUtama pulau={{...KAMAR, w: 560, d: 500, dinding: '#E0C9A0', tikar: true}}
        benda={[{x: 200, y: -230, w: 14, d: 14, h: 250, warna: '#7A5634'}, {x: -260, y: 150, w: 14, d: 14, h: 250, warna: '#7A5634'}]}
        nur={[-40, -60]} lampu={[[-190, -170, 0]]} label={L} />;
    }
    case 'iso_v48_hari':
      return <Kota durasi={durasi} matahari="lintas" kam={[[0, 0, 0, 0.9, 0.3], [1, 0, 0, 0.75, 0.42]]} tanpaUtama
        label={[{x: 350, y: -300, z: 80, isi: 'BERAPA KALI SEHARI?', jenis: 'emas', mulai: 10, tinggi: 220}]} />;
    case 'iso_v48_kita':
    case 'iso_v48_istighfar_kita': {
      const kita = latar === 'iso_v48_kita';
      return <Kota durasi={durasi} waktu={kita ? 'malam' : 'fajar'} kam={[[0, 20, 20, 2.7, 0.25], [1, 30, 30, 3.0, 0.33]]} tanpaUtama pulau={KAMAR} benda={PERABOT}
        figur={[{x: 40, y: 40, pose: 'duduk', menunduk: true}]} lampu={[[-170, -140, 0]]} cahayaDoa={kita ? [] : [[40, 40]]}
        label={[kita ? {x: 40, y: 40, z: 60, isi: 'DOSA KITA TAK TERHITUNG', jenis: 'turun', mulai: 12, tinggi: 200}
          : {x: 40, y: 40, z: 60, isi: 'ISTIGHFAR SETIAP HARI', jenis: 'naik', mulai: 12, tinggi: 200}]} />;
    }
    case 'iso_v49_seru':
      return <Kota durasi={durasi} kam={[[0, 360, -520, 1.3, 0.35], [1, 360, -560, 1.7, 0.45]]} tanpaUtama nur={[MJ.x + 180, MJ.y + 95]}
        jamaahDi={{x: MJ.x + 55, y: MJ.y + 200, baris: 3, kol: 6}}
        label={[{x: MJ.x + 180, y: MJ.y + 95, z: 60, isi: '"WAHAI MANUSIA, BERTAUBATLAH"', jenis: 'emas', mulai: 10, tinggi: 200}]} />;
    case 'iso_v50_hilang':
    case 'iso_v50_sendiri':
    case 'iso_v50_pohon':
    case 'iso_v50_kembali':
    case 'iso_v50_gembira': {
      const j = latar.slice(8);
      const GURUN = {...PASIR, w: 640, d: 560, lantai: '#E6CC94', sisi: '#B08850', gurun: true};
      const pohon: Titik[] = [[-120, -120]];
      const L: LabelDunia[] = {
        hilang: [{x: 0, y: 0, isi: 'UNTANYA LEPAS', ikutJalan: true, mulai: 10, tinggi: 170}],
        sendiri: [{x: -20, y: -20, z: 40, isi: 'BEKAL IKUT HILANG', jenis: 'turun', mulai: 10, tinggi: 220}],
        pohon: [{x: -60, y: -40, z: 20, isi: 'PUTUS ASA', jenis: 'turun', mulai: 10, tinggi: 170}],
        kembali: [{x: 40, y: -70, z: 60, isi: 'UNTANYA KEMBALI', jenis: 'naik', mulai: fr(0.35), tinggi: 230}],
        gembira: [{x: 0, y: 0, z: 60, isi: 'SANGAT GEMBIRA', jenis: 'emas', mulai: 10, tinggi: 260}],
      }[j] as LabelDunia[];
      const unta: Figur = {x: 110, y: -40, pose: 'unta', tanpaPenunggang: true, balik: true};
      const fig: Figur[] = j === 'hilang' ? [{...MUSAFIR_50, x: -90, y: 60, gerak: 'angkat'}]
        : j === 'sendiri' ? [{...MUSAFIR_50, x: -20, y: -20, menunduk: true}]
        : j === 'pohon' ? [{...MUSAFIR_50, x: -60, y: -40, pose: 'baring'}]
        : j === 'kembali' ? [{...MUSAFIR_50, x: -50, y: 10, pose: 'baring'}, {...unta, x: 40, y: -70, muncul: fr(0.25)}]
        : [{...MUSAFIR_50, x: -10, y: -10, gerak: 'angkat', balik: true}, {...unta, x: 100, y: -20}];
      return <Kota durasi={durasi} waktu={j === 'pohon' ? 'merah' : 'siang'} kam={[[0, -10, -20, j === 'hilang' ? 2.4 : j === 'kembali' ? 1.8 : 2.8, 0.25], [1, 0, -20, j === 'hilang' ? 2.1 : j === 'kembali' ? 2.0 : 3.1, 0.33]]}
        tanpaUtama={j !== 'hilang'} pulau={GURUN} pohonD={j === 'sendiri' || j === 'hilang' ? [[-260, 200], [240, -220]] : pohon}
        jalur={j === 'hilang' ? [[-20, 20], [150, -120], [300, -250]] : undefined} jalan={j === 'hilang' ? [10, 260] : undefined}
        utama={j === 'hilang' ? {pose: 'unta', tanpaPenunggang: true} : undefined}
        figur={fig} label={L} />;
    }

    /* ===== video 47: tiga orang di gua (tokoh tetap, lihat TIGA_47) ===== */
    case 'iso47_gua_tertutup':
    case 'iso47_batu_jatuh':
    case 'iso47_berangkat':
    case 'iso47_terbuka':
    case 'iso47_tiga': {
      const jenis = latar.slice(6);
      const masuk = jenis === 'berangkat', keluar = jenis === 'terbuka', tiga = jenis === 'tiga';
      const malam = jenis === 'gua_tertutup' || jenis === 'batu_jatuh';
      const jalurMasuk: Titik[] = [[260, -230], [90, -130], [-40, -70], [-75, -55]];
      const jalurKeluar: Titik[] = [[-75, -55], [-40, -70], [90, -130], [260, -230]];
      const L: LabelDunia[] = {
        gua_tertutup: [{x: -70, y: -40, z: 120, isi: 'TERKURUNG DI DALAM GUA', jenis: 'turun', mulai: 8, tinggi: 200}],
        batu_jatuh: [{x: -70, y: -40, z: 120, isi: 'BATU MENUTUP GUA', jenis: 'turun', mulai: fr(0.5), tinggi: 200}],
        berangkat: [{x: 0, y: 0, isi: 'TIGA ORANG', ikutJalan: true, mulai: 8, tinggi: 150}],
        terbuka: [{x: -90, y: -60, z: 160, isi: 'BATU TERBUKA', jenis: 'naik', mulai: 8, tinggi: 230}],
        tiga: [{x: -150, y: 90, z: 40, isi: 'BERBAKTI', jenis: 'emas', mulai: 6, tinggi: 240}, {x: 0, y: 130, z: 40, isi: 'MENJAGA DIRI', jenis: 'emas', mulai: fr(0.3), tinggi: 130}, {x: 150, y: 80, z: 40, isi: 'AMANAH', jenis: 'emas', mulai: fr(0.6), tinggi: 150}],
      }[jenis] as LabelDunia[];
      const jalan: [number, number] | undefined = masuk ? [0, 360] : keluar ? [130, 400] : undefined;
      return <Kota durasi={durasi} waktu={malam ? 'malam' : masuk ? 'merah' : 'fajar'} kam={[[0, -60, -40, tiga ? 2.7 : 2.3, 0.25], [1, -50, -20, tiga ? 3.1 : 2.7, 0.32]]}
        tanpaUtama={!jalan} pulau={PASIR_GUA} gua={{x: -90, y: -60, batu: !masuk, geser: keluar || tiga ? 1 : 0, jatuh: jenis === 'batu_jatuh' ? interpolate(useCurrentFrame(), [fr(0.3), fr(0.55)], [0, 1], klem) : undefined}}
        jalur={jalan ? (masuk ? jalurMasuk : jalurKeluar) : undefined} jalan={jalan} utama={jalan ? {...TIGA_47[0], tinggi: 360} : undefined}
        figur={jalan ? [{...TIGA_47[1], x: 0, y: 0, ikutJalur: 130, langkah: true}, {...TIGA_47[2], x: 0, y: 0, ikutJalur: 260, langkah: true}]
          : tiga ? [{...TIGA_47[0], x: -150, y: 90}, {...TIGA_47[1], x: 0, y: 130}, {...TIGA_47[2], x: 150, y: 80}] : []}
        pohonD={[[260, -230], [-300, 180]]} label={L} />;
    }
    case 'iso47_doa':
    case 'iso47_celah1':
    case 'iso47_celah2':
    case 'iso47_doa_terang': {
      const c = {iso47_doa: [0, 0], iso47_celah1: [0, 0.33], iso47_celah2: [0.33, 0.66], iso47_doa_terang: [1, 1]}[latar] as [number, number];
      const celahNow = interpolate(useCurrentFrame(), [fr(0.45), fr(0.85)], c, klem);
      const [mx, my] = [-90, -60];
      const L: LabelDunia[] = latar === 'iso47_doa' ? [{x: mx, y: my, z: 0, isi: 'TIGA ORANG DI DALAM GUA', mulai: fr(0.45), tinggi: 330}]
        : latar === 'iso47_celah1' ? [{x: mx + 120, y: my - 120, z: 0, isi: 'BERGESER SEDIKIT', jenis: 'naik', mulai: fr(0.55), tinggi: 140}]
        : latar === 'iso47_celah2' ? [{x: mx + 120, y: my - 120, z: 0, isi: 'BERGESER LAGI', jenis: 'naik', mulai: fr(0.55), tinggi: 140}]
        : [{x: mx, y: my, z: 0, isi: 'BERDOA DENGAN AMAL SALEH', jenis: 'emas', mulai: 10, tinggi: 170}];
      // iso47_doa: mulai dekat di dalam rongga, lalu kamera mundur sampai seluruh bukit gua terlihat
      const kam: Kam[] = latar === 'iso47_doa'
        ? [[0, mx + 30, my + 30, 4.0, 0.3], [1, mx - 50, my - 50, 2.5, 0.3]]
        : [[0, mx + 10, my - 10, 2.9, 0.3], [1, mx + 15, my - 5, 3.15, 0.32]];
      if (latar === 'iso47_celah1' || latar === 'iso47_celah2') {
        // dari luar: batu besar bergeser sedikit dari mulut gua, cahaya pelita dari dalam terlihat
        return <Kota durasi={durasi} waktu="malam" kam={[[0, mx - 60, my - 60, 2.5, 0.28], [1, mx - 50, my - 55, 2.75, 0.3]]} tanpaUtama pulau={PASIR_GUA}
          gua={{x: mx, y: my, batu: true, geser: celahNow * 0.75}} pohonD={[[260, -230], [-300, 180]]}
          label={[{x: mx + 60, y: my - 20, z: 120, isi: latar === 'iso47_celah1' ? 'BERGESER SEDIKIT' : 'BERGESER LAGI', jenis: 'naik', mulai: fr(0.55), tinggi: 60}]} />;
      }
      return <Kota durasi={durasi} waktu="malam" kam={kam} tanpaUtama pulau={PASIR_GUA} gua={{x: mx, y: my, potong: true, celah: celahNow}}
        figur={[{...TIGA_47[0], x: mx - 95, y: my + 65, pose: 'duduk', menunduk: true}, {...TIGA_47[1], x: mx - 20, y: my + 10, pose: 'duduk', menunduk: true}, {...TIGA_47[2], x: mx + 45, y: my - 35, pose: 'duduk', menunduk: true}]}
        lampu={[[mx - 40, my - 50, 0]]} pohonD={[[260, -230], [-300, 180]]} label={L} />;
    }
    case 'iso47_susu':
    case 'iso47_tidur':
    case 'iso47_fajar': {
      const susu = latar === 'iso47_susu', fajar = latar === 'iso47_fajar';
      const ortu: Figur[] = susu
        ? [{x: -160, y: -40, pose: 'duduk', warna: '#8A8070', gaya: 'sorban', kain: '#EDE3D0', uban: true}, {x: -40, y: -80, pose: 'duduk', warna: '#7A4A4A', gaya: 'kerudung'}]
        : [{x: -150, y: -70, pose: 'baring', warna: '#8A8070', gaya: 'sorban', kain: '#EDE3D0', z: 20}, {x: -10, y: -110, pose: 'baring', warna: '#7A4A4A', gaya: 'kerudung', z: 20}];
      const keluarga: Figur[] = susu ? [{x: 170, y: 140, pose: 'duduk', warna: '#4E6B5A', gaya: 'kerudung'}, {x: 60, y: 170, warna: '#C9B48A', gaya: 'peci_hitam', tinggi: 250}] : [];
      const L: LabelDunia[] = susu ? [{x: 90, y: 40, z: 60, isi: 'ORANG PERTAMA', mulai: 6, tinggi: 200}, {x: -100, y: -60, z: 40, isi: 'ORANG TUA DIDAHULUKAN', jenis: 'naik', mulai: fr(0.4), tinggi: 170}]
        : fajar ? [{x: 90, y: 40, z: 60, isi: 'MENUNGGU SAMPAI FAJAR', jenis: 'emas', mulai: 8, tinggi: 200}]
        : [{x: 90, y: 40, z: 60, isi: 'PULANG TERLAMBAT', mulai: 6, tinggi: 200}, {x: -80, y: -90, z: 30, isi: 'SUDAH TIDUR', mulai: fr(0.45), tinggi: 150}];
      const alas: Kotak[] = susu ? [] : [{x: -230, y: -160, w: 300, d: 150, h: 18, warna: '#7A5634'}, {x: -226, y: -156, w: 292, d: 142, h: 6, z0: 18, warna: '#E8DCC2'}];
      return <Kota durasi={durasi} waktu={susu ? 'siang' : fajar ? 'fajar' : 'malam'} kam={[[0, -20, 0, 2.8, 0.25], [1, -20, 0, 3.2, 0.33]]} tanpaUtama pulau={KAMAR}
        benda={[...PERABOT, ...alas]} lampu={susu ? [] : [[-170, -140, 0]]}
        figur={[...ortu, ...keluarga, {...TIGA_47[0], x: 90, y: 40, tinggi: 360, gerak: susu ? 'angkat' : 'diam', menunduk: !susu, muncul: latar === 'iso47_tidur' ? 4 : undefined}]}
        sorot={fajar ? {x: 90, y: 40, mulai: fr(0.5)} : undefined} label={L} />;
    }
    case 'iso47_sepupu':
    case 'iso47_emas': {
      const emas = latar === 'iso47_emas';
      const t = interpolate(useCurrentFrame(), [fr(0.35), fr(0.95)], [0, 1], klem);
      return <Kota durasi={durasi} waktu="merah" kam={[[0, 0, 20, 2.7, 0.25], [1, 30, 30, 3.0, 0.32]]} tanpaUtama pulau={{...PASIR, w: 620, d: 540}}
        benda={[{x: -280, y: -250, w: 210, d: 170, h: 125, warna: '#C9A271', pintu: -180, jendela: true}, ...(emas ? [{x: -60, y: 60, w: 40, d: 30, h: 18, warna: '#E0B84A'}] : [])]}
        pohonD={[[230, -200], [-270, 180]]}
        figur={[{x: -110, y: -30, warna: '#8A5A4A', gaya: 'kerudung', tinggi: 320, gerak: emas ? 'tegur' : 'diam'},
          {...TIGA_47[1], x: 110 + (emas ? t * 150 : 0), y: 70 + (emas ? t * 120 : 0), tinggi: 360, balik: true, menunduk: emas, langkah: emas && t > 0 && t < 1}]}
        label={emas ? [{x: -110, y: -30, z: 60, isi: '"BERTAKWALAH KEPADA ALLAH"', jenis: 'emas', mulai: 6, tinggi: 200}, {x: -40, y: 75, z: 10, isi: 'EMAS DITINGGALKAN', jenis: 'naik', mulai: fr(0.55), tinggi: 90}]
          : [{x: 110, y: 70, z: 60, isi: 'ORANG KEDUA', mulai: 6, tinggi: 200}]} />;
    }
    case 'iso47_upah':
    case 'iso47_ternak': {
      const ternak = latar === 'iso47_ternak';
      const t = interpolate(useCurrentFrame(), [fr(0.3), fr(0.9)], [0, 1], klem);
      const hewan: Figur[] = ternak ? [
        {x: -220, y: 150, pose: 'unta', tanpaPenunggang: true}, {x: -120, y: 210, pose: 'unta', tanpaPenunggang: true, balik: true}, {x: 230, y: -130, pose: 'unta', tanpaPenunggang: true, balik: true},
        {x: -40, y: 180, pose: 'sapi'}, {x: 60, y: 200, pose: 'sapi', balik: true, warna: '#6E4428'}, {x: 160, y: 160, pose: 'sapi'},
        ...[[-250, 40], [-200, 70], [-160, 30], [200, 40], [240, 70], [170, 90], [100, 120]].map(([x, y], i): Figur => ({x, y, pose: 'kambing', balik: i % 2 === 0, warna: i % 3 ? '#F0E8DA' : '#4A3A2A'})),
      ] : [];
      const pekerja: Figur = ternak
        ? {x: 230 - t * 120, y: 230 - t * 90, warna: '#A8845A', gaya: 'peci_hitam', tinggi: 330, balik: true, langkah: t > 0 && t < 1}
        : {x: 140 + t * 160, y: 90 + t * 130, warna: '#A8845A', gaya: 'peci_hitam', tinggi: 330, balik: false, langkah: t > 0 && t < 1};
      return <Kota durasi={durasi} waktu={ternak ? 'siang' : 'fajar'} kam={[[0, 0, 40, ternak ? 2.2 : 2.7, 0.25], [1, 0, 50, ternak ? 2.5 : 3.0, 0.32]]} tanpaUtama pulau={{...PASIR, w: 680, d: 600, lantai: ternak ? '#CFC28A' : '#E2C892'}}
        benda={[{x: -300, y: -280, w: 200, d: 160, h: 120, warna: '#BE9662', pintu: -200, jendela: true}, ...(!ternak ? [{x: -40, y: -10, w: 34, d: 30, h: 22, warna: '#8A6A3A'}] : [])]}
        pohonD={[[250, -240], [-300, 200]]}
        figur={[...hewan, {...TIGA_47[2], x: -60, y: -40, tinggi: 360, gerak: ternak ? 'tegur' : 'diam'}, pekerja]}
        label={ternak ? [{x: 0, y: 160, z: 40, isi: 'UNTA, SAPI, KAMBING', jenis: 'emas', mulai: 6, tinggi: 200}, {x: 110, y: 160, z: 60, isi: 'DIBERIKAN SEMUANYA', jenis: 'naik', mulai: fr(0.6), tinggi: 330}]
          : [{x: -60, y: -40, z: 60, isi: 'ORANG KETIGA', mulai: 6, tinggi: 200, sampai: fr(0.42)}, {x: -25, y: 5, z: 20, isi: 'UPAH TERTINGGAL', jenis: 'turun', mulai: fr(0.45), tinggi: 60}]} />;
    }

    /* ===== DIORAMA (bukan soal kota / jarak) ===== */
    case 'iso_kamar_malam':
    case 'iso_kamar_siang':
    case 'iso_kamar_fajar': {
      const w = latar === 'iso_kamar_malam' ? 'malam' : latar === 'iso_kamar_fajar' ? 'fajar' : 'siang';
      const L: LabelDunia[] = w === 'malam' ? [{x: 40, y: 40, z: 60, isi: 'BERTAUBAT', jenis: 'naik', mulai: 14, tinggi: 170}]
        : w === 'siang' ? [{x: 40, y: 40, z: 60, isi: 'TAUBAT DITERIMA', jenis: 'naik', mulai: fr(0.35), tinggi: 190}]
        : [{x: 40, y: 40, z: 60, isi: 'MASIH ADA WAKTU', jenis: 'emas', mulai: fr(0.3), tinggi: 230}];
      return <Kota durasi={durasi} waktu={w} kam={[[0, 0, 0, 2.0, 0.25], [1, 0, 0, 2.35, 0.33]]} tanpaUtama pulau={KAMAR} benda={PERABOT}
        figur={[w === 'fajar' ? {x: 40, y: 40, gerak: 'angkat', tinggi: 350} : {x: 40, y: 40, pose: 'duduk', menunduk: true}]}
        lampu={w === 'siang' ? [] : [[-170, -140, 0]]} cahayaDoa={w === 'malam' ? [[40, 40]] : []}
        sorot={w === 'siang' ? {x: 40, y: 40, mulai: 8} : undefined} label={L} />;
    }
    case 'iso_sakit':
      return <Kota durasi={durasi} waktu="malam" kam={[[0, 20, 20, 2.1, 0.28], [1, 20, 20, 2.45, 0.36]]} tanpaUtama pulau={KAMAR}
        benda={[...PERABOT, {x: -80, y: -80, w: 240, d: 120, h: 22, warna: '#7A5634'}, {x: -76, y: -76, w: 232, d: 112, h: 8, z0: 22, warna: '#E8DCC2'}]}
        figur={[{x: 70, y: -20, pose: 'baring', warna: '#E8DCC2', kain: '#E8DCC2', z: 30}, {x: 200, y: 110, menunduk: true, warna: '#6B5A3A', balik: true}, {x: -170, y: 120, menunduk: true, warna: '#4E5B7A', gaya: 'kerudung', tinggi: 300}, {x: 40, y: 150, pose: 'duduk', menunduk: true, warna: '#5C6B3A'}]}
        lampu={[[-190, -160, 0]]} label={[{x: 40, y: -20, z: 60, isi: 'NYAWA DI TENGGOROKAN', jenis: 'turun', mulai: fr(0.3), tinggi: 230}]} />;
    case 'iso_pintu_d':
      return <Kota durasi={durasi} kam={[[0, 0, 0, 1.7, 0.22], [1, 0, 0, 2.0, 0.3]]} tanpaUtama pulau={PASIR}
        pintuBarat={{x: 0, y0: -130, y1: 130, h: 320}} pohonD={[[-200, -170], [200, 170], [-220, 160]]}
        figur={[{x: 170, y: 40, balik: true, warna: '#3F6A6A'}]}
        label={[{x: 0, y: 0, z: 380, isi: 'PINTU TAUBAT TERBUKA', jenis: 'naik', mulai: 12, tinggi: 90}]} />;
    case 'iso_majelis_nur':
      return <Kota durasi={durasi} kam={[[0, 0, 0, 1.75, 0.25], [1, 0, 0, 2.05, 0.33]]} tanpaUtama pulau={{...KAMAR, w: 620, d: 540, dinding: '#E0C9A0', tikar: true}}
        benda={[{x: 200, y: -250, w: 14, d: 14, h: 250, warna: '#7A5634'}, {x: -280, y: 150, w: 14, d: 14, h: 250, warna: '#7A5634'}]}
        nur={[-70, -90]}
        figur={[{x: -190, y: 60, pose: 'duduk', warna: '#6B5A3A'}, {x: -50, y: 120, pose: 'duduk', warna: '#4E5B7A'}, {x: 90, y: 70, pose: 'duduk', warna: '#5C6B3A', balik: true}, {x: 130, y: -60, pose: 'duduk', warna: '#7A4A4A', balik: true}]}
        label={[{x: -70, y: -90, z: 60, isi: 'RASULULLAH ﷺ BERSABDA', jenis: 'emas', mulai: 10, tinggi: 250}]} />;
    case 'iso_majelis_zirr':
      return <Kota durasi={durasi} kam={[[0, 0, 0, 1.9, 0.25], [1, 0, 0, 2.2, 0.32]]} tanpaUtama pulau={{...KAMAR, tikar: true}} benda={PERABOT}
        figur={[{x: -90, y: -50, pose: 'duduk', warna: '#6B5A3A', gaya: 'sorban'}, {x: 90, y: 60, pose: 'duduk', warna: '#4E5B7A', balik: true, muncul: 6}]}
        lampu={[[-170, -140, 0]]}
        label={[{x: -90, y: -50, z: 60, isi: "SHAFWAN BIN 'ASSAL", jenis: 'emas', mulai: 8, tinggi: 190}, {x: 90, y: 60, z: 60, isi: 'ZIRR: MENUNTUT ILMU', mulai: fr(0.4), tinggi: 150}]} />;
    case 'iso_majelis_cinta': {
      const cincin: Titik[] = Array.from({length: 7}).map((_, i): Titik => [Math.cos((i / 7) * Math.PI * 2) * 170, Math.sin((i / 7) * Math.PI * 2) * 150]);
      return <Kota durasi={durasi} kam={[[0, 0, 0, 1.8, 0.3], [1, 0, 0, 2.1, 0.42]]} tanpaUtama pulau={{...KAMAR, w: 620, d: 540, dinding: '#E0C9A0', tikar: true}}
        figur={cincin.map(([x, y], i) => ({x, y, pose: 'duduk' as const, warna: ['#6B5A3A', '#4E5B7A', '#5C6B3A', '#7A4A4A', '#3F6A6A', '#5C4434', '#6B5A3A'][i], balik: x > 0}))}
        cahayaDoa={cincin} lampu={[[0, 0, 0]]}
        label={[{x: 0, y: 0, z: 40, isi: 'BERSAMA YANG DICINTAI', jenis: 'emas', mulai: fr(0.3), tinggi: 260}]} />;
    }
    case 'iso_badui_d':
    case 'iso_kafilah_nur_d': {
      const badui = latar === 'iso_badui_d';
      return <Kota durasi={durasi} kam={[[0, 0, 0, 1.6, 0.25], [1, 0, 0, 1.95, 0.32]]} tanpaUtama pulau={{...PASIR, w: 680, d: 580}}
        tendaD={[{x: -300, y: -270, w: 150, d: 110, h: 80, warna: '#E8DCC2'}, {x: 120, y: -280, w: 140, d: 100, h: 70, warna: '#8A5A3A'}]}
        pohonD={[[290, -130], [-310, 80]]} nur={[-50, -50]}
        figur={[{x: -230, y: 190, pose: 'unta', tanpaPenunggang: true}, {x: 250, y: 220, pose: 'unta', tanpaPenunggang: true, balik: true},
          {x: -170, y: 40, pose: 'duduk', warna: '#6B5A3A'}, {x: -50, y: 100, pose: 'duduk', warna: '#4E5B7A'}, {x: 70, y: 40, pose: 'duduk', warna: '#5C6B3A', balik: true},
          {x: 210, y: 50, warna: '#8A5A3A', tinggi: 330, gerak: badui ? 'tegur' : 'diam', balik: true, kain: '#B5473A'}]}
        label={badui ? [{x: 210, y: 50, z: 60, isi: 'SEORANG BADUI', mulai: 6, tinggi: 190}, {x: 210, y: 50, z: 60, isi: 'SUARA KERAS', jenis: 'turun', mulai: fr(0.45), tinggi: 280}]
          : [{x: -50, y: -50, z: 60, isi: 'RASULULLAH ﷺ MENJAWAB', jenis: 'emas', mulai: 8, tinggi: 250}]} />;
    }
    case 'iso_rahib_d':
    case 'iso_rahib100_d': {
      const seratus = latar === 'iso_rahib100_d';
      return <Kota durasi={durasi} waktu={seratus ? 'merah' : 'siang'} kam={[[0, 0, 0, 1.9, 0.25], [1, 0, 0, 2.2, 0.3]]} tanpaUtama pulau={{...PASIR, w: 580, d: 500}}
        benda={[{x: -240, y: -220, w: 190, d: 150, h: 115, warna: '#A89070', pintu: -145, jendela: true}]} pohonD={[[210, -180], [-250, 170]]}
        figur={[{x: -120, y: -20, warna: '#2A2A30', kain: '#2A2A30', tinggi: 350, hilang: seratus ? fr(0.25) : undefined},
          {x: 120, y: 50, warna: '#3A3030', kain: '#5A4A40', balik: true, gerak: seratus ? 'diam' : 'angkat', menunduk: seratus}]}
        label={seratus ? [{x: 120, y: 50, z: 60, isi: '100 NYAWA', jenis: 'turun', mulai: fr(0.4), tinggi: 200}]
          : [{x: -120, y: -20, z: 60, isi: 'RAHIB', mulai: 6, tinggi: 170}, {x: -120, y: -20, z: 60, isi: '"TIDAK ADA TAUBAT"', jenis: 'turun', mulai: fr(0.45), tinggi: 270}]} />;
    }
    case 'iso_alim_d':
      return <Kota durasi={durasi} kam={[[0, 0, 0, 1.9, 0.25], [1, 0, 0, 2.2, 0.3]]} tanpaUtama pulau={{...PASIR, w: 600, d: 520, lantai: '#D9C890'}}
        benda={[{x: -250, y: -230, w: 200, d: 160, h: 125, warna: '#C9A271', atapHijau: true, pintu: -150, jendela: true}]} pohonD={[[220, -190], [-270, 170], [250, 150]]}
        figur={[{x: -110, y: -10, warna: '#3F6A6A', tinggi: 370, gaya: 'sorban', gerak: 'tegur'}, {x: 120, y: 60, warna: '#3A3030', kain: '#5A4A40', balik: true, menunduk: true}]}
        label={[{x: -110, y: -10, z: 60, isi: 'ORANG ALIM', mulai: 6, tinggi: 180}, {x: -110, y: -10, z: 60, isi: '"ADA TAUBAT!"', jenis: 'naik', mulai: fr(0.4), tinggi: 280}]} />;

    /* ===== kitab 21: Ka'b bin Malik ===== */
    case 'iso_kaab_tabuk':
      return <Kota durasi={durasi} peta="dua_negeri" jalur={JALUR_KAFILAH} ikut={{zoom: 1.35, tilt: 0.3}} jalan={[300, 1250]} utama={{pose: 'unta', warna: '#6B5A3A'}}
        figur={[1, 2, 3, 4, 5].map((i) => ({x: 0, y: 0, pose: 'unta' as const, ikutJalur: i * 120, warna: ['#4E5B7A', '#5C6B3A', '#7A4A4A', '#3F6A6A', '#5C4434'][i - 1]}))}
        label={[{x: 0, y: 0, isi: 'PASUKAN KE TABUK', ikutJalan: true, mulai: 8, tinggi: 150}, {x: 0, y: 0, isi: 'PANAS TERIK, JALAN JAUH', jenis: 'turun', ikutJalan: true, mulai: fr(0.45), tinggi: 260}]} />;
    case 'iso_kaab_tunda':
      return <Kota durasi={durasi} kam={[[0, 0, 0, 1.75, 0.25], [1, 0, 0, 2.05, 0.32]]} tanpaUtama pulau={{...PASIR, w: 620, d: 540}}
        benda={[{x: -260, y: -240, w: 210, d: 160, h: 120, warna: '#C9A271', pintu: -160, jendela: true}]} pohonD={[[230, -200], [-270, 180]]}
        figur={[{x: 180, y: 120, pose: 'unta', tanpaPenunggang: true, balik: true}, {x: 240, y: 10, pose: 'unta', tanpaPenunggang: true, balik: true}, {x: -60, y: 20, warna: KAAB}]}
        label={[{x: 210, y: 60, z: 40, isi: 'DUA TUNGGANGAN', mulai: 6, tinggi: 200}, {x: -60, y: 20, z: 60, isi: '"NANTI SAJA..."', jenis: 'turun', mulai: fr(0.4), tinggi: 230}]} />;
    case 'iso_kaab_tertinggal':
      return <Kota durasi={durasi} matahari="timur" kam={[[0, -560, 330, 2.4, 0.15], [1, -400, 250, 1.1, 0.3]]} diam={[-550, 345]} utama={{warna: KAAB}}
        label={[{x: 0, y: 0, isi: "KA'B", ikutJalan: true, mulai: 4, tinggi: 120}, {x: -550, y: 345, z: 0, isi: 'TERTINGGAL', jenis: 'turun', mulai: fr(0.4), tinggi: 260}]} />;
    case 'iso_kaab_alasan':
    case 'iso_kaab_jujur':
    case 'iso_kaab_tunggu':
    case 'iso_kaab_gembira': {
      const alasan = latar === 'iso_kaab_alasan', gembira = latar === 'iso_kaab_gembira';
      const barisan: Figur[] = alasan ? Array.from({length: 10}).map((_, i): Figur => ({x: -150 + (i % 5) * 75, y: 120 + Math.floor(i / 5) * 90, warna: ['#6B5A3A', '#4E5B7A', '#5C6B3A', '#7A4A4A', '#5C4434'][i % 5], tinggi: 300, gerak: i % 3 === 0 ? 'tegur' : 'diam'}))
        : [{x: 40, y: 90, pose: 'duduk', warna: KAAB, menunduk: !gembira}, {x: -230, y: 60, pose: 'duduk', warna: '#6B5A3A'}, {x: 200, y: -40, pose: 'duduk', warna: '#5C6B3A', balik: true}];
      const L: LabelDunia[] = alasan ? [{x: 0, y: 160, z: 40, isi: '80+ ORANG MEMBAWA ALASAN', mulai: 8, tinggi: 260}]
        : latar === 'iso_kaab_jujur' ? [{x: 40, y: 90, z: 40, isi: '"AKU TAK PUNYA ALASAN"', jenis: 'naik', mulai: 8, tinggi: 210}]
        : latar === 'iso_kaab_tunggu' ? [{x: -70, y: -90, z: 60, isi: '"ORANG INI TELAH JUJUR"', jenis: 'emas', mulai: 6, tinggi: 250}, {x: 40, y: 90, z: 40, isi: 'TUNGGU KEPUTUSAN ALLAH', mulai: fr(0.45), tinggi: 180}]
        : [{x: -70, y: -90, z: 60, isi: 'WAJAH BELIAU ﷺ BERSINAR', jenis: 'emas', mulai: 6, tinggi: 250}, {x: 40, y: 90, z: 40, isi: 'HARI TERBAIK', jenis: 'naik', mulai: fr(0.4), tinggi: 180}];
      return <Kota durasi={durasi} kam={[[0, 0, 0, 1.75, 0.25], [1, 0, 0, 2.05, 0.33]]} tanpaUtama pulau={{...KAMAR, w: 620, d: 540, dinding: '#E0C9A0', tikar: true}}
        benda={[{x: 200, y: -250, w: 14, d: 14, h: 250, warna: '#7A5634'}, {x: -280, y: 150, w: 14, d: 14, h: 250, warna: '#7A5634'}]}
        nur={[-70, -90]} figur={barisan} cahayaDoa={gembira ? [[40, 90]] : []} sorot={gembira ? {x: 40, y: 90, mulai: 6} : undefined} label={L} />;
    }
    case 'iso_kaab_didiamkan':
      return <Kota durasi={durasi} jalur={[[350, 420], [350, 0], [350, -200]]} ikut={{zoom: 1.7, tilt: 0.3}} jalan={[0, 520]} utama={{warna: KAAB}}
        figur={[{x: 470, y: 80, warna: '#6B5A3A', balik: false}, {x: 460, y: 260, warna: '#4E5B7A'}, {x: 240, y: 150, warna: '#5C6B3A', balik: true}, {x: 250, y: -60, warna: '#7A4A4A', balik: true}, {x: 480, y: -120, warna: '#5C4434'}]}
        label={[{x: 0, y: 0, isi: 'TAK ADA YANG MENYAPA', jenis: 'turun', ikutJalan: true, mulai: 8, tinggi: 150}, {x: 0, y: 0, isi: '50 HARI', ikutJalan: true, mulai: fr(0.45), tinggi: 270}]} />;
    case 'iso_kaab_atap':
      return <Kota durasi={durasi} waktu="fajar" kam={[[0, 0, 0, 2.0, 0.25], [1, 0, 0, 2.4, 0.33]]} tanpaUtama pulau={{...PASIR, w: 520, d: 460, lantai: '#CDB48A', sisi: '#8A6A44'}}
        benda={[{x: -260, y: -230, w: 520, d: 14, h: 40, warna: '#B08850'}, {x: -260, y: -230, w: 14, d: 460, h: 40, warna: '#B08850'}]}
        figur={[{x: 30, y: 30, pose: 'duduk', menunduk: true, warna: KAAB}]} lampu={[[-180, -150, 40]]}
        label={[{x: 30, y: 30, z: 40, isi: 'BUMI TERASA SEMPIT', jenis: 'turun', mulai: 10, tinggi: 200}]} />;
    case 'iso_kaab_kabar':
      return <Kota durasi={durasi} waktu="fajar" kam={[[0, -40, -40, 1.6, 0.25], [1, 0, 0, 1.95, 0.32]]} tanpaUtama pulau={{...PASIR, w: 640, d: 560}}
        benda={[{x: -300, y: -270, w: 220, d: 200, h: 90, warna: '#9C7A55'}, {x: -260, y: -240, w: 140, d: 130, h: 70, z0: 90, warna: '#A8875F'}, {x: -230, y: -215, w: 80, d: 80, h: 50, z0: 160, warna: '#B4946A'}]}
        figur={[{x: -190, y: -175, z: 210, warna: '#6B5A3A', gerak: 'angkat', tinggi: 280}, {x: 130, y: 110, pose: 'duduk', menunduk: true, warna: KAAB}]}
        cahayaDoa={[[130, 110]]} sorot={{x: 130, y: 110, mulai: fr(0.4)}}
        label={[{x: -190, y: -175, z: 240, isi: '"BERGEMBIRALAH, KA\'B!"', jenis: 'emas', mulai: 6, tinggi: 160}, {x: 130, y: 110, z: 40, isi: 'TAUBAT DITERIMA', jenis: 'naik', mulai: fr(0.5), tinggi: 200}]} />;

    /* ===== kitab 22: wanita Juhainah ===== */
    case 'iso_wanita_datang':
    case 'iso_wanita_had': {
      const had = latar === 'iso_wanita_had';
      return <Kota durasi={durasi} kam={[[0, 0, 0, 1.75, 0.25], [1, 0, 0, 2.05, 0.33]]} tanpaUtama pulau={{...KAMAR, w: 620, d: 540, dinding: '#E0C9A0', tikar: true}}
        benda={[{x: 200, y: -250, w: 14, d: 14, h: 250, warna: '#7A5634'}, {x: -280, y: 150, w: 14, d: 14, h: 250, warna: '#7A5634'}]}
        nur={[-70, -90]} figur={[{x: 110, y: 110, warna: '#5A4A5A', gaya: 'kerudung', tinggi: 310, menunduk: true, balik: true}, {x: -230, y: 60, pose: 'duduk', warna: '#6B5A3A'}, {x: 210, y: -60, pose: 'duduk', warna: '#5C6B3A', balik: true}]}
        label={had ? [{x: 110, y: 110, z: 40, isi: '"TEGAKKANLAH HAD ATASKU"', jenis: 'turun', mulai: 6, tinggi: 230}]
          : [{x: 110, y: 110, z: 40, isi: 'DATANG SENDIRI', mulai: 8, tinggi: 230}, {x: -70, y: -90, z: 60, isi: 'RASULULLAH ﷺ', jenis: 'emas', mulai: fr(0.4), tinggi: 230}]} />;
    }
    case 'iso_wanita_wali':
      return <Kota durasi={durasi} kam={[[0, 0, 0, 1.8, 0.25], [1, 0, 0, 2.1, 0.32]]} tanpaUtama pulau={{...PASIR, w: 600, d: 520}}
        benda={[{x: -250, y: -230, w: 210, d: 160, h: 120, warna: '#C9A271', pintu: -150, jendela: true}]} pohonD={[[220, -190], [-260, 170]]}
        figur={[{x: -80, y: 0, warna: '#3F6A6A', gaya: 'sorban', tinggi: 360, gerak: 'tegur'}, {x: 110, y: 70, warna: '#5A4A5A', gaya: 'kerudung', tinggi: 310, balik: true, menunduk: true}]}
        label={[{x: -80, y: 0, z: 60, isi: 'WALINYA', mulai: 6, tinggi: 170}, {x: 110, y: 70, z: 40, isi: 'PERLAKUKAN DENGAN BAIK', jenis: 'naik', mulai: fr(0.35), tinggi: 250}]} />;
    case 'iso_wanita_sunyi':
      return <Kota durasi={durasi} waktu="merah" kam={[[0, 0, 0, 1.8, 0.25], [1, 0, 0, 1.6, 0.3]]} tanpaUtama pulau={{...PASIR, w: 600, d: 520}}
        benda={[{x: -250, y: -230, w: 210, d: 160, h: 120, warna: '#C9A271', pintu: -150, jendela: true}]} pohonD={[[220, -190], [-260, 170], [200, 160]]} lampu={[[-100, -60, 0]]}
        label={[{x: 0, y: 0, z: 0, isi: 'HAD DITEGAKKAN', mulai: 10, tinggi: 260}]} />;
    case 'iso_jenazah':
    case 'iso_umar_tanya': {
      const umar = latar === 'iso_umar_tanya';
      const shaf: Figur[] = Array.from({length: 8}).map((_, i): Figur => ({x: -180 + (i % 4) * 110, y: 70 + Math.floor(i / 4) * 110, warna: ['#6B5A3A', '#4E5B7A', '#5C6B3A', '#7A4A4A'][i % 4], tinggi: 300, balik: true}));
      if (umar) shaf[3] = {...shaf[3], gerak: 'tegur', gaya: 'sorban', warna: '#5C4434', balik: false};
      return <Kota durasi={durasi} kam={[[0, 0, 0, 1.7, 0.25], [1, 0, 0, 2.0, 0.33]]} tanpaUtama pulau={{...KAMAR, w: 640, d: 560, dinding: '#E0C9A0', tikar: true}}
        benda={[{x: -150, y: -200, w: 200, d: 70, h: 18, warna: '#7A5634'}, {x: -146, y: -196, w: 192, d: 62, h: 14, z0: 18, warna: '#F2EBDD'}]}
        nur={[-50, -60]} figur={shaf}
        label={umar ? [{x: shaf[3].x, y: shaf[3].y, z: 50, isi: 'UMAR BERTANYA', mulai: 6, tinggi: 200}] : [{x: -50, y: -170, z: 30, isi: 'DISHALATKAN RASULULLAH ﷺ', jenis: 'emas', mulai: 8, tinggi: 260}]} />;
    }
    case 'iso_taubat_70':
      return <Kota durasi={durasi} kam={[[0, -100, 100, 0.8, 0.3], [1, -150, 120, 0.62, 0.42]]} tanpaUtama waktu="fajar"
        cahayaDoa={WARGA_MADINAH.map(([x, y]): Titik => [x, y])}
        label={[{x: -150, y: 100, z: 0, isi: 'CUKUP UNTUK 70 PENDUDUK MADINAH', jenis: 'emas', mulai: fr(0.25), tinggi: 300}]} />;

    /* ===== kitab 23: lembah emas ===== */
    case 'iso_lembah_emas':
    case 'iso_dua_lembah':
    case 'iso_tanah':
    case 'iso_taubat_emas': {
      const dua = latar === 'iso_dua_lembah', tanah = latar === 'iso_tanah', taubat = latar === 'iso_taubat_emas';
      const tumpuk = (x: number, y: number, s = 1): Kotak[] => [
        {x, y, w: 150 * s, d: 120 * s, h: 26, warna: '#D9A520'}, {x: x + 20 * s, y: y + 18 * s, w: 110 * s, d: 84 * s, h: 24, z0: 26, warna: '#E8B830'}, {x: x + 42 * s, y: y + 34 * s, w: 66 * s, d: 52 * s, h: 22, z0: 50, warna: '#F2C846'}];
      const tebing: Kotak[] = [{x: -320, y: -290, w: 640, d: 70, h: 110, warna: '#9C7A55'}, {x: -320, y: -290, w: 70, d: 580, h: 90, warna: '#A8875F'}];
      const emas = [...tumpuk(-200, -200), ...tumpuk(-40, -150, 0.8), ...(dua ? [...tumpuk(120, -190), ...tumpuk(150, -40, 0.9)] : [])];
      const kubur: Kotak[] = tanah ? [{x: 60, y: 60, w: 160, d: 70, h: 26, warna: '#8A6A44'}, {x: 200, y: 82, w: 12, d: 26, h: 60, warna: '#C9B79A'}] : [];
      return <Kota durasi={durasi} waktu={tanah ? 'merah' : taubat ? 'fajar' : 'siang'} kam={[[0, 0, 0, 1.65, 0.25], [1, 0, 0, 1.95, 0.32]]} tanpaUtama pulau={{...PASIR, w: 680, d: 600}}
        benda={[...tebing, ...emas, ...kubur]} pohonD={[[260, 230]]}
        figur={tanah ? [] : [{x: 30, y: 120, warna: '#4E5B7A', pose: taubat ? 'duduk' : 'berdiri', menunduk: taubat, gerak: taubat ? 'diam' : 'angkat', balik: true}]}
        cahayaDoa={taubat ? [[30, 120]] : []} sorot={taubat ? {x: 30, y: 120, mulai: fr(0.3)} : undefined}
        label={dua ? [{x: 0, y: -100, z: 60, isi: 'INGIN DUA LEMBAH', jenis: 'turun', mulai: 8, tinggi: 250}]
          : tanah ? [{x: 140, y: 95, z: 30, isi: 'HANYA TANAH', mulai: 10, tinggi: 230}]
          : taubat ? [{x: 30, y: 120, z: 40, isi: 'ALLAH MENERIMA TAUBAT', jenis: 'naik', mulai: fr(0.35), tinggi: 210}]
          : [{x: -100, y: -150, z: 60, isi: 'SATU LEMBAH EMAS', jenis: 'emas', mulai: 8, tinggi: 230}]} />;
    }

    /* ===== kitab 24: dua orang masuk surga ===== */
    case 'iso_dua_orang':
    case 'iso_gugur':
    case 'iso_hidayah':
    case 'iso_dua_syahid': {
      const k = latar;
      const kiri: Figur = {x: -170, y: 60, warna: '#3F6A6A', gaya: 'sorban', tinggi: 350};
      const kanan: Figur = {x: 170, y: 60, warna: k === 'iso_dua_orang' || k === 'iso_gugur' ? '#3A3030' : '#5C6B3A', kain: k === 'iso_dua_orang' || k === 'iso_gugur' ? '#5A4A40' : undefined, tinggi: 350, balik: true,
        pose: k === 'iso_hidayah' ? 'duduk' : 'berdiri', menunduk: k !== 'iso_dua_orang'};
      const fig = k === 'iso_dua_orang' ? [kiri, kanan] : k === 'iso_dua_syahid' ? [] : [kanan];
      const L: LabelDunia[] = {
        iso_dua_orang: [{x: -170, y: 60, z: 60, isi: 'DI JALAN ALLAH', jenis: 'naik', mulai: 6, tinggi: 200}, {x: 170, y: 60, z: 60, isi: 'MEMUSUHI ISLAM', jenis: 'turun', mulai: fr(0.35), tinggi: 200}],
        iso_gugur: [{x: -170, y: 60, z: 20, isi: 'GUGUR SYAHID', jenis: 'emas', mulai: 8, tinggi: 220}],
        iso_hidayah: [{x: 170, y: 60, z: 30, isi: 'ALLAH MENERIMA TAUBATNYA', jenis: 'naik', mulai: 8, tinggi: 200}, {x: 170, y: 60, z: 30, isi: 'MASUK ISLAM', jenis: 'emas', mulai: fr(0.45), tinggi: 290}],
        iso_dua_syahid: [{x: 0, y: -120, z: 340, isi: 'KEDUANYA MASUK SURGA', jenis: 'emas', mulai: fr(0.3), tinggi: 90}],
      }[k] as LabelDunia[];
      return <Kota durasi={durasi} waktu={k === 'iso_dua_syahid' ? 'fajar' : 'siang'} kam={[[0, 0, 0, 1.7, 0.25], [1, 0, 0, 2.0, 0.32]]} tanpaUtama pulau={{...PASIR, w: 640, d: 540}}
        pohonD={[[-250, -200], [260, -220], [-270, 210]]} figur={fig}
        pintuBarat={k === 'iso_dua_syahid' ? {x: 0, y0: -230, y1: -10, h: 300} : undefined}
        cahayaDoa={k === 'iso_hidayah' ? [[170, 60]] : k === 'iso_dua_syahid' ? [[-150, 120], [150, 120]] : []}
        sorot={k === 'iso_gugur' ? {x: -170, y: 60, mulai: 6} : k === 'iso_dua_syahid' ? {x: 0, y: 60, mulai: 6} : undefined} label={L} />;
    }

    /* ===== kitab 25: bersuci separuh iman ===== */
    case 'iso_wudhu_d':
      return <Kota durasi={durasi} waktu="fajar" kam={[[0, 0, 0, 2.0, 0.25], [1, 0, 0, 2.35, 0.33]]} tanpaUtama pulau={KAMAR}
        benda={[...PERABOT, {x: -60, y: 40, w: 60, d: 60, h: 55, warna: '#A85E38'}]}
        figur={[{x: 70, y: 90, gerak: 'angkat', warna: '#4E5B7A', balik: true}]} cahayaDoa={[[70, 90]]} lampu={[[-170, -140, 0]]}
        label={[{x: 70, y: 90, z: 60, isi: 'BERSUCI: SEPARUH IMAN', jenis: 'naik', mulai: 8, tinggi: 240}]} />;
    case 'iso_timbangan':
      return <Kota durasi={durasi} kam={[[0, 0, 0, 1.7, 0.25], [1, 0, 0, 2.0, 0.3]]} tanpaUtama pulau={{...PASIR, w: 600, d: 520, lantai: '#E8D6A8'}}
        benda={[{x: -12, y: -12, w: 24, d: 24, h: 280, warna: '#8A6A44'}, {x: -30, y: -30, w: 60, d: 60, h: 14, warna: '#7A5634'},
          {x: -200, y: -6, w: 400, d: 12, h: 12, z0: 280, warna: '#C9A040'},
          {x: -196, y: -2, w: 3, d: 3, h: 130, z0: 150, warna: '#7A5634'}, {x: 193, y: -2, w: 3, d: 3, h: 130, z0: 150, warna: '#7A5634'},
          {x: -240, y: -45, w: 90, d: 90, h: 10, z0: 140, warna: '#F2C846'}, {x: 150, y: -45, w: 90, d: 90, h: 10, z0: 140, warna: '#D9A520'}]}
        cahayaDoa={[[-195, 0]]}
        label={[{x: 0, y: 0, z: 300, isi: 'ALHAMDULILLAH', jenis: 'emas', mulai: 6, tinggi: 90}, {x: -195, y: 0, z: 150, isi: 'MEMENUHI TIMBANGAN', jenis: 'naik', mulai: fr(0.4), tinggi: 170}]} />;
    case 'iso_langit_bumi':
      return <Kota durasi={durasi} waktu="malam" kam={[[0, 0, 0, 1.6, 0.25], [1, 0, 0, 1.4, 0.35]]} tanpaUtama pulau={{...PASIR, w: 640, d: 560}}
        pohonD={[[-250, -200], [260, -180]]} figur={[{x: 0, y: 40, pose: 'duduk', warna: '#4E5B7A'}]}
        cahayaDoa={[[0, 40], [-200, 120], [180, 160], [-120, -150], [150, -100], [-260, 0], [250, 40]]}
        label={[{x: 0, y: 40, z: 40, isi: 'SUBHANALLAH WAL HAMDULILLAH', jenis: 'emas', mulai: 6, tinggi: 200}, {x: 0, y: 40, z: 40, isi: 'MEMENUHI LANGIT & BUMI', jenis: 'naik', mulai: fr(0.4), tinggi: 300}]} />;
    case 'iso_shalat_nur': {
      const shaf: Figur[] = Array.from({length: 5}).map((_, i): Figur => ({x: -200 + i * 100, y: 40, warna: ['#6B5A3A', '#4E5B7A', '#5C6B3A', '#7A4A4A', '#3F6A6A'][i], tinggi: 310, balik: true, menunduk: true}));
      return <Kota durasi={durasi} kam={[[0, 0, 0, 1.75, 0.25], [1, 0, 0, 2.05, 0.33]]} tanpaUtama pulau={{...KAMAR, w: 620, d: 540, dinding: '#E0C9A0', tikar: true}}
        figur={shaf} cahayaDoa={shaf.map((f): Titik => [f.x, f.y])} lampu={[[-200, -200, 0]]}
        label={[{x: 0, y: 40, z: 60, isi: 'SHALAT: CAHAYA', jenis: 'emas', mulai: 6, tinggi: 240}, {x: 0, y: 40, z: 60, isi: 'SEDEKAH: BUKTI · SABAR: SINAR', jenis: 'naik', mulai: fr(0.45), tinggi: 330}]} />;
    }
    case 'iso_quran_d':
      return <Kota durasi={durasi} waktu="malam" kam={[[0, 0, 0, 2.0, 0.25], [1, 0, 0, 2.35, 0.33]]} tanpaUtama pulau={{...KAMAR, tikar: true}}
        benda={[...PERABOT, {x: 0, y: -20, w: 60, d: 40, h: 22, warna: '#7A5634'}, {x: 6, y: -16, w: 48, d: 32, h: 6, z0: 22, warna: '#2F6B4A'}]}
        figur={[{x: 40, y: 70, pose: 'duduk', warna: '#4E5B7A'}]} lampu={[[-170, -140, 0]]} cahayaDoa={[[30, -5]]}
        label={[{x: 30, y: -5, z: 40, isi: "AL-QUR'AN", jenis: 'emas', mulai: 6, tinggi: 200}, {x: 30, y: -5, z: 40, isi: 'HUJJAH: UNTUKMU ATAU ATASMU', mulai: fr(0.4), tinggi: 290}]} />;
    case 'iso_pagi':
      return <Kota durasi={durasi} waktu="fajar" matahari="timur" ikut={{zoom: 1.3, tilt: 0.3}} jalan={[0, 480]}
        figur={WARGA_MADINAH.slice(0, 8).map(([x, y, i]) => ({x, y, warna: ['#6B5A3A', '#4E5B7A', '#5C6B3A', '#7A4A4A'][i % 4], langkah: true, balik: i % 2 === 0}))}
        label={[{x: 0, y: 0, isi: 'SETIAP PAGI', ikutJalan: true, mulai: 6, tinggi: 150}, {x: 0, y: 0, isi: 'MEMBEBASKAN ATAU MEMBINASAKAN DIRI', jenis: 'emas', ikutJalan: true, mulai: fr(0.4), tinggi: 270}]} />;

    /* ===== kitab 26: Anshar meminta, pemberian terbaik ===== */
    case 'iso_anshar_minta':
    case 'iso_anshar_habis': {
      const habis = latar === 'iso_anshar_habis';
      const antre: Figur[] = [{x: 60, y: 40, warna: '#6B5A3A', gerak: 'angkat'}, {x: 150, y: 120, warna: '#4E5B7A'}, {x: 240, y: 200, warna: '#5C6B3A'}, {x: -150, y: 170, warna: '#7A4A4A', balik: true, menunduk: habis}];
      const barang: Kotak[] = habis ? [] : [{x: -200, y: -120, w: 50, d: 40, h: 30, warna: '#C98A2E'}, {x: -140, y: -150, w: 40, d: 40, h: 24, warna: '#A85E38'}, {x: -190, y: -70, w: 44, d: 36, h: 20, warna: '#D9A520'}];
      return <Kota durasi={durasi} kam={[[0, 0, 0, 1.75, 0.25], [1, 0, 0, 2.05, 0.33]]} tanpaUtama pulau={{...KAMAR, w: 620, d: 540, dinding: '#E0C9A0', tikar: true}}
        benda={[{x: 200, y: -250, w: 14, d: 14, h: 250, warna: '#7A5634'}, {x: -280, y: 150, w: 14, d: 14, h: 250, warna: '#7A5634'}, ...barang]}
        nur={[-70, -90]} figur={antre}
        label={habis ? [{x: -70, y: -90, z: 60, isi: 'SAMPAI HABIS', jenis: 'emas', mulai: 8, tinggi: 250}]
          : [{x: 150, y: 120, z: 40, isi: 'MEREKA MEMINTA', mulai: 6, tinggi: 220}, {x: -70, y: -90, z: 60, isi: 'BELIAU ﷺ MEMBERI', jenis: 'emas', mulai: fr(0.4), tinggi: 250}]} />;
    }
    case 'iso_jaga_diri':
      return <Kota durasi={durasi} kam={[[0, 0, 0, 1.8, 0.25], [1, 0, 0, 2.1, 0.32]]} tanpaUtama pulau={{...PASIR, w: 600, d: 520}}
        benda={[{x: -250, y: -230, w: 210, d: 160, h: 120, warna: '#C9A271', pintu: -150, jendela: true}]} pohonD={[[230, -190], [-260, 170]]}
        figur={[{x: 60, y: 60, warna: '#3F6A6A', gaya: 'sorban', gerak: 'angkat'}]} cahayaDoa={[[60, 60]]}
        label={[{x: 60, y: 60, z: 60, isi: 'MENJAGA KEHORMATAN DIRI', jenis: 'naik', mulai: 8, tinggi: 230}, {x: 60, y: 60, z: 60, isi: 'ALLAH MENJAGANYA', jenis: 'emas', mulai: fr(0.45), tinggi: 330}]} />;
    case 'iso_merasa_cukup':
      return <Kota durasi={durasi} kam={[[0, 0, 0, 2.0, 0.25], [1, 0, 0, 2.35, 0.33]]} tanpaUtama pulau={{...KAMAR, tikar: true}}
        benda={[...PERABOT, {x: 10, y: 0, w: 70, d: 50, h: 8, warna: '#E8DCC2'}, {x: 25, y: 10, w: 22, d: 22, h: 14, z0: 8, warna: '#8A5A3A'}]}
        figur={[{x: 60, y: 90, pose: 'duduk', warna: '#4E5B7A'}]} cahayaDoa={[[60, 90]]} lampu={[[-170, -140, 0]]}
        label={[{x: 60, y: 90, z: 40, isi: 'MERASA CUKUP', jenis: 'naik', mulai: 8, tinggi: 200}, {x: 60, y: 90, z: 40, isi: 'ALLAH MENCUKUPKANNYA', jenis: 'emas', mulai: fr(0.45), tinggi: 300}]} />;
    case 'iso_sabar_hadiah':
      return <Kota durasi={durasi} waktu="fajar" kam={[[0, 0, 0, 1.8, 0.25], [1, 0, 0, 2.15, 0.33]]} tanpaUtama pulau={{...PASIR, w: 600, d: 520}}
        pohonD={[[230, -190], [-260, 170], [-230, -200]]}
        benda={[{x: -60, y: -60, w: 90, d: 90, h: 70, warna: '#2F6B4A'}, {x: -60, y: -18, w: 90, d: 6, h: 72, warna: '#F2C846'}, {x: -18, y: -60, w: 6, d: 90, h: 72, warna: '#F2C846'}]}
        figur={[{x: 110, y: 90, pose: 'duduk', warna: '#4E5B7A', menunduk: true}]} cahayaDoa={[[-15, -15], [110, 90]]} sorot={{x: -15, y: -15, mulai: 6}}
        label={[{x: -15, y: -15, z: 80, isi: 'PEMBERIAN TERBAIK', jenis: 'emas', mulai: 8, tinggi: 200}, {x: -15, y: -15, z: 80, isi: 'SABAR', jenis: 'naik', mulai: fr(0.4), tinggi: 300}]} />;

    /* ===== kitab 27: urusan mukmin menakjubkan ===== */
    case 'iso_syukur':
    case 'iso_ujian':
    case 'iso_semua_baik': {
      const k = latar;
      const hijau: Kotak[] = [{x: -250, y: -230, w: 160, d: 120, h: 14, warna: '#7FA35A'}, {x: -60, y: -230, w: 160, d: 120, h: 14, warna: '#6F9A4E'}, {x: 130, y: -230, w: 120, d: 120, h: 14, warna: '#7FA35A'}];
      const kering: Kotak[] = [{x: -250, y: -230, w: 160, d: 120, h: 6, warna: '#B89A6A'}, {x: -60, y: -230, w: 160, d: 120, h: 6, warna: '#A88A5A'}];
      const fig: Figur[] = k === 'iso_semua_baik'
        ? [{x: -130, y: 90, pose: 'duduk', warna: '#5C6B3A'}, {x: 150, y: 90, pose: 'duduk', warna: '#4E5B7A', menunduk: true, balik: true}]
        : [{x: 30, y: 90, pose: 'duduk', warna: k === 'iso_syukur' ? '#5C6B3A' : '#4E5B7A', menunduk: k === 'iso_ujian'}];
      const L: LabelDunia[] = {
        iso_syukur: [{x: 30, y: 90, z: 40, isi: 'DAPAT NIKMAT', mulai: 6, tinggi: 200}, {x: 30, y: 90, z: 40, isi: 'BERSYUKUR', jenis: 'naik', mulai: fr(0.4), tinggi: 290}],
        iso_ujian: [{x: 30, y: 90, z: 40, isi: 'DITIMPA KESUSAHAN', jenis: 'turun', mulai: 6, tinggi: 200}, {x: 30, y: 90, z: 40, isi: 'BERSABAR', jenis: 'naik', mulai: fr(0.4), tinggi: 290}],
        iso_semua_baik: [{x: -130, y: 90, z: 40, isi: 'SYUKUR', jenis: 'naik', mulai: 6, tinggi: 190}, {x: 150, y: 90, z: 40, isi: 'SABAR', jenis: 'naik', mulai: 12, tinggi: 190}, {x: 10, y: 90, z: 40, isi: 'SEMUANYA BAIK BAGINYA', jenis: 'emas', mulai: fr(0.45), tinggi: 330}],
      }[k] as LabelDunia[];
      return <Kota durasi={durasi} waktu={k === 'iso_ujian' ? 'merah' : 'siang'} kam={[[0, 0, 0, 1.75, 0.25], [1, 0, 0, 2.05, 0.32]]} tanpaUtama
        pulau={{...PASIR, w: 620, d: 540, lantai: k === 'iso_ujian' ? '#D9BF8C' : '#DCCB94'}}
        benda={k === 'iso_ujian' ? kering : hijau} pohonD={k === 'iso_ujian' ? [[260, -180]] : [[260, -180], [-270, 180]]}
        figur={fig} cahayaDoa={fig.map((f): Titik => [f.x, f.y])} label={L} />;
    }
    default:
      return null;
  }
};

// peta latar lama -> latar isometrik untuk uji video 45
// Tiga orang di gua (video 47): satu warna baju, satu sorban, jenggot hitam, sama di semua adegan.
const TIGA_47: Figur[] = [
  {x: 0, y: 0, warna: '#3F6A6A', gaya: 'sorban', kain: '#EDE3D0', jenggot: true}, // orang pertama: berbakti
  {x: 0, y: 0, warna: '#6B5A3A', gaya: 'sorban', kain: '#C9B48A', jenggot: true}, // orang kedua: menjaga diri
  {x: 0, y: 0, warna: '#5A4A7A', gaya: 'sorban', kain: '#D8CDB8', jenggot: true}, // orang ketiga: amanah
];
const PASIR_GUA = {w: 700, d: 600, lantai: '#C9B08A', sisi: '#8A7458', gunung: true};
const DALAM_GUA = {w: 560, d: 480, lantai: '#9A8A74', sisi: '#6E5E4A', gunung: true};
export const PETA_ISO_47: Record<string, string> = {
  gua_tertutup: 'iso47_gua_tertutup', gua_doa: 'iso47_doa', gua_berangkat: 'iso47_berangkat', gua_batu_jatuh: 'iso47_batu_jatuh',
  susu_orangtua: 'iso47_susu', orangtua_tidur: 'iso47_tidur', tunggu_fajar: 'iso47_fajar', gua_celah1: 'iso47_celah1',
  sepupu_takwa: 'iso47_sepupu', tinggal_emas: 'iso47_emas', gua_celah2: 'iso47_celah2', upah_tertinggal: 'iso47_upah',
  ternak_banyak: 'iso47_ternak', gua_terbuka: 'iso47_terbuka', keluarga_senja: 'iso47_tiga', f_niat: 'iso47_doa_terang',
};
// nomor urut hadist.json (0 = video 1): video 47 = index 46
export const petaIso = (index: number): Record<string, string> => (index === 46 ? PETA_ISO_47 : PETA_ISO_45);
export const PETA_ISO_45: Record<string, string> = {
  f_langkah: 'iso_langkah', f_niat: 'iso_niat', f_shaf: 'iso_jamaah', wudhu_tokoh: 'iso_wudhu',
  f_tangga: 'iso_derajat', f_buku: 'iso_hapus', menunggu_shalat: 'iso_menunggu', f_lentera: 'iso_doa',
  f_pintu: 'iso_pintu', f_timbangan: 'iso_rute', f_jam: 'iso_jam',
};
