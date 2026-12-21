// Adegan khusus Bab Ikhlas & Niat, Riyadus Shalihin no. 6-10 (video 41-45).
// Semua tokoh tanpa wajah; Rasulullah ﷺ tidak digambar (hanya cahaya).
import React from 'react';
import {Easing, interpolate, spring, useCurrentFrame} from 'remotion';
import {SERIF_FONT, TEXT_FONT} from './fonts';
import {
  AlasGelap, Cahaya, H, HatiTerbang, HORIZON, Langit, Lentera, MasjidSederhana, Matahari, Pancuran, Partikel, PohonKurma, Rumah,
  Sufrah, Tanah, Tokoh, TokohDuduk, W,
} from './ilustrasi';

// Variasi gerak kamera untuk latar 2D, dipilih lewat akhiran nama latar (mis. "lembah@dekat")
export const Gerak2DCtx = React.createContext<string | undefined>(undefined);
export const gerak2D = (gaya: string | undefined, f: number, durasi: number) => {
  const u = Easing.inOut(Easing.cubic)(Math.min(1, f / Math.max(1, durasi)));
  switch (gaya) {
    case 'dekat': return {x: 0, y: -60 * u, z: 1.1 + 0.35 * u, r: 0};
    case 'dolly': return {x: 0, y: -20 * u, z: 1 + 0.35 * u, r: 0};
    case 'samping': return {x: -120 + 240 * u, y: 0, z: 1.25, r: 0};
    case 'geser': return {x: 120 - 240 * u, y: 0, z: 1.25, r: 0};
    case 'rendah': return {x: 0, y: 90 - 180 * u, z: 1.25, r: 0};
    case 'orbit': return {x: 70 - 140 * u, y: 0, z: 1.22 + 0.05 * u, r: -2 + 4 * u};
    case 'mundur': return {x: 0, y: 0, z: 1.4 - 0.32 * u, r: 0};
    default: return {x: 0, y: 0, z: 1, r: 0};
  }
};
export const Kamera: React.FC<{durasi: number; children: React.ReactNode; dari?: number; ke?: number}> = ({durasi, children, dari = 1.06, ke = 1}) => {
  const f = useCurrentFrame();
  const g = gerak2D(React.useContext(Gerak2DCtx), f, durasi);
  const z = interpolate(f, [0, durasi], [dari, ke], {easing: Easing.inOut(Easing.quad)}) * g.z;
  const geser = interpolate(f, [0, durasi], [-14, 14]) + g.x;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} style={{position: 'absolute'}}>
      <g transform={`translate(${540 + geser} ${1050 + g.y}) rotate(${g.r}) scale(${z}) translate(-540 -1050)`}>{children}</g>
    </svg>
  );
};

export const klem = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const Y0 = HORIZON + 150; // telapak kaki Tokoh
const dada = (tinggi: number) => Y0 - tinggi * 0.58;
const kepala = (tinggi: number) => Y0 - tinggi * 0.95;

export const AYAH = {warna: '#5C4434', kainKepala: '#EDE3D0', tinggi: 370};
export const IBU = {warna: '#7A4A5A', kainKepala: '#EADFD2', tinggi: 330};
export const ANAK = {warna: '#8A6A4A', kainKepala: '#F0E6D4', tinggi: 230};
export const ORANG = [
  {warna: '#3F6A6A', kainKepala: '#D8CDB8', tinggi: 360},
  {warna: '#6B5A3A', kainKepala: '#E4D7BC', tinggi: 330},
  {warna: '#5A4A7A', kainKepala: '#E2DACB', tinggi: 380},
];

/* ---------------- unsur kecil ---------------- */

const JALUR_HATI = 'M 0 22 C -46 -10 -40 -60 0 -34 C 40 -60 46 -10 0 22 Z';

// Hati bercahaya di dada (niat). kuat 0..1
export const HatiCahaya: React.FC<{x: number; y: number; kuat?: number; warna?: string; skala?: number}> = ({x, y, kuat = 1, warna = '#F6C35C', skala = 1}) => {
  const f = useCurrentFrame();
  const d = 1 + Math.sin(f / 8) * 0.08;
  return (
    <g transform={`translate(${x} ${y}) scale(${skala * d})`} opacity={kuat}>
      <circle cx={0} cy={-8} r={90} fill={warna} opacity={0.22} />
      <circle cx={0} cy={-8} r={55} fill={warna} opacity={0.3} />
      <path d={JALUR_HATI} fill={warna} transform="scale(0.55)" />
    </g>
  );
};

const Pedang: React.FC<{x: number; y: number; rot?: number; skala?: number}> = ({x, y, rot = 0, skala = 1}) => (
  <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${skala})`}>
    <path d="M -7 0 L -7 -190 L 0 -215 L 7 -190 L 7 0 Z" fill="#CFD3DA" />
    <path d="M 0 -205 L 0 -10" stroke="#9EA4AE" strokeWidth={2} />
    <rect x={-30} y={-6} width={60} height={12} rx={5} fill="#8A6A3A" />
    <rect x={-6} y={6} width={12} height={40} rx={4} fill="#5A3E22" />
  </g>
);

const Perisai: React.FC<{x: number; y: number; skala?: number}> = ({x, y, skala = 1}) => (
  <g transform={`translate(${x} ${y}) scale(${skala})`}>
    <circle r={46} fill="#8A6A3A" />
    <circle r={36} fill="#A9834B" />
    <circle r={10} fill="#D9B26A" />
  </g>
);

export const Peti: React.FC<{x: number; y: number; skala?: number}> = ({x, y, skala = 1}) => {
  const f = useCurrentFrame();
  return (
    <g transform={`translate(${x} ${y}) scale(${skala})`}>
      <circle cx={0} cy={-70} r={120} fill="#FFD98A" opacity={0.12 + Math.sin(f / 10) * 0.04} />
      <rect x={-110} y={-80} width={220} height={110} rx={10} fill="#6E4B2E" />
      <path d="M -110 -80 Q 0 -150 110 -80 Z" fill="#7E5836" />
      {[-80, -40, 0, 40, 80].map((cx, i) => (
        <ellipse key={i} cx={cx} cy={-92 - (i % 2) * 10} rx={22} ry={8} fill="#E8C66A" />
      ))}
      <rect x={-110} y={-30} width={220} height={10} fill="#C9A15A" />
      <rect x={-14} y={-50} width={28} height={34} rx={4} fill="#D9B26A" />
    </g>
  );
};

// Bintik cahaya yang naik pelan (pahala / doa)
export const Kilau: React.FC<{x: number; y: number; lebar?: number; jumlah?: number; warna?: string; turun?: boolean}> = ({x, y, lebar = 200, jumlah = 10, warna = '#FFE7A3', turun}) => {
  const f = useCurrentFrame();
  return (
    <g>
      {Array.from({length: jumlah}).map((_, i) => {
        const t = ((f + i * 23) % 120) / 120;
        const px = x + (((i * 73) % 100) / 100 - 0.5) * lebar + Math.sin(t * 6 + i) * 12;
        const py = turun ? y + t * 380 : y - t * 380;
        return <circle key={i} cx={px} cy={py} r={3 + (i % 3) * 2} fill={warna} opacity={Math.sin(t * Math.PI) * 0.85} />;
      })}
    </g>
  );
};

// Kamar siang (Makkah): dinding tanah liat, jendela, pintu terbuka di kiri
export const KamarSiang: React.FC<{pintu?: boolean; children?: React.ReactNode}> = ({pintu = true, children}) => (
  <g>
    <rect x={-100} y={-100} width={W + 200} height={H + 200} fill="#C9A777" />
    <rect x={-100} y={-100} width={W + 200} height={700} fill="#B8956A" opacity={0.5} />
    <path d="M 620 860 V 640 A 120 120 0 0 1 860 640 V 860 Z" fill="#9FD0E8" stroke="#8E6A4A" strokeWidth={14} />
    <path d="M 740 860 V 520 M 620 720 H 860" stroke="#8E6A4A" strokeWidth={8} />
    {pintu && <path d="M 30 1150 V 700 A 110 110 0 0 1 250 700 V 1150 Z" fill="#F7E7C0" stroke="#7A5634" strokeWidth={16} />}
    <rect x={-100} y={1150} width={W + 200} height={900} fill="#8E6A4A" />
    {children}
  </g>
);

// Orang sakit berbaring (tanpa wajah), selimut naik-turun
export const Berbaring: React.FC<{x: number; y: number}> = ({x, y}) => {
  const f = useCurrentFrame();
  const napas = Math.sin(f / 18) * 4;
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x={-260} y={-20} width={520} height={60} rx={20} fill="#D9CBB0" />
      <rect x={-260} y={-34} width={120} height={30} rx={14} fill="#EFE6D4" />
      <circle cx={-195} cy={-58} r={36} fill="#E9D3B4" />
      <path d="M -235 -58 A 40 42 0 0 1 -155 -58 L -150 -24 L -240 -24 Z" fill="#EDE3D0" />
      <path d={`M -150 -20 Q -60 ${-70 - napas} 60 ${-58 - napas} Q 180 -50 240 -18 L 240 10 L -150 10 Z`} fill="#5C7A8A" />
      <path d={`M -150 -20 Q -60 ${-70 - napas} 60 ${-58 - napas}`} fill="none" stroke="#7E9AAA" strokeWidth={8} />
    </g>
  );
};

/* ---------------- 41 · Sa'd bin Abi Waqqash (no. 6) ---------------- */

// Sakit parah; harta di sudut kamar. cahaya = Nabi ﷺ datang menjenguk
const SakitBerbaring: React.FC<{durasi: number; cahaya?: boolean; putri?: boolean}> = ({durasi, cahaya, putri}) => (
  <Kamera durasi={durasi}>
    <KamarSiang>
      <Peti x={890} y={1170} skala={1.1} />
      <g transform="translate(470 1250) scale(1.35)"><Berbaring x={0} y={0} /></g>
      {putri && <Tokoh x={700} {...ANAK} tinggi={280} balik menunduk gaya="kerudung" />}
      {cahaya && <Cahaya mulai={8} />}
      {cahaya && <path d="M 30 1150 L 250 1150 L 520 1420 L -100 1420 Z" fill="#FFF3CF" opacity={0.35} />}
    </KamarSiang>
    <AlasGelap />
  </Kamera>
);

// Harta dibagi: 2/3 -> 1/2 -> 1/3 (lingkaran koin, bagian yang disedekahkan menyala)
const BagiHarta: React.FC<{durasi: number}> = ({durasi}) => {
  const f = useCurrentFrame();
  const d = durasi;
  const sudut = interpolate(f, [0, d * 0.3, d * 0.38, d * 0.62, d * 0.7, d], [240, 240, 180, 180, 120, 120], klem);
  const cx = 540;
  const cy = 1030;
  const r = 250;
  const a = (sudut * Math.PI) / 180;
  const ex = cx + r * Math.sin(a);
  const ey = cy - r * Math.cos(a);
  const busur = `M ${cx} ${cy} L ${cx} ${cy - r} A ${r} ${r} 0 ${sudut > 180 ? 1 : 0} 1 ${ex} ${ey} Z`;
  const akhir = sudut <= 125;
  return (
    <Kamera durasi={durasi} dari={1.04}>
      <rect x={-100} y={-100} width={W + 200} height={H + 200} fill="#3A2A20" />
      <rect x={-100} y={1250} width={W + 200} height={900} fill="#2B1F18" />
      <circle cx={cx} cy={cy} r={r + 40} fill="#FFD98A" opacity={0.08} />
      <circle cx={cx} cy={cy} r={r} fill="#8E8E92" />
      {Array.from({length: 36}).map((_, i) => {
        const t = (i * 137.5 * Math.PI) / 180;
        const rr = Math.sqrt((i + 0.5) / 36) * (r - 30);
        return <ellipse key={i} cx={cx + rr * Math.cos(t)} cy={cy + rr * Math.sin(t)} rx={20} ry={20} fill="#B9B9C0" stroke="#9A9AA2" strokeWidth={3} />;
      })}
      <path d={busur} fill={akhir ? '#F2C46D' : '#C0525E'} opacity={0.78} />
      {[0, 120, 240].map((g) => (
        <path key={g} d={`M ${cx} ${cy} L ${cx + r * Math.sin((g * Math.PI) / 180)} ${cy - r * Math.cos((g * Math.PI) / 180)}`} stroke="#3A2A20" strokeWidth={6} opacity={0.6} />
      ))}
      <circle cx={cx} cy={cy} r={r} fill="none" stroke="#D9B26A" strokeWidth={8} />
      <AlasGelap />
    </Kamera>
  );
};

// Suapan untuk istri: makanan berpindah dari tangan suami ke istri, kilau pahala naik
const Suapan: React.FC<{durasi: number}> = ({durasi}) => {
  const f = useCurrentFrame();
  const siklus = 70;
  const t = ((f % siklus) / siklus);
  const gerak = interpolate(t, [0.1, 0.55], [0, 1], klem);
  const mx = 440 + gerak * 190;
  const my = 1120 - Math.sin(gerak * Math.PI) * 80;
  return (
    <Kamera durasi={durasi} dari={1.08}>
      <rect x={-100} y={-100} width={W + 200} height={H + 200} fill="#3B2C2A" />
      <path d="M 400 960 V 720 A 140 140 0 0 1 680 720 V 960 Z" fill="#1F2645" stroke="#5A4A5E" strokeWidth={14} />
      <circle cx={600} cy={740} r={34} fill="#F4E6B8" />
      <rect x={-100} y={1110} width={W + 200} height={900} fill="#4A3530" />
      <Lentera x={160} y={860} />
      <Sufrah x={540} y={1330} skala={0.75} />
      <TokohDuduk x={340} y={1290} skala={1.4} warna={AYAH.warna} kainKepala={AYAH.kainKepala} />
      <TokohDuduk x={740} y={1290} skala={1.4} warna={IBU.warna} kainKepala={IBU.kainKepala} balik gaya="kerudung" />
      <g opacity={t < 0.62 ? 1 : 0}>
        <circle cx={mx} cy={my} r={34} fill="#FFE7A3" opacity={0.35} />
        <ellipse cx={mx} cy={my} rx={22} ry={15} fill="#D9A55E" />
        <ellipse cx={mx} cy={my - 4} rx={14} ry={8} fill="#E8BE7A" />
      </g>
      <Kilau x={540} y={1150} lebar={420} jumlah={12} />
      <AlasGelap />
    </Kamera>
  );
};

// Keluarga di depan rumah saat senja: nafkah keluarga pun berpahala
const KeluargaSenja: React.FC<{durasi: number}> = ({durasi}) => (
  <Kamera durasi={durasi}>
    <Langit suasana="senja" />
    <Matahari />
    <Tanah suasana="senja" />
    <PohonKurma x={130} tinggi={400} />
    <Rumah x={600} w={330} h={330} warna="#B98449" />
    <rect x={700} y={HORIZON - 230} width={70} height={80} rx={8} fill="#FFD98A" opacity={0.9} />
    <Tokoh x={330} {...AYAH} />
    <Tokoh x={470} {...IBU} balik gaya="kerudung" />
    <Tokoh x={600} {...ANAK} balik />
    <HatiTerbang x={470} y={1000} mulai={15} />
    <Partikel suasana="senja" />
    <AlasGelap />
  </Kamera>
);

/* ---------------- 42 · Allah melihat hati & amal (no. 7) ---------------- */

const Cermin: React.FC<{durasi: number; hati?: boolean}> = ({durasi, hati}) => {
  const f = useCurrentFrame();
  const kuat = hati ? interpolate(f, [10, 50], [0, 1], klem) : 0;
  const tinggi = 360;
  return (
    <Kamera durasi={durasi}>
      <rect x={-100} y={-100} width={W + 200} height={H + 200} fill="#D2B48A" />
      <rect x={-100} y={1150} width={W + 200} height={900} fill="#8E6A4A" />
      {/* cermin berdiri */}
      <rect x={600} y={620} width={300} height={560} rx={150} fill="#6E4B2E" />
      <rect x={622} y={642} width={256} height={516} rx={128} fill="#BFD9E3" />
      <g opacity={0.55 * (1 - kuat * 0.7)} clipPath="url(#kacaCermin)">
        <defs>
          <clipPath id="kacaCermin">
            <rect x={622} y={642} width={256} height={516} rx={128} />
          </clipPath>
        </defs>
        <g transform="translate(750 -40) scale(0.92) translate(-750 0)">
          <Tokoh x={760} warna={ORANG[0].warna} kainKepala={ORANG[0].kainKepala} tinggi={tinggi} balik gerak="angkat" />
        </g>
      </g>
      <path d="M 650 700 L 700 660 M 650 760 L 760 670" stroke="#fff" strokeWidth={8} opacity={0.5} />
      <Tokoh x={400} warna={ORANG[0].warna} kainKepala={ORANG[0].kainKepala} tinggi={tinggi} gerak="angkat" />
      {!hati && <Kilau x={400} y={1150} lebar={200} jumlah={6} warna="#FFFFFF" />}
      {hati && <HatiCahaya x={400} y={dada(tinggi)} kuat={kuat} />}
      <AlasGelap />
    </Kamera>
  );
};

// Tiga orang berbeda tubuh & rupa; yang dinilai adalah hati yang menyala
const TigaRupa: React.FC<{durasi: number}> = ({durasi}) => {
  const f = useCurrentFrame();
  const redup = interpolate(f, [0, 40], [0, 0.35], klem);
  const xs = [270, 540, 810];
  const rupa = [
    {warna: '#3F6A6A', kainKepala: '#D8CDB8', tinggi: 400},
    {warna: '#8A5A3A', kainKepala: '#EADFD2', tinggi: 300},
    {warna: '#5A4A7A', kainKepala: '#F3E3B0', tinggi: 350},
  ];
  return (
    <Kamera durasi={durasi}>
      <Langit suasana="pagi" />
      <Tanah suasana="pagi" />
      <Rumah x={60} w={260} h={260} />
      <Rumah x={760} w={260} h={300} warna="#B98449" />
      {rupa.map((o, i) => (
        <g key={i}>
          <g opacity={1 - redup}>
            <Tokoh x={xs[i]} {...o} balik={i === 2} />
          </g>
          <HatiCahaya x={xs[i]} y={dada(o.tinggi)} kuat={interpolate(f, [30 + i * 15, 60 + i * 15], [0, 1], klem)} skala={0.85} />
        </g>
      ))}
      <AlasGelap />
    </Kamera>
  );
};

// Amal: memberi minum orang yang duduk kelelahan
const AmalKecil: React.FC<{durasi: number}> = ({durasi}) => {
  const f = useCurrentFrame();
  const g = interpolate(f, [25, 60], [0, 1], klem);
  const t = ORANG[1].tinggi;
  return (
    <Kamera durasi={durasi}>
      <Langit suasana="siang" />
      <Tanah suasana="siang" />
      <PohonKurma x={860} tinggi={380} skala={-1} />
      <Rumah x={60} w={240} h={250} />
      <Tokoh x={380} {...ORANG[1]} gerak="angkat" masukDari={180} />
      <TokohDuduk x={680} y={Y0 + 10} warna="#6E6E6E" kainKepala="#E4D7BC" balik menunduk />
      {/* gelas air berpindah */}
      <g transform={`translate(${440 + g * 170} ${dada(t) - 10 + g * 60 - Math.sin(g * Math.PI) * 40})`}>
        <path d="M -16 -26 L -12 22 Q 0 28 12 22 L 16 -26 Z" fill="#DDEFF5" opacity={0.9} />
        <path d="M -14 -4 L -12 22 Q 0 28 12 22 L 14 -4 Z" fill="#8CCBE0" />
      </g>
      {g >= 1 && <HatiCahaya x={380} y={dada(t)} kuat={interpolate(f, [60, 85], [0, 1], klem)} skala={0.8} />}
      <AlasGelap />
    </Kamera>
  );
};

// Hati besar bercahaya di atas kota (pelajaran)
const HatiBesar: React.FC<{durasi: number}> = ({durasi}) => (
  <Kamera durasi={durasi}>
    <Langit suasana="pagi" />
    <Tanah suasana="pagi" />
    <Rumah x={80} w={230} h={240} />
    <Rumah x={320} w={190} h={300} warna="#B98449" />
    <Rumah x={720} w={260} h={260} warna="#C08E55" />
    <HatiCahaya x={540} y={1000} skala={2.2} />
    <Kilau x={540} y={1100} lebar={500} jumlah={14} />
    <AlasGelap />
  </Kamera>
);

/* ---------------- 43 · Berperang karena apa? (no. 8) ---------------- */

const xTiga = [270, 540, 810];

// Tiga orang berangkat (berjalan masuk bergantian, membawa perisai)
const TigaBerangkat: React.FC<{durasi: number}> = ({durasi}) => (
  <Kamera durasi={durasi} dari={1.1}>
    <Langit suasana="pagi" />
    <Matahari />
    <Tanah suasana="pagi" />
    <PohonKurma x={980} tinggi={330} skala={-1} />
    {ORANG.map((o, i) => (
      <g key={i}>
        <Tokoh x={xTiga[i]} {...o} masukDari={xTiga[i] - 420 - i * 120} />
      </g>
    ))}
    <Partikel suasana="pagi" />
    <AlasGelap />
  </Kamera>
);

// Tiga orang dengan niat masing-masing (ikon di atas kepala)
const IkonNiat: React.FC<{jenis: number; x: number; y: number; muncul: number}> = ({jenis, x, y, muncul}) => {
  const f = useCurrentFrame();
  const s = interpolate(f, [muncul, muncul + 12], [0, 1], {...klem, easing: Easing.out(Easing.back(2))});
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <circle r={62} fill="#FBF3E2" opacity={0.95} />
      {jenis === 0 && <Perisai x={0} y={0} skala={0.9} />}
      {jenis === 1 && (
        <g>
          <rect x={-26} y={-40} width={6} height={80} fill="#5A3E22" />
          <path d="M -20 -40 L 34 -28 L -20 -10 Z" fill="#B8473A" />
        </g>
      )}
      {jenis === 2 && (
        <g>
          <path d="M -40 0 Q 0 -36 40 0 Q 0 36 -40 0 Z" fill="#fff" stroke="#3A2A20" strokeWidth={5} />
          <circle r={14} fill="#3A2A20" />
        </g>
      )}
    </g>
  );
};

const TigaNiat: React.FC<{durasi: number; tanya?: boolean}> = ({durasi, tanya}) => {
  const f = useCurrentFrame();
  return (
    <Kamera durasi={durasi}>
      <Langit suasana="siang" />
      <Tanah suasana="siang" />
      {ORANG.map((o, i) => (
        <g key={i}>
          <Tokoh x={xTiga[i]} {...o} balik={i === 2} />
          <Perisai x={xTiga[i] + (i === 2 ? -55 : 55)} y={dada(o.tinggi) + 40} skala={0.8} />
          <IkonNiat jenis={i} x={xTiga[i]} y={kepala(o.tinggi) - 110} muncul={tanya ? 0 : Math.round(durasi * 0.08 + i * durasi * 0.27)} />
        </g>
      ))}
      {tanya && (
        <text x={540} y={760} textAnchor="middle" fontSize={200} fontWeight={700} fill="#F2C46D" opacity={interpolate(f, [5, 20], [0, 1], klem)}>?</text>
      )}
      <AlasGelap />
    </Kamera>
  );
};

// Tiga berdiri; dua meredup, satu disinari dari langit (karena Allah)
const TigaSatu: React.FC<{durasi: number}> = ({durasi}) => {
  const f = useCurrentFrame();
  const r = interpolate(f, [10, 50], [0, 0.45], klem);
  return (
    <Kamera durasi={durasi}>
      <Langit suasana="senja" />
      <Tanah suasana="senja" />
      <path d={`M 470 -100 L 610 -100 L 680 ${Y0} L 400 ${Y0} Z`} fill="#FFF1C9" opacity={interpolate(f, [10, 50], [0, 0.35], klem)} />
      {ORANG.map((o, i) => (
        <g key={i}>
          <g opacity={i !== 1 ? 1 - r : 1}>
            <Tokoh x={xTiga[i]} {...o} balik={i === 2} menunduk={i !== 1} />
          </g>
        </g>
      ))}
      <HatiCahaya x={540} y={dada(ORANG[1].tinggi)} kuat={interpolate(f, [25, 55], [0, 1], klem)} skala={0.8} />
      <AlasGelap />
    </Kamera>
  );
};

// Satu orang, cahaya naik tinggi ke langit: agar kalimat Allah paling tinggi
const KalimatTinggi: React.FC<{durasi: number}> = ({durasi}) => {
  const f = useCurrentFrame();
  const naik = interpolate(f, [0, durasi], [0, 1]);
  return (
    <Kamera durasi={durasi}>
      <Langit suasana="senja" />
      <Tanah suasana="senja" />
      <path d={`M 540 ${Y0 - 300} L 420 -100 L 660 -100 Z`} fill="#FFF1C9" opacity={0.25} />
      {[0, 1, 2, 3].map((i) => {
        const t = ((naik * 3 + i / 4) % 1);
        return <circle key={i} cx={540} cy={Y0 - 300 - t * 1100} r={18 - t * 10} fill="#FFE7A3" opacity={1 - t} />;
      })}
      <Tokoh x={540} {...ORANG[1]} />
      <HatiCahaya x={540} y={dada(ORANG[1].tinggi)} skala={0.8} />
      <AlasGelap />
    </Kamera>
  );
};

/* ---------------- 44 · Dua muslim berhadapan dengan pedang (no. 9) ---------------- */

const DuaPedang: React.FC<{durasi: number; malam?: boolean; niat?: boolean; damai?: boolean}> = ({durasi, malam, niat, damai}) => {
  const f = useCurrentFrame();
  const gemetar = Math.sin(f / 3) * (damai ? 0 : 3);
  const kiri = ORANG[0];
  const kanan = ORANG[2];
  return (
    <Kamera durasi={durasi} dari={1.08}>
      <Langit suasana={damai ? 'pagi' : malam ? 'malam' : 'senja'} />
      <Tanah suasana={damai ? 'pagi' : malam ? 'malam' : 'senja'} />
      {!damai && <rect x={-100} y={-100} width={W + 200} height={H + 200} fill="#7A1E1E" opacity={malam ? 0.12 : 0.18} />}
      <Tokoh x={330} {...kiri} gerak={damai ? 'angkat' : 'diam'} />
      <Tokoh x={750} {...kanan} balik gerak={damai ? 'angkat' : 'diam'} />
      {damai ? (
        <>
          <Pedang x={250} y={Y0 + 20} rot={-84} skala={0.9} />
          <Pedang x={850} y={Y0 + 30} rot={86} skala={0.9} />
          <HatiTerbang x={540} y={1000} mulai={10} />
        </>
      ) : (
        <>
          <Pedang x={400} y={dada(kiri.tinggi) + 20} rot={38 + gemetar} />
          <Pedang x={680} y={dada(kanan.tinggi) + 20} rot={-38 - gemetar} />
        </>
      )}
      {niat && <HatiCahaya x={750} y={dada(kanan.tinggi)} warna="#D24A4A" kuat={interpolate(f, [10, 40], [0, 1], klem)} skala={0.85} />}
      {!damai && <Partikel suasana={malam ? 'malam' : 'senja'} />}
      <AlasGelap />
    </Kamera>
  );
};

/* ---------------- 45 · Langkah ke masjid (no. 10) ---------------- */

const Jejak: React.FC<{x: number; y: number; muncul: number; kiri?: boolean; dosa?: boolean}> = ({x, y, muncul, kiri, dosa}) => {
  const f = useCurrentFrame();
  const t = f - muncul;
  if (t < 0) return null;
  const naik = interpolate(t, [0, 40], [0, 1], klem);
  return (
    <g>
      <ellipse cx={x} cy={y + (kiri ? -14 : 14)} rx={22} ry={10} fill="#F2C46D" opacity={0.85} />
      <circle cx={x} cy={y - 30 - naik * 140} r={7} fill="#FFE7A3" opacity={1 - naik} />
      {dosa && <circle cx={x + 26} cy={y - 10 + naik * 30} r={8} fill="#2A2220" opacity={0.8 * (1 - naik)} />}
    </g>
  );
};

// Berjalan ke masjid; tiap langkah menyala (derajat naik, kesalahan luruh)
const LangkahMasjid: React.FC<{durasi: number; dekat?: boolean}> = ({durasi, dekat}) => {
  const f = useCurrentFrame();
  const x = interpolate(f, [0, durasi], [120, 760]);
  const bob = Math.abs(Math.sin(f / 5)) * 8;
  const tinggi = ORANG[0].tinggi;
  const jejak = Array.from({length: 24}, (_, i) => ({x: 120 + i * 30, muncul: ((120 + i * 30 - 120) / 640) * durasi}));
  return (
    <Kamera durasi={durasi}>
      <Langit suasana="pagi" />
      <Tanah suasana="pagi" />
      <g transform={`translate(500 ${dekat ? -40 : 0}) scale(0.55) translate(-540 ${HORIZON * 0.8})`}>
        <MasjidSederhana />
      </g>
      <PohonKurma x={110} tinggi={380} />
      {jejak.map((j, i) => (
        <Jejak key={i} x={j.x} y={Y0 + 40} muncul={j.muncul} kiri={i % 2 === 0} dosa={dekat} />
      ))}
      <g transform={`translate(${x - 540} ${-bob})`}>
        <Tokoh x={540} {...ORANG[0]} tinggi={tinggi} />
      </g>
      <AlasGelap />
    </Kamera>
  );
};

// Tangga derajat: 20+ anak tangga, cahaya naik ke atas
const TanggaDerajat: React.FC<{durasi: number}> = ({durasi}) => {
  const f = useCurrentFrame();
  const n = 22;
  const naik = interpolate(f, [10, durasi - 10], [0, n - 1], klem);
  return (
    <Kamera durasi={durasi}>
      <Langit suasana="pagi" />
      <Tanah suasana="pagi" />
      {Array.from({length: n}).map((_, i) => {
        const x = 150 + i * 36;
        const y = Y0 - i * 34;
        const nyala = i <= naik;
        return <rect key={i} x={x} y={y} width={40} height={Y0 + 40 - y} fill={nyala ? '#E8C66A' : '#C9A777'} opacity={nyala ? 1 : 0.75} />;
      })}
      <circle cx={170 + naik * 36} cy={Y0 - naik * 34 - 30} r={34} fill="#FFF1C9" opacity={0.9} />
      <circle cx={170 + naik * 36} cy={Y0 - naik * 34 - 30} r={70} fill="#FFE7A3" opacity={0.3} />
      <AlasGelap />
    </Kamera>
  );
};

// Berwudhu dengan baik sebelum ke masjid
const WudhuTokoh: React.FC<{durasi: number}> = ({durasi}) => (
  <Kamera durasi={durasi}>
    <Langit suasana="pagi" />
    <Tanah suasana="pagi" />
    <rect x={-100} y={HORIZON - 380} width={W + 200} height={380} fill="#B88D5C" />
    <rect x={180} y={HORIZON - 120} width={720} height={60} rx={10} fill="#9A9A9A" />
    <Pancuran x={300} y={HORIZON - 120} jumlah={5} />
    <Tokoh x={430} {...ORANG[0]} menunduk gerak="angkat" />
    <Kilau x={430} y={1050} lebar={160} jumlah={6} warna="#BFE6F5" />
    <AlasGelap />
  </Kamera>
);

// Duduk menunggu shalat; cahaya turun lembut (malaikat mendoakan, tidak digambar)
const MenungguShalat: React.FC<{durasi: number}> = ({durasi}) => (
  <Kamera durasi={durasi}>
    <rect x={-100} y={-100} width={W + 200} height={H + 200} fill="#D9BC8C" />
    <MasjidSederhana />
    <rect x={-100} y={HORIZON + 40} width={W + 200} height={900} fill="#8E6A4A" />
    <g transform={`translate(540 ${HORIZON + 230}) skewX(-6)`}>
      <rect x={-120} y={-80} width={240} height={150} rx={8} fill="#2F5D3A" />
      <rect x={-100} y={-62} width={200} height={114} rx={6} fill="none" stroke="#D9B26A" strokeWidth={5} />
    </g>
    <TokohDuduk x={540} y={HORIZON + 230} warna={ORANG[0].warna} kainKepala={ORANG[0].kainKepala} menunduk />
    <Kilau x={540} y={300} lebar={600} jumlah={22} turun />
    <AlasGelap />
  </Kamera>
);


/* ---------------- pola animasi "ikon per kalimat" (no. 10), suasana gaya lama ---------------- */

export const Lapis: React.FC<{children: React.ReactNode}> = ({children}) => (
  <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} style={{position: 'absolute'}}>{children}</svg>
);

// Kotak angka penghitung (warna & huruf gaya lama)
export const Penghitung: React.FC<{x: number; y: number; label: string; nilai: string; mulai?: number}> = ({x, y, label, nilai, mulai = 6}) => {
  const f = useCurrentFrame();
  const p = spring({frame: f - mulai, fps: 30, config: {damping: 13}});
  return (
    <g transform={`translate(${x} ${y}) scale(${p})`}>
      <rect x={-160} y={-92} width={320} height={184} rx={26} fill="#1E1710" opacity={0.85} />
      <rect x={-160} y={-92} width={320} height={184} rx={26} fill="none" stroke="#F2C46D" strokeWidth={5} />
      <text x={0} y={-48} textAnchor="middle" fontFamily={TEXT_FONT} fontWeight={600} fontSize={24} letterSpacing={3} fill="#FBF3E2" opacity={0.8}>{label}</text>
      <text x={0} y={58} textAnchor="middle" fontFamily={SERIF_FONT} fontWeight={700} fontSize={104} fill="#FBF3E2">{nilai}</text>
    </g>
  );
};

const LenteraGantung: React.FC<{x: number; y: number; s?: number}> = ({x, y, s = 1}) => {
  const f = useCurrentFrame();
  const n = 0.85 + Math.sin(f / 5) * 0.1;
  return (
    <g transform={`translate(${x} ${y}) scale(${s}) rotate(${Math.sin(f / 25) * 3} 0 -520)`}>
      <path d="M 0 -700 V -230" stroke="#8E6A3A" strokeWidth={5} />
      <circle r={300 * n} fill="#FFD27A" opacity={0.14} />
      <circle r={180 * n} fill="#FFD27A" opacity={0.2} />
      <path d="M -40 -230 H 40 L 60 -180 H -60 Z" fill="#B88A2E" />
      <path d="M -70 -180 H 70 L 90 120 Q 0 170 -90 120 Z" fill="#D9A441" />
      <path d="M -50 -150 H 50 L 64 100 Q 0 135 -64 100 Z" fill="#FFF0B8" opacity={n} />
      <path d="M -70 -180 V 120 M 70 -180 V 120 M 0 -180 V 140" stroke="#9C7339" strokeWidth={8} />
      <path d="M -30 140 H 30 L 0 210 Z" fill="#B88A2E" />
    </g>
  );
};

export const PintuEmas: React.FC<{x: number; y: number; buka?: number}> = ({x, y, buka = 0}) => (
  <g transform={`translate(${x} ${y})`}>
    <circle cx={0} cy={-280} r={340} fill="#FFE7A3" opacity={0.16 * buka} />
    <path d="M -230 0 V -360 A 230 230 0 0 1 230 -360 V 0 Z" fill="#FFF3CF" opacity={buka} />
    <path d="M -230 0 V -360 A 230 230 0 0 1 0 -590 V 0 Z" fill="#C9973E" transform={`translate(-230 0) scale(${1 - buka * 0.75} 1) translate(230 0)`} />
    <path d="M 0 0 V -590 A 230 230 0 0 1 230 -360 V 0 Z" fill="#D9A84C" transform={`translate(230 0) scale(${1 - buka * 0.75} 1) translate(-230 0)`} />
    <path d="M -250 0 V -360 A 250 250 0 0 1 250 -360 V 0" fill="none" stroke="#8E6A3A" strokeWidth={22} />
    <rect x={-290} y={0} width={580} height={30} rx={8} fill="#8E6A3A" />
  </g>
);

export const Timbangan: React.FC<{x: number; y: number; miring?: number}> = ({x, y, miring = 0}) => {
  const piring = (isi: React.ReactNode) => (
    <g transform={`rotate(${-miring} 0 0)`}>
      <path d="M 0 0 L -90 200 M 0 0 L 90 200" stroke="#9C7339" strokeWidth={4} />
      <path d="M -120 200 Q 0 270 120 200 Z" fill="#D9A441" />
      {isi}
    </g>
  );
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x={-10} y={-360} width={20} height={420} fill="#B88A2E" />
      <path d="M -120 60 H 120 L 90 20 H -90 Z" fill="#B88A2E" />
      <g transform={`rotate(${miring} 0 -360)`}>
        <rect x={-330} y={-370} width={660} height={18} rx={9} fill="#D9A441" />
        <g transform="translate(-320 -352)">{piring([-50, 0, 50, -25, 25].map((bx, i) => <circle key={i} cx={bx} cy={i < 3 ? 188 : 160} r={26} fill="#FFF3CF" />))}</g>
        <g transform="translate(320 -352)">{piring(<circle cx={0} cy={188} r={22} fill="#3A2E28" />)}</g>
      </g>
      <circle cx={0} cy={-370} r={22} fill="#FFF3CF" />
    </g>
  );
};

export const Jam: React.FC<{x: number; y: number; r?: number}> = ({x, y, r = 190}) => {
  const f = useCurrentFrame();
  return (
    <g transform={`translate(${x} ${y}) scale(${r / 190})`}>
      <circle r={210} fill="#5A3E22" />
      <circle r={190} fill="#FBF3E2" />
      {Array.from({length: 12}).map((_, i) => (
        <rect key={i} x={-5} y={-180} width={10} height={i % 3 ? 20 : 36} fill="#5A3E22" transform={`rotate(${i * 30})`} />
      ))}
      <rect x={-7} y={-110} width={14} height={120} rx={7} fill="#3A2A20" transform={`rotate(${f * 0.5})`} />
      <rect x={-5} y={-160} width={10} height={170} rx={5} fill="#A8483A" transform={`rotate(${f * 6})`} />
      <circle r={14} fill="#3A2A20" />
    </g>
  );
};

export const Buku: React.FC<{x: number; y: number; s?: number; hapus?: number}> = ({x, y, s = 1, hapus = 0}) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <rect x={-400} y={-260} width={800} height={520} rx={26} fill="#7A2E38" />
    <path d="M -380 -240 H -10 V 240 H -380 Z" fill="#FBF3E2" />
    <path d="M 10 -240 H 380 V 240 H 10 Z" fill="#F6ECD6" />
    {Array.from({length: 7}).map((_, i) => (
      <g key={i}>
        <rect x={-340} y={-190 + i * 60} width={290} height={14} rx={7} fill="#E3B979" />
        <rect x={50} y={-190 + i * 60} width={290} height={14} rx={7} fill="#E3B979" />
      </g>
    ))}
    {[0, 1, 2].map((i) => (
      <circle key={i} cx={120 + i * 90} cy={-120 + i * 110} r={34} fill="#2A2220" opacity={interpolate(hapus, [i / 3, i / 3 + 0.3], [0.9, 0], klem)} />
    ))}
  </g>
);

// 0 · setiap langkah dihitung: jalan ke masjid + penghitung langkah
const FLangkah: React.FC<{durasi: number}> = ({durasi}) => {
  const f = useCurrentFrame();
  return (
    <>
      <LangkahMasjid durasi={durasi} />
      <Lapis>
        <Penghitung x={540} y={640} label="LANGKAH" nilai={String(Math.floor(interpolate(f, [0, durasi], [0, 24], klem)))} />
      </Lapis>
    </>
  );
};

// 1 · asal niatnya benar: hati besar menyala di atas orang yang berangkat
const FNiat: React.FC<{durasi: number}> = ({durasi}) => (
  <Kamera durasi={durasi}>
    <Langit suasana="pagi" />
    <Tanah suasana="pagi" />
    <Rumah x={60} w={230} h={250} />
    <Rumah x={790} w={230} h={280} warna="#B98449" />
    <HatiCahaya x={540} y={760} skala={2.4} />
    <Kilau x={540} y={900} lebar={420} jumlah={12} />
    <Tokoh x={540} {...ORANG[0]} />
    <Partikel suasana="pagi" />
    <AlasGelap />
  </Kamera>
);

// 2 · shalat berjamaah 20+ derajat: saf jamaah + penghitung derajat
const FShaf: React.FC<{durasi: number}> = ({durasi}) => {
  const f = useCurrentFrame();
  const n = Math.floor(interpolate(f, [5, durasi * 0.75], [1, 27], klem));
  return (
    <>
      <Kamera durasi={durasi}>
        <rect x={-100} y={-100} width={W + 200} height={H + 200} fill="#D9BC8C" />
        <MasjidSederhana />
        <rect x={-100} y={HORIZON + 40} width={W + 200} height={900} fill="#7A2E38" />
        {Array.from({length: 10}).map((_, i) => (
          <TokohDuduk key={i} x={130 + (i % 5) * 205} y={HORIZON + 190 + Math.floor(i / 5) * 150} skala={0.8 + Math.floor(i / 5) * 0.12}
            warna={['#5C4434', '#3F6A6A', '#6B5A3A', '#5A4A7A', '#7A4A4A'][i % 5]} />
        ))}
        <AlasGelap />
      </Kamera>
      <Lapis>
        <Penghitung x={540} y={640} label="DERAJAT" nilai={n >= 27 ? '20+' : String(n)} />
      </Lapis>
    </>
  );
};

// 4 · tiap langkah diangkat satu derajat (di bawah kartu sabda)
const FTangga: React.FC<{durasi: number}> = ({durasi}) => {
  const f = useCurrentFrame();
  return (
    <>
      <TanggaDerajat durasi={durasi} />
      <Lapis>
        <Penghitung x={810} y={1000} label="DERAJAT" nilai={`+${1 + Math.floor(interpolate(f, [10, durasi - 10], [0, 20.99], klem))}`} />
      </Lapis>
    </>
  );
};

// 5 · dihapus satu kesalahan: buku catatan, noda hitam hilang
const FBuku: React.FC<{durasi: number}> = ({durasi}) => {
  const f = useCurrentFrame();
  const hapus = interpolate(f, [10, durasi - 5], [0, 1], klem);
  return (
    <>
      <Kamera durasi={durasi}>
        <KamarSiang pintu={false} />
        <Lentera x={140} y={HORIZON - 300} />
        <Buku x={540} y={1210} s={0.75} hapus={hapus} />
        <Kilau x={640} y={1150} lebar={260} jumlah={8} />
        <AlasGelap />
      </Kamera>
      <Lapis>
        <Penghitung x={830} y={1000} label="KESALAHAN" nilai={`-${1 + Math.floor(hapus * 2.99)}`} />
      </Lapis>
    </>
  );
};

// 7 · "Ya Allah, rahmatilah dia, ampunilah dia": lentera besar di masjid malam
const FLentera: React.FC<{durasi: number}> = ({durasi}) => (
  <Kamera durasi={durasi}>
    <rect x={-100} y={-100} width={W + 200} height={H + 200} fill="#2A2238" />
    {[0, 1, 2].map((k) => (
      <path key={k} d={`M ${130 + k * 300} ${HORIZON} V 820 A 130 130 0 0 1 ${390 + k * 300} 820 V ${HORIZON} Z`} fill="#141A38" stroke="#5A4A5E" strokeWidth={14} />
    ))}
    <rect x={-100} y={HORIZON} width={W + 200} height={900} fill="#2B2130" />
    <LenteraGantung x={540} y={980} s={1.05} />
    <TokohDuduk x={540} y={HORIZON + 230} warna={ORANG[0].warna} kainKepala={ORANG[0].kainKepala} menunduk />
    <Kilau x={540} y={500} lebar={560} jumlah={18} turun />
    <AlasGelap />
  </Kamera>
);

// pelajaran · pintu emas, timbangan, jam (di bawah kartu pelajaran)
const FPintu: React.FC<{durasi: number}> = ({durasi}) => {
  const f = useCurrentFrame();
  return (
    <Kamera durasi={durasi}>
      <Langit suasana="malam" />
      <Tanah suasana="malam" />
      <PintuEmas x={540} y={HORIZON + 160} buka={interpolate(f, [durasi * 0.15, durasi * 0.85], [0, 1], klem)} />
      <AlasGelap />
    </Kamera>
  );
};

const FTimbangan: React.FC<{durasi: number}> = ({durasi}) => {
  const f = useCurrentFrame();
  return (
    <Kamera durasi={durasi}>
      <Langit suasana="senja" />
      <Tanah suasana="senja" />
      <Timbangan x={540} y={HORIZON + 170} miring={interpolate(f, [0, durasi * 0.7], [8, -14], {...klem, easing: Easing.out(Easing.back(1.6))})} />
      <Partikel suasana="senja" />
      <AlasGelap />
    </Kamera>
  );
};

const FJam: React.FC<{durasi: number}> = ({durasi}) => (
  <Kamera durasi={durasi}>
    <Langit suasana="senja" />
    <Tanah suasana="senja" />
    <g transform={`translate(540 ${HORIZON + 40}) scale(0.7) translate(-540 ${-HORIZON - 40})`}>
      <MasjidSederhana />
    </g>
    <Jam x={540} y={1010} r={170} />
    <TokohDuduk x={540} y={HORIZON + 230} warna={ORANG[0].warna} kainKepala={ORANG[0].kainKepala} />
    <AlasGelap />
  </Kamera>
);

/* ---------------- pemetaan nama latar ---------------- */


// ===== Peristiwa besar: pasukan berbaris di senja merah (siluet, dramatis tapi sederhana) =====
const Prajurit: React.FC<{x: number; y: number; k: number; warna: string; i: number; tombak?: boolean; perisai?: boolean}> = ({x, y, k, warna, i, tombak = true, perisai}) => {
  const f = useCurrentFrame();
  const naik = Math.abs(Math.sin(f / 9 + i * 0.7)) * 4 * k;
  return (
    <g transform={`translate(${x} ${y - naik}) scale(${k})`} fill={warna}>
      <path d="M -22 0 L -16 -88 Q 0 -100 16 -88 L 22 0 Z" />
      <circle cx={0} cy={-108} r={15} />
      <path d="M -16 -112 Q 0 -134 16 -112 Z" />
      {tombak && <rect x={20} y={-190} width={4} height={190} />}
      {tombak && <path d="M 22 -206 l 7 18 h -14 z" />}
      {perisai && <ellipse cx={-20} cy={-56} rx={16} ry={26} />}
    </g>
  );
};
const Penunggang: React.FC<{x: number; y: number; k: number; warna: string; i: number}> = ({x, y, k, warna, i}) => {
  const f = useCurrentFrame();
  const g = Math.sin(f / 7 + i) * 5;
  return (
    <g transform={`translate(${x} ${y}) scale(${k})`} fill={warna}>
      <path d={`M -70 -70 Q -60 -110 10 -106 Q 60 -104 70 -120 L 92 -150 Q 104 -146 100 -128 L 84 -96 Q 76 -70 60 -66 L 40 -64 Z`} />
      {[-58, -38, 26, 46].map((lx, j) => (
        <rect key={j} x={lx} y={-72} width={9} height={72} transform={`rotate(${(j % 2 ? 1 : -1) * g} ${lx + 4} -72)`} />
      ))}
      <path d="M -72 -84 q -26 10 -30 40 q 14 -16 30 -26 z" />
      <path d="M -18 -104 L -12 -170 Q 0 -180 12 -170 L 16 -104 Z" />
      <circle cx={0} cy={-190} r={14} />
      <path d="M -14 -194 Q 0 -214 14 -194 Z" />
      <rect x={18} y={-290} width={4} height={200} transform="rotate(12 20 -190)" />
    </g>
  );
};
const Panji: React.FC<{x: number; y: number; k: number; warna: string; kain: string; i: number}> = ({x, y, k, warna, kain, i}) => {
  const f = useCurrentFrame();
  const a = Math.sin(f / 10 + i) * 14;
  const b = Math.sin(f / 10 + i + 1.4) * 14;
  return (
    <g transform={`translate(${x} ${y}) scale(${k})`}>
      <rect x={-3} y={-300} width={6} height={300} fill={warna} />
      <path d={`M 3 -296 Q 50 ${-300 + a} 100 ${-290 + b} L 96 ${-230 + b} Q 50 ${-240 + a} 3 -236 Z`} fill={kain} />
    </g>
  );
};
export const MedanPasukan: React.FC<{durasi: number; dua?: boolean}> = ({durasi, dua}) => {
  const f = useCurrentFrame();
  const debu = (lapis: number) => ((f * (0.6 + lapis * 0.5)) % 1400) - 300;
  const hitam = '#1C0F0C';
  const baris = (y: number, k: number, warna: string, jumlah: number, geser: number, arah = 1) =>
    Array.from({length: jumlah}).map((_, j) => {
      const x = geser + j * (1300 / jumlah) + ((f * 0.5 * arah * k) % (1300 / jumlah));
      return <Prajurit key={j} x={x - 110} y={y} k={k} warna={warna} i={j + y} perisai={j % 3 === 1} />;
    });
  return (
    <Kamera durasi={durasi} dari={1.12} ke={1}>
      <defs>
        <linearGradient id="langitPerang" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2A0E14" />
          <stop offset="0.45" stopColor="#8A2A1C" />
          <stop offset="0.75" stopColor="#E0782E" />
          <stop offset="1" stopColor="#F6C35C" />
        </linearGradient>
        <radialGradient id="matahariPerang">
          <stop offset="0" stopColor="#FFF1C2" />
          <stop offset="0.35" stopColor="#FFC766" stopOpacity={0.9} />
          <stop offset="1" stopColor="#E0782E" stopOpacity={0} />
        </radialGradient>
      </defs>
      <rect x={-200} y={-200} width={W + 400} height={H + 400} fill="url(#langitPerang)" />
      {/* sinar matahari menyebar */}
      <g opacity={0.18 + Math.sin(f / 30) * 0.05}>
        {Array.from({length: 12}).map((_, j) => (
          <path key={j} d={`M 540 ${HORIZON - 60} L ${540 + Math.cos((j / 12) * Math.PI * 2 + f / 400) * 1600} ${HORIZON - 60 + Math.sin((j / 12) * Math.PI * 2 + f / 400) * 1600} L ${540 + Math.cos(((j + 0.35) / 12) * Math.PI * 2 + f / 400) * 1600} ${HORIZON - 60 + Math.sin(((j + 0.35) / 12) * Math.PI * 2 + f / 400) * 1600} Z`} fill="#FFE3A0" />
        ))}
      </g>
      <circle cx={540} cy={HORIZON - 60} r={420} fill="url(#matahariPerang)" />
      <circle cx={540} cy={HORIZON - 60} r={150} fill="#FFE7B0" opacity={0.95} />
      {/* bukit jauh */}
      <path d={`M -200 ${HORIZON - 20} Q 150 ${HORIZON - 120} 420 ${HORIZON - 40} T 900 ${HORIZON - 70} T 1300 ${HORIZON - 30} V ${H + 200} H -200 Z`} fill="#5A1E18" opacity={0.75} />
      {/* barisan jauh, menengah */}
      <g opacity={0.55}>{baris(HORIZON - 40, 0.45, '#3A1512', 22, -40)}</g>
      <g opacity={0.75}>{baris(HORIZON + 20, 0.65, '#2A100E', 15, -20)}</g>
      {[160, 520, 880].map((px, j) => <Panji key={j} x={px} y={HORIZON + 20} k={0.75} warna="#2A100E" kain={j === 1 ? '#F2C46D' : '#7A2018'} i={j} />)}
      {/* debu berarak */}
      {[0, 1, 2].map((l) => (
        <ellipse key={l} cx={debu(l)} cy={HORIZON + 60 + l * 60} rx={420} ry={60} fill="#F3B76A" opacity={0.18} />
      ))}
      <path d={`M -200 ${HORIZON + 90} Q 300 ${HORIZON + 50} 700 ${HORIZON + 100} T 1300 ${HORIZON + 80} V ${H + 200} H -200 Z`} fill="#24100C" />
      {/* barisan depan: penunggang & prajurit */}
      {dua ? (
        <>
          {[0, 1, 2].map((j) => <Penunggang key={j} x={80 + j * 120 + f * 0.6} y={HORIZON + 300 + j * 20} k={1.4} warna={hitam} i={j} />)}
          {[0, 1, 2].map((j) => (
            <g key={j} transform={`translate(${1000 - j * 120 - f * 0.6} 0) scale(-1 1)`}>
              <Penunggang x={0} y={HORIZON + 300 + j * 20} k={1.4} warna={hitam} i={j + 5} />
            </g>
          ))}
        </>
      ) : (
        <>
          {[0, 1].map((j) => <Penunggang key={j} x={200 + j * 560 + Math.sin(f / 50 + j) * 10} y={HORIZON + 300} k={1.7} warna={hitam} i={j} />)}
          {baris(HORIZON + 330, 1.5, hitam, 6, -80)}
          <Panji x={540} y={HORIZON + 320} k={1.7} warna={hitam} kain="#F2C46D" i={9} />
        </>
      )}
      {/* partikel bara/debu berkilau */}
      {Array.from({length: 26}).map((_, j) => {
        const x = (j * 173 + f * (1 + (j % 4) * 0.4)) % 1200 - 60;
        const y = HORIZON + 300 - ((f * (0.8 + (j % 3) * 0.3) + j * 97) % 900);
        return <circle key={j} cx={x} cy={y} r={2 + (j % 3)} fill="#FFD98A" opacity={0.5} />;
      })}
      <rect x={-200} y={H - 560} width={W + 400} height={840} fill="#120806" opacity={0.55} />
    </Kamera>
  );
};

export const latarNiat = (latar: string | undefined, durasi: number): React.ReactNode | null => {
  switch (latar) {
    case 'sakit_berbaring':
      return <SakitBerbaring durasi={durasi} />;
    case 'jenguk_cahaya':
      return <SakitBerbaring durasi={durasi} cahaya />;
    case 'harta_putri':
      return <SakitBerbaring durasi={durasi} putri />;
    case 'bagi_harta':
      return <BagiHarta durasi={durasi} />;
    case 'suapan':
      return <Suapan durasi={durasi} />;
    case 'keluarga_senja':
      return <KeluargaSenja durasi={durasi} />;
    case 'cermin':
      return <Cermin durasi={durasi} />;
    case 'cermin_hati':
      return <Cermin durasi={durasi} hati />;
    case 'tiga_rupa':
      return <TigaRupa durasi={durasi} />;
    case 'amal_kecil':
      return <AmalKecil durasi={durasi} />;
    case 'hati_besar':
      return <HatiBesar durasi={durasi} />;
    case 'medan_pasukan':
      return <MedanPasukan durasi={durasi} />;
    case 'dua_pasukan':
      return <MedanPasukan durasi={durasi} dua />;
    case 'tiga_berangkat':
      return <TigaBerangkat durasi={durasi} />;
    case 'tiga_niat':
      return <TigaNiat durasi={durasi} />;
    case 'tiga_niat_tanya':
      return <TigaNiat durasi={durasi} tanya />;
    case 'tiga_satu':
      return <TigaSatu durasi={durasi} />;
    case 'kalimat_tinggi':
      return <KalimatTinggi durasi={durasi} />;
    case 'dua_pedang':
      return <DuaPedang durasi={durasi} />;
    case 'dua_pedang_malam':
      return <DuaPedang durasi={durasi} malam />;
    case 'niat_tersembunyi':
      return <DuaPedang durasi={durasi} malam niat />;
    case 'berdamai':
      return <DuaPedang durasi={durasi} damai />;
    case 'langkah_masjid':
      return <LangkahMasjid durasi={durasi} />;
    case 'langkah_derajat':
      return <LangkahMasjid durasi={durasi} dekat />;
    case 'tangga_derajat':
      return <TanggaDerajat durasi={durasi} />;
    case 'wudhu_tokoh':
      return <WudhuTokoh durasi={durasi} />;
    case 'menunggu_shalat':
      return <MenungguShalat durasi={durasi} />;
    case 'f_langkah':
      return <FLangkah durasi={durasi} />;
    case 'f_niat':
      return <FNiat durasi={durasi} />;
    case 'f_shaf':
      return <FShaf durasi={durasi} />;
    case 'f_tangga':
      return <FTangga durasi={durasi} />;
    case 'f_buku':
      return <FBuku durasi={durasi} />;
    case 'f_lentera':
      return <FLentera durasi={durasi} />;
    case 'f_pintu':
      return <FPintu durasi={durasi} />;
    case 'f_timbangan':
      return <FTimbangan durasi={durasi} />;
    case 'f_jam':
      return <FJam durasi={durasi} />;
    default:
      return null;
  }
};
