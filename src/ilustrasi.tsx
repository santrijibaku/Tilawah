import React from 'react';
import {Easing, interpolate, useCurrentFrame} from 'remotion';

// Ilustrasi datar (flat) gaya "kisah": langit, cahaya lengkung, tanah, rumah Madinah,
// pohon kurma, kambing, dan tokoh tanpa wajah. Semua digambar dengan SVG.
// Catatan adab: Rasulullah ﷺ TIDAK digambarkan sebagai sosok; kehadiran beliau
// hanya ditandai dengan cahaya.

export const W = 1080;
export const H = 1920;
export const HORIZON = 1150;
export const GROUND_BOTTOM = H;

export type Suasana = 'senja' | 'siang' | 'malam' | 'pagi' | 'magrib';

const LANGIT: Record<Suasana, [string, string, string]> = {
  senja: ['#E7B567', '#F2C982', '#C98B45'],
  siang: ['#AFC0C6', '#E6E0CC', '#CDB58A'],
  malam: ['#121733', '#1E2347', '#2A2A47'],
  pagi: ['#9ED3D0', '#F6E2C4', '#F2C9A0'],
  magrib: ['#3B2A5C', '#B5577A', '#F0A167'],
};

export const Langit: React.FC<{suasana: Suasana}> = ({suasana}) => {
  const [atas, tengah, bawah] = LANGIT[suasana];
  const terang = suasana === 'malam' ? 0.12 : 0.75;
  return (
    <g>
      <defs>
        <linearGradient id={`langit-${suasana}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={atas} />
          <stop offset="0.55" stopColor={tengah} />
          <stop offset="1" stopColor={bawah} />
        </linearGradient>
        <radialGradient id={`lengkung-${suasana}`} cx="0.5" cy="0.62" r="0.5">
          <stop offset="0" stopColor="#FFF6DF" stopOpacity={terang} />
          <stop offset="0.6" stopColor="#FFF6DF" stopOpacity={terang * 0.35} />
          <stop offset="1" stopColor="#FFF6DF" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect x={0} y={0} width={W} height={GROUND_BOTTOM} fill={`url(#langit-${suasana})`} />
      {/* cahaya berbentuk lengkung, seperti di video contoh */}
      <ellipse cx={540} cy={820} rx={450} ry={700} fill={`url(#lengkung-${suasana})`} />
      {suasana === 'malam' && (
        <>
          <Bintang />
          <BintangJatuh />
        </>
      )}
      <Awan suasana={suasana} />
      <Burung suasana={suasana} />
    </g>
  );
};

const Bintang: React.FC = () => {
  const f = useCurrentFrame();
  const titik = [
    [120, 180], [300, 90], [460, 240], [640, 130], [820, 210], [960, 110], [210, 380], [900, 420], [720, 330], [80, 560], [1000, 600],
  ];
  return (
    <g>
      {titik.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={i % 3 === 0 ? 3.2 : 2} fill="#FFF3D0" opacity={0.45 + 0.35 * Math.sin(f / 18 + i)} />
      ))}
      {/* bulan sabit */}
      <circle cx={900} cy={250} r={46} fill="#F4E6B8" opacity={0.9} />
      <circle cx={920} cy={236} r={44} fill="#161C3B" />
    </g>
  );
};

export const Matahari: React.FC = () => {
  const f = useCurrentFrame();
  const y = interpolate(f, [0, 150], [250, 225], {extrapolateRight: 'clamp'});
  return <circle cx={820} cy={y} r={70} fill="#FFF3D6" opacity={0.45} />;
};

export const Tanah: React.FC<{suasana: Suasana}> = ({suasana}) => {
  const f = useCurrentFrame();
  const warna =
    suasana === 'malam'
      ? ['#3A3346', '#2B2534', '#221D2A', '#1A1620']
      : suasana === 'senja'
        ? ['#D7A564', '#B98546', '#9C6C38', '#7C552C']
        : suasana === 'pagi'
          ? ['#B9C98A', '#9CB574', '#7E9A5C', '#5F7A45']
          : suasana === 'magrib'
            ? ['#9A5A5E', '#7E4652', '#633745', '#4A2A38']
            : ['#D9C08F', '#C4A56F', '#A88A57', '#8A6F45'];
  const rumput = suasana === 'malam' || suasana === 'magrib' ? '#3A3A3A' : suasana === 'pagi' ? '#4E7A3A' : '#6F7F43';
  return (
    <g>
      <path d={`M0 ${HORIZON} Q 270 ${HORIZON - 30} 540 ${HORIZON} T 1080 ${HORIZON - 10} V ${H} H 0 Z`} fill={warna[0]} />
      <path d={`M0 ${HORIZON + 70} Q 360 ${HORIZON + 40} 700 ${HORIZON + 80} T 1080 ${HORIZON + 60} V ${H} H 0 Z`} fill={warna[1]} opacity={0.6} />
      {/* jalan setapak */}
      <path d={`M 420 ${HORIZON + 160} Q 520 ${HORIZON + 420} 300 ${H} L 820 ${H} Q 640 ${HORIZON + 420} 660 ${HORIZON + 160} Z`} fill={warna[0]} opacity={0.55} />
      {/* bukit pasir depan */}
      <path d={`M0 ${HORIZON + 330} Q 220 ${HORIZON + 260} 430 ${HORIZON + 330} T 1080 ${HORIZON + 300} V ${H} H 0 Z`} fill={warna[2]} opacity={0.85} />
      <path d={`M0 ${HORIZON + 560} Q 300 ${HORIZON + 480} 620 ${HORIZON + 560} T 1080 ${HORIZON + 520} V ${H} H 0 Z`} fill={warna[3]} />
      {/* batu-batu kecil */}
      {[[120, 1530, 26], [880, 1500, 34], [960, 1560, 18], [260, 1760, 30], [800, 1800, 40]].map(([x, y, r], i) => (
        <ellipse key={i} cx={x} cy={y} rx={r} ry={r * 0.55} fill="#000" opacity={0.18} />
      ))}
      {/* rumput kering bergoyang */}
      {[[70, 1490], [190, 1480], [700, 1475], [990, 1470], [150, 1720], [930, 1730], [520, 1760]].map(([x, y], i) => {
        const g = Math.sin(f / 18 + i) * 6;
        return (
          <g key={i} transform={`translate(${x} ${y})`}>
            {[-18, -6, 6, 18].map((d, j) => (
              <path key={j} d={`M ${d / 3} 0 Q ${d + g / 2} -26 ${d * 1.6 + g} -${44 + (j % 2) * 14}`} stroke={rumput} strokeWidth={4} fill="none" strokeLinecap="round" />
            ))}
          </g>
        );
      })}
    </g>
  );
};

// Awan yang bergerak pelan
export const Awan: React.FC<{suasana: Suasana}> = ({suasana}) => {
  const f = useCurrentFrame();
  if (suasana === 'malam') return null;
  const warna = suasana === 'senja' ? '#FFE9C2' : suasana === 'magrib' ? '#F5B8A8' : '#FFFFFF';
  const awan = [
    {x: 120, y: 330, s: 1.1, v: 0.35},
    {x: 640, y: 210, s: 0.8, v: 0.22},
    {x: 900, y: 470, s: 0.65, v: 0.45},
  ];
  return (
    <g opacity={suasana === 'senja' ? 0.45 : 0.6}>
      {awan.map((a, i) => {
        const x = ((a.x + f * a.v + 300) % 1500) - 300;
        return (
          <g key={i} transform={`translate(${x} ${a.y}) scale(${a.s})`}>
            <ellipse cx={0} cy={0} rx={110} ry={34} fill={warna} />
            <ellipse cx={-50} cy={-18} rx={55} ry={36} fill={warna} />
            <ellipse cx={30} cy={-28} rx={62} ry={44} fill={warna} />
          </g>
        );
      })}
    </g>
  );
};

// Burung terbang melintas
export const Burung: React.FC<{suasana: Suasana}> = ({suasana}) => {
  const f = useCurrentFrame();
  if (suasana === 'malam') return null;
  const kawanan = [
    [0, 0], [60, 24], [-50, 30], [110, 50],
  ];
  const x0 = -200 + ((f * 2.2) % 1600);
  const y0 = 380 + Math.sin(f / 40) * 30;
  return (
    <g>
      {kawanan.map(([dx, dy], i) => {
        const kepak = Math.sin(f / 3 + i) * 10;
        return (
          <path
            key={i}
            d={`M ${x0 + dx - 18} ${y0 + dy - kepak} Q ${x0 + dx - 8} ${y0 + dy - 6} ${x0 + dx} ${y0 + dy} Q ${x0 + dx + 8} ${y0 + dy - 6} ${x0 + dx + 18} ${y0 + dy - kepak}`}
            stroke="#3D3226"
            strokeWidth={3.5}
            fill="none"
            strokeLinecap="round"
            opacity={0.7}
          />
        );
      })}
    </g>
  );
};

// Debu cahaya (siang/senja) atau kunang-kunang (malam) yang melayang
export const Partikel: React.FC<{suasana: Suasana}> = ({suasana}) => {
  const f = useCurrentFrame();
  const malam = suasana === 'malam';
  const n = malam ? 16 : 22;
  return (
    <g>
      {Array.from({length: n}).map((_, i) => {
        const seed = (i * 97) % 1000;
        const x = (seed * 1.08 + Math.sin(f / 50 + i) * 40) % W;
        const naik = (f * (0.6 + (i % 5) * 0.15) + seed * 1.7) % 1400;
        const y = (malam ? 1750 : 1650) - naik;
        const o = Math.sin((naik / 1400) * Math.PI) * (malam ? 0.9 : 0.55) * (0.6 + 0.4 * Math.sin(f / 8 + i));
        return (
          <circle key={i} cx={x} cy={y} r={malam ? 4 + (i % 3) : 2.5 + (i % 3)} fill={malam ? '#F6E08A' : '#FFF4D6'} opacity={Math.max(0, o)} />
        );
      })}
    </g>
  );
};

// Bintang jatuh sesekali (malam)
export const BintangJatuh: React.FC = () => {
  const f = useCurrentFrame();
  const siklus = 150;
  const t = f % siklus;
  if (t > 30) return null;
  const k = Math.floor(f / siklus);
  const x0 = 200 + ((k * 337) % 600);
  const y0 = 120 + ((k * 151) % 200);
  const p = t / 30;
  const x = x0 + p * 360;
  const y = y0 + p * 180;
  return (
    <path d={`M ${x} ${y} L ${x - 120} ${y - 60}`} stroke="#FFF6D8" strokeWidth={4} strokeLinecap="round" opacity={Math.sin(p * Math.PI)} />
  );
};

// Gradasi lembut di bawah agar teks terbaca, tapi ilustrasi tetap terlihat
export const AlasGelap: React.FC = () => (
  <g>
    <defs>
      <linearGradient id="alas" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#120D09" stopOpacity="0" />
        <stop offset="0.35" stopColor="#120D09" stopOpacity="0.45" />
        <stop offset="1" stopColor="#120D09" stopOpacity="0.8" />
      </linearGradient>
    </defs>
    <rect x={-100} y={1200} width={W + 200} height={H - 1200 + 100} fill="url(#alas)" />
  </g>
);

export const Rumah: React.FC<{x: number; w: number; h: number; warna?: string}> = ({x, w, h, warna = '#C49A63'}) => {
  const y = HORIZON + 20 - h;
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} fill={warna} rx={6} />
      <rect x={x - 6} y={y - 10} width={w + 12} height={14} fill={warna} rx={4} opacity={0.85} />
      <rect x={x + w * 0.38} y={y + h - 110} width={w * 0.24} height={110} rx={w * 0.12} fill="#5B4029" opacity={0.75} />
      <rect x={x + w * 0.12} y={y + 40} width={26} height={30} rx={13} fill="#5B4029" opacity={0.55} />
      <rect x={x + w * 0.88 - 26} y={y + 40} width={26} height={30} rx={13} fill="#5B4029" opacity={0.55} />
    </g>
  );
};

export const PohonKurma: React.FC<{x: number; tinggi?: number; skala?: number}> = ({x, tinggi = 360, skala = 1}) => {
  const f = useCurrentFrame();
  const goyang = Math.sin(f / 30) * 3;
  const y0 = HORIZON + 30;
  const atas = y0 - tinggi;
  const daun = (sudut: number, i: number) => (
    <path
      key={i}
      d="M0 0 Q 70 -40 150 10 Q 80 -10 0 0 Z"
      fill={i % 2 ? '#3E6B3A' : '#4C7F45'}
      transform={`rotate(${sudut + goyang})`}
    />
  );
  return (
    <g transform={`translate(${x} 0) scale(${skala} 1)`}>
      <path d={`M-10 ${y0} Q 10 ${y0 - tinggi / 2} 0 ${atas} L 14 ${atas} Q 26 ${y0 - tinggi / 2} 12 ${y0} Z`} fill="#7A5634" />
      <g transform={`translate(7 ${atas})`}>
        {[-170, -140, -110, -70, -40, -10, 20].map(daun)}
        <circle cx={0} cy={6} r={14} fill="#8E5A2B" />
      </g>
    </g>
  );
};

export const Kambing: React.FC<{x: number; y?: number; balik?: boolean}> = ({x, y = HORIZON + 120, balik}) => {
  const f = useCurrentFrame();
  const angguk = Math.sin(f / 12) * 3;
  // kambing berjalan pelan
  const jalan = Math.sin(f / 90) * 25 * (balik ? -1 : 1);
  return (
    <g transform={`translate(${x + jalan} ${y}) scale(${balik ? -1 : 1} 1)`} opacity={0.9}>
      <ellipse cx={0} cy={0} rx={42} ry={22} fill="#EDE6D8" />
      <rect x={-30} y={12} width={6} height={30} fill="#BDB4A3" />
      <rect x={-12} y={12} width={6} height={30} fill="#BDB4A3" />
      <rect x={14} y={12} width={6} height={30} fill="#BDB4A3" />
      <rect x={28} y={12} width={6} height={30} fill="#BDB4A3" />
      <g transform={`translate(40 ${-14 + angguk})`}>
        <ellipse cx={8} cy={0} rx={16} ry={11} fill="#EDE6D8" />
        <path d="M2 -8 L -4 -24 M10 -9 L 8 -26" stroke="#BDB4A3" strokeWidth={3} />
      </g>
    </g>
  );
};

// Tokoh tanpa wajah: kepala bulat + jubah. Bisa diberi sorban/kain kepala.
export const Tokoh: React.FC<{
  x: number;
  warna: string;
  tinggi?: number;
  kainKepala?: string;
  menunduk?: boolean;
  gerak?: 'tegur' | 'angkat' | 'diam';
  balik?: boolean;
  masukDari?: number; // posisi x awal: tokoh berjalan masuk ke x
}> = ({x: xAkhir, warna, tinggi = 330, kainKepala, menunduk, gerak = 'diam', balik, masukDari}) => {
  const f = useCurrentFrame();
  const lamaJalan = 45;
  const x = masukDari === undefined ? xAkhir : interpolate(f, [0, lamaJalan], [masukDari, xAkhir], {extrapolateRight: 'clamp'});
  const melangkah = masukDari !== undefined && f < lamaJalan ? Math.abs(Math.sin(f / 4)) * 10 : 0;
  const napas = Math.sin(f / 20) * 3;
  const y0 = HORIZON + 150;
  const kepalaR = tinggi * 0.11;
  const badanAtas = y0 - tinggi + kepalaR * 2.2;
  const condong = menunduk ? 10 : 0;
  const tangan = gerak === 'tegur' ? -25 + Math.sin(f / 6) * 12 : gerak === 'angkat' ? -55 + Math.sin(f / 15) * 6 : 0;
  return (
    <g transform={`translate(${x} ${-melangkah}) scale(${balik ? -1 : 1} 1)`}>
      <ellipse cx={0} cy={y0 + 4 + melangkah} rx={tinggi * 0.22} ry={14} fill="#000" opacity={0.18} />
      <path
        d={`M ${-tinggi * 0.2} ${y0}
            Q ${-tinggi * 0.17} ${badanAtas + 40} ${-tinggi * 0.09 + condong} ${badanAtas + napas}
            L ${tinggi * 0.09 + condong} ${badanAtas + napas}
            Q ${tinggi * 0.17} ${badanAtas + 40} ${tinggi * 0.2} ${y0} Z`}
        fill={warna}
      />
      {/* lengan */}
      <g transform={`translate(${tinggi * 0.1 + condong} ${badanAtas + 40 + napas}) rotate(${tangan})`}>
        <rect x={-10} y={0} width={20} height={tinggi * 0.3} rx={10} fill={warna} style={{filter: 'brightness(0.88)'}} />
      </g>
      <circle cx={condong * 1.6} cy={badanAtas - kepalaR + napas + (menunduk ? 8 : 0)} r={kepalaR} fill="#E9D3B4" />
      {kainKepala && (
        <path
          d={`M ${-kepalaR * 1.15 + condong * 1.6} ${badanAtas - kepalaR + napas + (menunduk ? 8 : 0)}
              A ${kepalaR * 1.15} ${kepalaR * 1.2} 0 0 1 ${kepalaR * 1.15 + condong * 1.6} ${badanAtas - kepalaR + napas + (menunduk ? 8 : 0)}
              L ${kepalaR * 1.3 + condong} ${badanAtas + 40 + napas}
              L ${-kepalaR * 1.3 + condong} ${badanAtas + 40 + napas} Z`}
          fill={kainKepala}
        />
      )}
    </g>
  );
};

// Cahaya lembut yang masuk dari kiri: penanda kehadiran Rasulullah ﷺ (tanpa sosok).
export const Cahaya: React.FC<{mulai: number}> = ({mulai}) => {
  const f = useCurrentFrame();
  const t = f - mulai;
  if (t < 0) return null;
  const x = interpolate(t, [0, 60], [-200, 150], {extrapolateRight: 'clamp'});
  const kuat = interpolate(t, [0, 30], [0, 1], {extrapolateRight: 'clamp'});
  const denyut = 1 + Math.sin(t / 10) * 0.04;
  return (
    <g opacity={kuat}>
      <defs>
        <radialGradient id="nur" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#FFFBEA" stopOpacity="0.95" />
          <stop offset="0.35" stopColor="#FFF0C2" stopOpacity="0.55" />
          <stop offset="1" stopColor="#FFE7A3" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx={x} cy={HORIZON - 60} rx={260 * denyut} ry={360 * denyut} fill="url(#nur)" />
    </g>
  );
};

export const Sumur: React.FC<{x: number}> = ({x}) => (
  <g transform={`translate(${x} ${HORIZON + 60})`}>
    <rect x={-80} y={0} width={160} height={90} rx={10} fill="#8C8279" />
    <path d="M-80 30 H80 M-80 60 H80 M-40 0 V30 M30 30 V60 M-10 60 V90" stroke="#6F665E" strokeWidth={4} />
    <rect x={-70} y={-130} width={12} height={130} fill="#6E4B2E" />
    <rect x={58} y={-130} width={12} height={130} fill="#6E4B2E" />
    <rect x={-80} y={-140} width={160} height={14} rx={6} fill="#6E4B2E" />
  </g>
);

// Batu yang disingkirkan dari jalan (hadist no. 3: "menyingkirkan gangguan dari jalan")
export const Batu: React.FC<{dariX: number; keX: number; mulai?: number; lama?: number}> = ({dariX, keX, mulai = 20, lama = 60}) => {
  const f = useCurrentFrame();
  const t = interpolate(f, [mulai, mulai + lama], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const x = dariX + (keX - dariX) * t;
  const angkat = Math.sin(t * Math.PI) * 60;
  const y = HORIZON + 135 - angkat;
  return (
    <g>
      <ellipse cx={x} cy={HORIZON + 150} rx={50} ry={10} fill="#000" opacity={0.15} />
      <path d={`M ${x - 48} ${y + 14} Q ${x - 50} ${y - 22} ${x - 12} ${y - 30} Q ${x + 40} ${y - 32} ${x + 48} ${y + 4} Q ${x + 44} ${y + 18} ${x} ${y + 18} Z`} fill="#8D8479" />
      <path d={`M ${x - 26} ${y - 18} Q ${x} ${y - 28} ${x + 22} ${y - 20}`} stroke="#B3AA9E" strokeWidth={6} fill="none" strokeLinecap="round" />
    </g>
  );
};

// Kemah bertirai (perumpamaan "gadis di balik tirainya", hadist no. 4)
export const Kemah: React.FC<{x: number; skala?: number; warna?: [string, string]}> = ({x, skala = 1, warna = ['#8E5F3B', '#A3704A']}) => {
  const f = useCurrentFrame();
  const goyang = Math.sin(f / 25) * 6;
  const y0 = HORIZON + 60;
  return (
    <g transform={`translate(${x} ${y0}) scale(${skala}) translate(0 ${-y0})`}>
      <ellipse cx={0} cy={y0 + 6} rx={300} ry={22} fill="#000" opacity={0.15} />
      <path d={`M -290 ${y0} L -40 ${y0 - 330} L 40 ${y0 - 330} L 290 ${y0} Z`} fill={warna[0]} />
      <path d={`M -290 ${y0} L -40 ${y0 - 330} L -10 ${y0 - 330} L -200 ${y0} Z`} fill={warna[1]} />
      <path d={`M -40 ${y0 - 330} L 40 ${y0 - 330}`} stroke="#5E3D24" strokeWidth={10} />
      {/* pintu bertirai, sedikit bergoyang */}
      <path d={`M -95 ${y0} L -12 ${y0 - 240} L 12 ${y0 - 240} L 95 ${y0} Z`} fill="#3B2616" />
      <path d={`M -12 ${y0 - 240} Q ${-60 + goyang} ${y0 - 120} -95 ${y0} L -30 ${y0} Q ${-20 + goyang} ${y0 - 120} 0 ${y0 - 240} Z`} fill="#C9A06A" />
      <path d={`M 12 ${y0 - 240} Q ${60 + goyang} ${y0 - 120} 95 ${y0} L 30 ${y0} Q ${20 + goyang} ${y0 - 120} 0 ${y0 - 240} Z`} fill="#BC925D" />
      <path d={`M -290 ${y0 - 20} H 290`} stroke="#6E4A2C" strokeWidth={6} opacity={0.5} />
    </g>
  );
};

// Lentera bercahaya di depan rumah (hadist no. 5)
export const Lentera: React.FC<{x: number; y: number}> = ({x, y}) => {
  const f = useCurrentFrame();
  const kedip = 0.85 + Math.sin(f / 7) * 0.08 + Math.sin(f / 3.1) * 0.04;
  return (
    <g transform={`translate(${x} ${y})`}>
      <defs>
        <radialGradient id="lentera" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#FFD98A" stopOpacity={0.7 * kedip} />
          <stop offset="1" stopColor="#FFD98A" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx={0} cy={0} r={170} fill="url(#lentera)" />
      <path d="M -6 -60 V -36" stroke="#2C2232" strokeWidth={4} />
      <path d="M -22 -36 H 22 L 16 24 H -16 Z" fill="#3A2C22" />
      <rect x={-12} y={-28} width={24} height={44} rx={6} fill="#FFDB8E" opacity={kedip} />
      <path d="M -26 24 H 26" stroke="#3A2C22" strokeWidth={6} />
    </g>
  );
};

// ---------- Komponen tema ----------

// Kolam oasis dengan riak air (hadist no. 2)
export const Kolam: React.FC<{cx: number; cy: number; rx: number; ry: number}> = ({cx, cy, rx, ry}) => {
  const f = useCurrentFrame();
  return (
    <g>
      <ellipse cx={cx} cy={cy} rx={rx + 26} ry={ry + 14} fill="#C9B07A" opacity={0.7} />
      <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="#5FA9B4" />
      <ellipse cx={cx - rx * 0.2} cy={cy - ry * 0.25} rx={rx * 0.55} ry={ry * 0.35} fill="#9FD6DA" opacity={0.45} />
      {[0, 1, 2].map((i) => {
        const t = ((f + i * 40) % 120) / 120;
        return (
          <ellipse key={i} cx={cx + 60} cy={cy + 6} rx={20 + t * rx * 0.6} ry={6 + t * ry * 0.5} fill="none" stroke="#E8F7F7" strokeWidth={3} opacity={(1 - t) * 0.7} />
        );
      })}
      {/* kilau air */}
      {[[-120, -10], [80, -30], [150, 20]].map(([dx, dy], i) => (
        <path key={i} d={`M ${cx + dx - 18} ${cy + dy} H ${cx + dx + 18}`} stroke="#FFFFFF" strokeWidth={3} strokeLinecap="round" opacity={0.3 + 0.5 * Math.abs(Math.sin(f / 14 + i))} />
      ))}
    </g>
  );
};

// Bunga yang tumbuh lalu bergoyang
export const Bunga: React.FC<{x: number; y: number; warna?: string; tunda?: number; skala?: number}> = ({x, y, warna = '#F28FA0', tunda = 0, skala = 1}) => {
  const f = useCurrentFrame();
  const tumbuh = interpolate(f - tunda, [0, 40], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.back(1.6))});
  const g = Math.sin(f / 20 + x) * 5;
  return (
    <g transform={`translate(${x} ${y}) scale(${skala * tumbuh}) rotate(${g})`}>
      <path d="M 0 0 Q -4 -30 0 -60" stroke="#4E7A3A" strokeWidth={5} fill="none" />
      <path d="M 0 -26 Q 18 -40 26 -26 Q 12 -20 0 -26 Z" fill="#5E8E46" />
      {[0, 72, 144, 216, 288].map((r) => (
        <ellipse key={r} cx={0} cy={-74} rx={9} ry={15} fill={warna} transform={`rotate(${r} 0 -60)`} />
      ))}
      <circle cx={0} cy={-60} r={8} fill="#F7D36B" />
    </g>
  );
};

// Pohon iman: batang dan cabang tumbuh, ujung cabang menyala (hadist no. 3)
const CABANG: [number, number, number, number, number][] = [
  // x1, y1, x2, y2, tunda
  [540, 1260, 540, 820, 0],
  [540, 960, 380, 800, 25], [540, 960, 700, 800, 28],
  [540, 880, 430, 700, 40], [540, 880, 650, 690, 42],
  [380, 800, 260, 700, 55], [380, 800, 330, 640, 58],
  [700, 800, 820, 700, 56], [700, 800, 760, 630, 60],
  [430, 700, 380, 560, 70], [650, 690, 700, 550, 72],
  [540, 820, 540, 560, 50], [540, 640, 450, 520, 80], [540, 640, 630, 520, 82],
  [260, 700, 190, 640, 85], [820, 700, 900, 640, 86],
];

export const PohonIman: React.FC<{nyala?: number}> = ({nyala = 0}) => {
  const f = useCurrentFrame();
  const goyang = Math.sin(f / 40) * 2;
  return (
    <g transform={`rotate(${goyang} 540 1260)`}>
      <ellipse cx={540} cy={1270} rx={260} ry={26} fill="#000" opacity={0.15} />
      {CABANG.map(([x1, y1, x2, y2, tunda], i) => {
        const p = interpolate(f - tunda, [0, 30], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.quad)});
        const lebar = i === 0 ? 46 : i < 5 ? 22 : 13;
        return (
          <line key={i} x1={x1} y1={y1} x2={x1 + (x2 - x1) * p} y2={y1 + (y2 - y1) * p} stroke="#6B4A2F" strokeWidth={lebar} strokeLinecap="round" />
        );
      })}
      {/* rimbun daun */}
      {[[300, 650, 90], [460, 560, 110], [620, 560, 110], [790, 640, 95], [540, 470, 100], [220, 620, 60], [880, 620, 60], [380, 520, 70], [710, 510, 70]].map(([x, y, r], i) => {
        const p = interpolate(f - 70 - i * 6, [0, 25], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.back(1.4))});
        return <circle key={i} cx={x} cy={y} r={r * p} fill={i % 2 ? '#5E9A4E' : '#4F8A45'} opacity={0.92} />;
      })}
      {/* buah cahaya di ujung cabang = cabang-cabang iman */}
      {CABANG.slice(5).map(([, , x2, y2], i) => {
        const muncul = interpolate(f - 110 - i * 5, [0, 15], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
        const kedip = 0.6 + 0.4 * Math.sin(f / 10 + i);
        const kuat = Math.max(muncul * kedip, nyala);
        return (
          <g key={i} opacity={kuat}>
            <circle cx={x2} cy={y2 - 20} r={26} fill="#FFE39A" opacity={0.35} />
            <circle cx={x2} cy={y2 - 20} r={11} fill="#FFF3C8" />
          </g>
        );
      })}
    </g>
  );
};

// Api unggun berkobar (hadist no. 4)
export const ApiUnggun: React.FC<{x: number; y: number}> = ({x, y}) => {
  const f = useCurrentFrame();
  const k = (i: number) => 1 + Math.sin(f / 3 + i) * 0.12 + Math.sin(f / 7.3 + i * 2) * 0.08;
  return (
    <g transform={`translate(${x} ${y})`}>
      <defs>
        <radialGradient id="cahayaApi" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#FFB45C" stopOpacity={0.55} />
          <stop offset="1" stopColor="#FFB45C" stopOpacity={0} />
        </radialGradient>
      </defs>
      <circle cx={0} cy={-40} r={260 * k(0)} fill="url(#cahayaApi)" />
      <path d="M -60 10 L 60 -10 M -60 -10 L 60 10" stroke="#5B3A22" strokeWidth={16} strokeLinecap="round" />
      <path d={`M -40 0 Q -50 ${-60 * k(1)} 0 ${-120 * k(2)} Q 50 ${-60 * k(3)} 40 0 Z`} fill="#F07A2B" />
      <path d={`M -24 0 Q -30 ${-40 * k(4)} 0 ${-80 * k(5)} Q 30 ${-40 * k(6)} 24 0 Z`} fill="#FFC145" />
      <path d={`M -10 0 Q -12 ${-20 * k(7)} 0 ${-40 * k(8)} Q 12 ${-20 * k(9)} 10 0 Z`} fill="#FFF1B0" />
      {/* percikan api */}
      {[0, 1, 2, 3, 4].map((i) => {
        const t = ((f + i * 17) % 60) / 60;
        return <circle key={i} cx={Math.sin(i * 3 + t * 4) * 30} cy={-60 - t * 200} r={4} fill="#FFD27A" opacity={1 - t} />;
      })}
    </g>
  );
};

// Jendela bercahaya hangat (hadist no. 5)
export const Jendela: React.FC<{x: number; y: number; w?: number; h?: number}> = ({x, y, w = 90, h = 110}) => {
  const f = useCurrentFrame();
  const kedip = 0.85 + Math.sin(f / 9) * 0.07;
  return (
    <g>
      <rect x={x - 30} y={y - 30} width={w + 60} height={h + 60} rx={30} fill="#FFCF7A" opacity={0.18 * kedip} />
      <rect x={x} y={y} width={w} height={h} rx={w / 2} fill="#FFD98E" opacity={kedip} />
      <path d={`M ${x + w / 2} ${y + 6} V ${y + h} M ${x} ${y + h * 0.55} H ${x + w}`} stroke="#5A4A5E" strokeWidth={6} />
    </g>
  );
};

// ---------- Komponen tema batch 2 (hadist 6–10) ----------

// Kios pasar dengan atap kain bergaris yang bergoyang (hadist no. 6)
export const Kios: React.FC<{x: number; w?: number; warna?: [string, string]; barang?: string}> = ({
  x, w = 220, warna = ['#B5533C', '#EAD9B8'], barang = '#C9873E',
}) => {
  const f = useCurrentFrame();
  const goyang = Math.sin(f / 18 + x) * 4;
  const y = HORIZON + 40;
  const garis = 6;
  return (
    <g>
      <rect x={x + 8} y={y - 250} width={10} height={250} fill="#5B3A22" />
      <rect x={x + w - 18} y={y - 250} width={10} height={250} fill="#5B3A22" />
      {/* atap kain */}
      {Array.from({length: garis}).map((_, i) => (
        <path
          key={i}
          d={`M ${x + (i * w) / garis} ${y - 260} H ${x + ((i + 1) * w) / garis} L ${x + ((i + 1) * w) / garis + 4} ${y - 200 + goyang} Q ${x + ((i + 0.5) * w) / garis} ${y - 185 + goyang} ${x + (i * w) / garis + 4} ${y - 200 + goyang} Z`}
          fill={warna[i % 2]}
        />
      ))}
      {/* meja dan barang dagangan */}
      <rect x={x - 6} y={y - 80} width={w + 12} height={18} rx={4} fill="#7A5634" />
      <rect x={x + 6} y={y - 62} width={w - 12} height={62} fill="#8E6640" />
      {[0.2, 0.42, 0.64, 0.84].map((p, i) => (
        <g key={i}>
          <ellipse cx={x + w * p} cy={y - 96} rx={22} ry={18} fill={i % 2 ? barang : '#E2B65A'} />
          <ellipse cx={x + w * p - 6} cy={y - 102} rx={7} ry={4} fill="#FFFFFF" opacity={0.35} />
        </g>
      ))}
    </g>
  );
};

// Piring kurma; satu kurma terbelah dua dan separuhnya bergeser (hadist no. 8)
export const PiringKurma: React.FC<{x: number; y: number; belahMulai?: number; skala?: number}> = ({x, y, belahMulai = 40, skala = 1}) => {
  const f = useCurrentFrame();
  const b = interpolate(f - belahMulai, [0, 25], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.quad)});
  const kurma = (cx: number, cy: number, r = 0, k = 0) => (
    <g key={k} transform={`translate(${cx} ${cy}) rotate(${r})`}>
      <ellipse cx={0} cy={0} rx={26} ry={15} fill="#6B3420" />
      <ellipse cx={-6} cy={-5} rx={10} ry={4} fill="#A2593A" opacity={0.6} />
    </g>
  );
  return (
    <g transform={`translate(${x} ${y}) scale(${skala})`}>
      <ellipse cx={0} cy={18} rx={150} ry={34} fill="#000" opacity={0.15} />
      <ellipse cx={0} cy={0} rx={140} ry={36} fill="#D9C39A" />
      <ellipse cx={0} cy={-4} rx={110} ry={24} fill="#E9D7B0" />
      {kurma(-60, -14, -10, 1)}
      {kurma(-15, -20, 15, 2)}
      {kurma(30, -12, -5, 3)}
      {kurma(-30, 0, 5, 4)}
      {/* kurma yang dibelah: dua separuh */}
      <g transform={`translate(${95 + b * 20} ${-40 - b * 30}) rotate(${-20 - b * 25})`}>
        <path d="M -26 0 A 26 15 0 0 1 0 -15 L 0 15 A 26 15 0 0 1 -26 0 Z" fill="#6B3420" />
        <rect x={-3} y={-12} width={4} height={24} fill="#E4C08A" />
      </g>
      <g transform={`translate(${95 + b * 70} ${-40 - b * 70}) rotate(${-20 + b * 35})`}>
        <path d="M 0 -15 A 26 15 0 0 1 26 0 A 26 15 0 0 1 0 15 Z" fill="#6B3420" />
        <rect x={0} y={-12} width={4} height={24} fill="#E4C08A" />
      </g>
      {b > 0 && <circle cx={95 + 70} cy={-110} r={40 * b} fill="#FFE39A" opacity={0.25 * b} />}
    </g>
  );
};

// Hati kecil yang melayang naik dari antara dua orang (hadist no. 9)
export const HatiTerbang: React.FC<{x: number; y: number; mulai?: number}> = ({x, y, mulai = 30}) => {
  const f = useCurrentFrame();
  return (
    <g>
      {[0, 1, 2, 3, 4, 5].map((i) => {
        const t = ((f - mulai - i * 22) % 130) / 130;
        if (f - mulai - i * 22 < 0) return null;
        const hx = x + Math.sin(t * 6 + i * 2) * 50 + (i % 2 ? 30 : -30);
        const hy = y - t * 420;
        const s = 0.6 + (i % 3) * 0.25;
        return (
          <path
            key={i}
            d="M 0 8 C -18 -6 -14 -24 0 -14 C 14 -24 18 -6 0 8 Z"
            transform={`translate(${hx} ${hy}) scale(${s * 1.6})`}
            fill={i % 2 ? '#F28FA0' : '#F6C35C'}
            opacity={Math.sin(t * Math.PI) * 0.9}
          />
        );
      })}
    </g>
  );
};

// Matahari terbit dengan sinar yang berputar pelan (hadist no. 10)
export const SinarPagi: React.FC<{cx?: number; cy?: number}> = ({cx = 540, cy = HORIZON - 40}) => {
  const f = useCurrentFrame();
  const naik = interpolate(f, [0, 90], [80, 0], {extrapolateRight: 'clamp', easing: Easing.out(Easing.quad)});
  return (
    <g transform={`translate(${cx} ${cy + naik})`}>
      <g transform={`rotate(${f / 6})`} opacity={0.22}>
        {Array.from({length: 14}).map((_, i) => (
          <path key={i} d="M -30 0 L 30 0 L 0 -900 Z" fill="#FFF1C9" transform={`rotate(${(i * 360) / 14})`} />
        ))}
      </g>
      <circle cx={0} cy={0} r={190} fill="#FFE6A6" opacity={0.35} />
      <circle cx={0} cy={0} r={120} fill="#FFE9B5" />
    </g>
  );
};

// Lilin yang menyala lalu pelan-pelan padam (hadist no. 7)
export const Lilin: React.FC<{x: number; y: number; padamMulai?: number}> = ({x, y, padamMulai}) => {
  const f = useCurrentFrame();
  const padam = padamMulai === undefined ? 0 : interpolate(f - padamMulai, [0, 60], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const k = 1 + Math.sin(f / 4) * 0.1 + Math.sin(f / 9.3) * 0.06;
  const nyala = 1 - padam;
  return (
    <g transform={`translate(${x} ${y})`}>
      <defs>
        <radialGradient id="cahayaLilin" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#FFD98A" stopOpacity={0.6} />
          <stop offset="1" stopColor="#FFD98A" stopOpacity={0} />
        </radialGradient>
      </defs>
      <circle cx={0} cy={-90} r={230 * k} fill="url(#cahayaLilin)" opacity={nyala} />
      <rect x={-22} y={-70} width={44} height={110} rx={8} fill="#F3E6CF" />
      <path d="M -22 -60 Q -10 -50 0 -62 Q 12 -50 22 -60" stroke="#E1CFAE" strokeWidth={5} fill="none" />
      <path d="M 0 -70 V -84" stroke="#3A2C22" strokeWidth={4} />
      <g opacity={nyala}>
        <path d={`M -12 -84 Q -14 ${-110 * k} 0 ${-136 * k} Q 14 ${-110 * k} 12 -84 Z`} fill="#FFB347" />
        <path d={`M -6 -86 Q -6 ${-104 * k} 0 ${-118 * k} Q 6 ${-104 * k} 6 -86 Z`} fill="#FFF1B0" />
      </g>
      {/* asap setelah padam */}
      {padam > 0.6 &&
        [0, 1, 2].map((i) => {
          const t = ((f + i * 20) % 60) / 60;
          return <circle key={i} cx={Math.sin(t * 5 + i) * 12} cy={-90 - t * 140} r={8 + t * 14} fill="#C9C2D6" opacity={(1 - t) * 0.35 * padam} />;
        })}
    </g>
  );
};

// ---------- Komponen tema batch 3 (hadist 11–15) ----------

// Tokoh duduk bersila (tanpa wajah), bisa menunduk
export const TokohDuduk: React.FC<{x: number; y?: number; warna: string; kainKepala?: string; skala?: number; menunduk?: boolean; balik?: boolean}> = ({
  x, y = HORIZON + 170, warna, kainKepala = '#E9E2D0', skala = 1, menunduk, balik,
}) => {
  const f = useCurrentFrame();
  const napas = Math.sin(f / 22 + x) * 2;
  const tunduk = menunduk ? 8 : 0;
  return (
    <g transform={`translate(${x} ${y}) scale(${skala * (balik ? -1 : 1)} ${skala})`}>
      <ellipse cx={0} cy={6} rx={78} ry={12} fill="#000" opacity={0.16} />
      <path d={`M -80 0 Q -70 -40 -30 -46 L 30 -46 Q 70 -40 80 0 Z`} fill={warna} style={{filter: 'brightness(0.85)'}} />
      <path d={`M -42 -40 Q -46 -120 ${-20 + tunduk} ${-150 + napas} L ${20 + tunduk} ${-150 + napas} Q 46 -120 42 -40 Z`} fill={warna} />
      <circle cx={tunduk * 1.6} cy={-176 + napas + tunduk} r={28} fill="#E9D3B4" />
      <path
        d={`M ${-32 + tunduk * 1.6} ${-176 + napas + tunduk} A 32 34 0 0 1 ${32 + tunduk * 1.6} ${-176 + napas + tunduk} L ${36 + tunduk} ${-136 + napas} L ${-36 + tunduk} ${-136 + napas} Z`}
        fill={kainKepala}
      />
    </g>
  );
};

// Masjid awal Madinah: tiang batang kurma, atap pelepah, dinding bata lumpur
export const MasjidSederhana: React.FC = () => {
  const y = HORIZON + 40;
  return (
    <g>
      <rect x={40} y={y - 420} width={1000} height={420} fill="#B88D5C" />
      <rect x={40} y={y - 420} width={1000} height={420} fill="url(#bayangMasjid)" />
      <defs>
        <linearGradient id="bayangMasjid" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3A2A1C" stopOpacity={0.55} />
          <stop offset="1" stopColor="#3A2A1C" stopOpacity={0.1} />
        </linearGradient>
      </defs>
      {/* atap pelepah kurma */}
      <path d={`M 10 ${y - 430} H 1070 L 1050 ${y - 470} H 30 Z`} fill="#6E7B3C" />
      {Array.from({length: 26}).map((_, i) => (
        <path key={i} d={`M ${20 + i * 41} ${y - 432} l 18 -34`} stroke="#55602C" strokeWidth={6} />
      ))}
      {/* tiang batang kurma */}
      {[90, 290, 490, 690, 890, 990].map((x) => (
        <g key={x}>
          <rect x={x - 14} y={y - 430} width={28} height={430} fill="#7A5634" />
          {[0, 1, 2, 3, 4, 5, 6].map((k) => (
            <path key={k} d={`M ${x - 14} ${y - 400 + k * 60} l 28 -14`} stroke="#5E4026" strokeWidth={4} />
          ))}
        </g>
      ))}
    </g>
  );
};

// Gelombang suara lembut yang keluar dari cahaya (ucapan yang jelas)
export const GelombangSuara: React.FC<{x: number; y: number; mulai?: number}> = ({x, y, mulai = 20}) => {
  const f = useCurrentFrame();
  if (f < mulai) return null;
  return (
    <g>
      {[0, 1, 2, 3].map((i) => {
        const t = ((f - mulai + i * 25) % 100) / 100;
        return (
          <path
            key={i}
            d={`M ${x + 40 + t * 520} ${y - 60 - t * 90} Q ${x + 80 + t * 600} ${y} ${x + 40 + t * 520} ${y + 60 + t * 90}`}
            fill="none"
            stroke="#FFF1C9"
            strokeWidth={6}
            strokeLinecap="round"
            opacity={(1 - t) * 0.7}
          />
        );
      })}
    </g>
  );
};

// Bukit Arafah dengan lautan jamaah berihram (hadist no. 13)
export const BukitArafah: React.FC = () => {
  const f = useCurrentFrame();
  const jamaah: [number, number][] = [];
  for (let r = 0; r < 7; r++) {
    for (let c = 0; c < 22; c++) {
      jamaah.push([c * 52 + (r % 2) * 26 - 20, HORIZON + 20 + r * 34]);
    }
  }
  return (
    <g>
      <path d={`M 250 ${HORIZON + 10} Q 420 ${HORIZON - 330} 560 ${HORIZON - 340} Q 700 ${HORIZON - 330} 860 ${HORIZON + 10} Z`} fill="#A07A50" />
      <path d={`M 470 ${HORIZON - 250} Q 560 ${HORIZON - 360} 640 ${HORIZON - 250} Z`} fill="#B8905C" opacity={0.7} />
      {/* tugu di puncak */}
      <rect x={552} y={HORIZON - 420} width={16} height={84} fill="#EDE3D0" />
      {jamaah.map(([x, y], i) => {
        const goyang = Math.sin(f / 15 + i * 0.7) * 2;
        return (
          <g key={i} transform={`translate(${x} ${y + goyang})`}>
            <path d="M -14 22 Q -12 -6 0 -10 Q 12 -6 14 22 Z" fill={i % 5 === 0 ? '#E8E2D6' : '#F6F2EA'} />
            <circle cx={0} cy={-16} r={8} fill={i % 3 ? '#C9A27E' : '#A9805C'} />
          </g>
        );
      })}
    </g>
  );
};

// ---------- Komponen tema batch 4 (hadist 16–20) ----------

// Kupu-kupu yang terbang berkelok
export const KupuKupu: React.FC<{x: number; y: number; warna?: string; tunda?: number}> = ({x, y, warna = '#F6C35C', tunda = 0}) => {
  const f = useCurrentFrame() + tunda;
  const kepak = Math.abs(Math.sin(f / 3)) * 0.8 + 0.2;
  const px = x + Math.sin(f / 40) * 120 + f * 0.6;
  const py = y + Math.sin(f / 17) * 40;
  return (
    <g transform={`translate(${((px % 1300) + 1300) % 1300 - 100} ${py})`}>
      <ellipse cx={-12} cy={-6} rx={16 * kepak} ry={12} fill={warna} opacity={0.9} />
      <ellipse cx={12} cy={-6} rx={16 * kepak} ry={12} fill={warna} opacity={0.9} />
      <ellipse cx={-9} cy={8} rx={10 * kepak} ry={8} fill={warna} opacity={0.75} />
      <ellipse cx={9} cy={8} rx={10 * kepak} ry={8} fill={warna} opacity={0.75} />
      <rect x={-2} y={-12} width={4} height={24} rx={2} fill="#4A3426" />
    </g>
  );
};

// Unta (untuk kafilah)
export const Unta: React.FC<{x: number; y?: number; skala?: number; muatan?: string; jalan?: number}> = ({x, y = HORIZON + 120, skala = 1, muatan = '#A8483A', jalan = 0}) => {
  const f = useCurrentFrame();
  const langkah = Math.sin(f / 6) * 8;
  const px = x + f * jalan;
  return (
    <g transform={`translate(${px} ${y}) scale(${skala})`}>
      <ellipse cx={0} cy={110} rx={90} ry={12} fill="#000" opacity={0.15} />
      {/* kaki */}
      {[-50, -30, 30, 50].map((k, i) => (
        <rect key={i} x={k - 6} y={20} width={12} height={90} rx={6} fill="#A07A50" transform={`rotate(${(i % 2 ? 1 : -1) * langkah} ${k} 20)`} />
      ))}
      {/* badan & punuk */}
      <ellipse cx={0} cy={10} rx={80} ry={40} fill="#B8905C" />
      <path d="M -40 -10 Q -10 -80 30 -10 Z" fill="#B8905C" />
      {/* muatan */}
      <rect x={-46} y={-40} width={80} height={36} rx={10} fill={muatan} />
      <rect x={-46} y={-26} width={80} height={8} fill="#EBDDBF" opacity={0.8} />
      {/* leher & kepala */}
      <path d="M 70 0 Q 110 -20 110 -90 L 128 -90 Q 132 -20 84 20 Z" fill="#B8905C" />
      <ellipse cx={134} cy={-92} rx={26} ry={14} fill="#B8905C" />
      <circle cx={128} cy={-98} r={3} fill="#3A2A1C" />
    </g>
  );
};

// Jalan bercabang dua (pergi lewat satu jalan, pulang lewat jalan lain)
export const JalanBercabang: React.FC<{mulai?: number}> = ({mulai = 10}) => {
  const f = useCurrentFrame();
  const p = interpolate(f - mulai, [0, 60], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (
    <g>
      <path d={`M 540 ${H} C 540 1600 300 1400 240 ${HORIZON}`} stroke="#E9D7B0" strokeWidth={90} fill="none" opacity={0.8} />
      <path d={`M 540 ${H} C 540 1600 780 1400 840 ${HORIZON}`} stroke="#E9D7B0" strokeWidth={90} fill="none" opacity={0.8} />
      {/* panah: pergi (kiri, naik) & pulang (kanan, turun) */}
      <path d={`M 540 ${H} C 540 1600 300 1400 240 ${HORIZON}`} stroke="#F6C35C" strokeWidth={10} fill="none" strokeDasharray="30 30" strokeDashoffset={-f * 2} opacity={p} />
      <path d={`M 840 ${HORIZON} C 780 1400 540 1600 540 ${H}`} stroke="#9ED3D0" strokeWidth={10} fill="none" strokeDasharray="30 30" strokeDashoffset={-f * 2} opacity={p} />
    </g>
  );
};

// Butiran mutiara bercahaya yang melayang naik (hadist no. 18)
export const MutiaraNaik: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <g>
      {Array.from({length: 14}).map((_, i) => {
        const t = ((f + i * 37) % 240) / 240;
        const x = 120 + ((i * 173) % 840) + Math.sin(t * 6 + i) * 30;
        const y = HORIZON - 40 - t * 900;
        const r = 8 + (i % 4) * 4;
        return (
          <g key={i} opacity={Math.sin(t * Math.PI)}>
            <circle cx={x} cy={y} r={r * 2.4} fill="#FFF3D0" opacity={0.18} />
            <circle cx={x} cy={y} r={r} fill="#FBF6EA" />
            <circle cx={x - r * 0.3} cy={y - r * 0.3} r={r * 0.35} fill="#FFFFFF" />
          </g>
        );
      })}
    </g>
  );
};

// Dua bukit dengan celah atas & celah bawah (Tsaniyah 'Ulya / Sufla) menuju Makkah (hadist no. 21)
export const CelahBukit: React.FC<{mulai?: number}> = ({mulai = 10}) => {
  const f = useCurrentFrame();
  const p = interpolate(f - mulai, [0, 60], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (
    <g>
      <path d={`M -80 ${HORIZON + 30} L 240 ${HORIZON - 420} L 470 ${HORIZON - 250} L 560 ${HORIZON - 300} L 820 ${HORIZON - 480} L 1160 ${HORIZON + 30} Z`} fill="#8E6A4A" />
      <path d={`M -80 ${HORIZON + 30} L 240 ${HORIZON - 420} L 330 ${HORIZON + 30} Z`} fill="#7A5A3E" />
      <path d={`M 560 ${HORIZON - 300} L 820 ${HORIZON - 480} L 760 ${HORIZON + 30} Z`} fill="#7A5A3E" opacity={0.7} />
      {/* celah atas: masuk */}
      <path d={`M 140 ${HORIZON + 30} Q 350 ${HORIZON - 120} 500 ${HORIZON - 270}`} stroke="#E9D7B0" strokeWidth={26} fill="none" opacity={0.85} />
      <path d={`M 140 ${HORIZON + 30} Q 350 ${HORIZON - 120} 500 ${HORIZON - 270}`} stroke="#F6C35C" strokeWidth={8} fill="none" strokeDasharray="22 22" strokeDashoffset={-f * 1.5} opacity={p} />
      {/* celah bawah: keluar */}
      <path d={`M 640 ${HORIZON + 30} Q 860 ${HORIZON + 10} 1100 ${HORIZON - 40}`} stroke="#E9D7B0" strokeWidth={26} fill="none" opacity={0.85} />
      <path d={`M 640 ${HORIZON + 30} Q 860 ${HORIZON + 10} 1100 ${HORIZON - 40}`} stroke="#9ED3D0" strokeWidth={8} fill="none" strokeDasharray="22 22" strokeDashoffset={-f * 1.5} opacity={p} />
    </g>
  );
};

// Sepasang sandal; sandal kanan bergerak lebih dulu (hadist no. 22 & 25)
export const Sandal: React.FC<{x: number; y: number; skala?: number; mulai?: number; lepas?: boolean}> = ({x, y, skala = 1, mulai = 30, lepas}) => {
  const f = useCurrentFrame();
  const gerak = (t: number) => interpolate(f - t, [0, 22], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.quad)});
  // pakai: kanan dulu; lepas: kiri dulu
  const kanan = gerak(lepas ? mulai + 45 : mulai);
  const kiri = gerak(lepas ? mulai : mulai + 45);
  const satu = (dx: number, n: number, warna: string, cermin: boolean, k: string) => (
    <g key={k} transform={`translate(${dx} ${-n * 50}) scale(${cermin ? -1 : 1} 1)`}>
      <ellipse cx={0} cy={90} rx={48} ry={10} fill="#000" opacity={0.15 * (1 - n * 0.5)} />
      <path d="M -40 -70 Q -48 0 -34 70 Q 0 100 34 70 Q 44 0 34 -70 Q 0 -110 -40 -70 Z" fill={warna} />
      <path d="M -36 -10 Q 0 -50 38 -10" stroke="#6B3E22" strokeWidth={16} fill="none" strokeLinecap="round" />
      <path d="M -30 -66 Q 0 -96 30 -66" stroke="#E9D7B0" strokeWidth={4} fill="none" opacity={0.5} />
    </g>
  );
  const sorot = lepas ? kiri : kanan;
  return (
    <g transform={`translate(${x} ${y}) scale(${skala})`}>
      {satu(-60, kiri, '#9C6A40', true, 'kiri')}
      {satu(60, kanan, '#A8743F', false, 'kanan')}
      <circle cx={lepas ? -60 : 60} cy={-60} r={70} fill="#FFE39A" opacity={0.25 * sorot} />
      <text x={60} y={-150} textAnchor="middle" fontSize={34} fontWeight={700} fill="#F6C35C" opacity={kanan} fontFamily="sans-serif">KANAN</text>
    </g>
  );
};

// Sisir kayu (hadist no. 22)
export const Sisir: React.FC<{x: number; y: number; rot?: number}> = ({x, y, rot = -12}) => (
  <g transform={`translate(${x} ${y}) rotate(${rot})`}>
    <ellipse cx={0} cy={40} rx={110} ry={10} fill="#000" opacity={0.12} />
    <rect x={-100} y={-30} width={200} height={34} rx={14} fill="#B98550" />
    {Array.from({length: 18}).map((_, i) => (
      <rect key={i} x={-92 + i * 10.5} y={0} width={6} height={36} rx={3} fill="#A8743F" />
    ))}
  </g>
);

// Kendi menuangkan air (wudhu / memandikan) (hadist no. 23 & 24)
export const Kendi: React.FC<{x: number; y: number; skala?: number; tuang?: boolean; mulai?: number}> = ({x, y, skala = 1, tuang = true, mulai = 20}) => {
  const f = useCurrentFrame();
  const m = interpolate(f - mulai, [0, 30], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.quad)});
  const miring = tuang ? -35 * m : 0;
  return (
    <g transform={`translate(${x} ${y}) scale(${skala})`}>
      <g transform={`rotate(${miring} 0 0)`}>
        <ellipse cx={0} cy={0} rx={70} ry={80} fill="#B5653A" />
        <ellipse cx={-22} cy={-20} rx={18} ry={34} fill="#D08A5A" opacity={0.6} />
        <rect x={-26} y={-120} width={52} height={50} rx={10} fill="#A85A32" />
        <ellipse cx={0} cy={-120} rx={32} ry={10} fill="#8A4626" />
        <path d="M -60 -30 Q -120 -60 -110 -120 L -96 -120 Q -100 -70 -50 -50 Z" fill="#A85A32" />
        <path d="M 64 -20 Q 120 -20 110 40" stroke="#A85A32" strokeWidth={14} fill="none" />
      </g>
      {tuang &&
        Array.from({length: 8}).map((_, i) => {
          const t = ((f * 2 + i * 18) % 140) / 140;
          return <ellipse key={i} cx={-130 - t * 20} cy={-100 + t * 300} rx={8} ry={14} fill="#9ED3E8" opacity={m * (1 - t)} />;
        })}
    </g>
  );
};

// Kain putih terlipat & melati (hadist no. 24)
export const KainPutih: React.FC<{x: number; y: number}> = ({x, y}) => (
  <g transform={`translate(${x} ${y})`}>
    <ellipse cx={0} cy={60} rx={200} ry={20} fill="#000" opacity={0.12} />
    <rect x={-180} y={-10} width={360} height={60} rx={12} fill="#F4F0E6" />
    <rect x={-170} y={-50} width={340} height={50} rx={12} fill="#FBF8F1" />
    <path d="M -170 -25 L 170 -25" stroke="#E2DCCD" strokeWidth={3} />
    {[-120, -80, 90, 130].map((bx, i) => (
      <g key={i} transform={`translate(${bx} ${-60 - (i % 2) * 8})`}>
        {[0, 72, 144, 216, 288].map((a) => (
          <ellipse key={a} cx={0} cy={-9} rx={6} ry={10} fill="#FFFFFF" transform={`rotate(${a})`} />
        ))}
        <circle r={4} fill="#F6C35C" />
      </g>
    ))}
  </g>
);

// Jubah tergantung di gantungan (hadist no. 26 & 27)
export const Jubah: React.FC<{x: number; y: number; warna?: string; skala?: number}> = ({x, y, warna = '#EDE6D8', skala = 1}) => {
  const f = useCurrentFrame();
  const ayun = Math.sin(f / 40) * 2;
  return (
    <g transform={`translate(${x} ${y}) scale(${skala}) rotate(${ayun} 0 0)`}>
      <circle cx={0} cy={-10} r={8} fill="#6B4A2E" />
      <path d="M -70 20 Q 0 -10 70 20 L 0 10 Z" fill="#6B4A2E" />
      <path d="M -60 24 L -110 110 L -80 124 L -56 80 L -60 330 L 60 330 L 56 80 L 80 124 L 110 110 L 60 24 Q 0 50 -60 24 Z" fill={warna} />
      <path d="M -18 30 L 0 70 L 18 30" stroke="#C9BFA8" strokeWidth={4} fill="none" />
      <path d="M 0 70 V 320" stroke="#C9BFA8" strokeWidth={3} />
    </g>
  );
};

// Gelas air (hadist no. 26)
export const Gelas: React.FC<{x: number; y: number; skala?: number}> = ({x, y, skala = 1}) => (
  <g transform={`translate(${x} ${y}) scale(${skala})`}>
    <ellipse cx={0} cy={80} rx={50} ry={10} fill="#000" opacity={0.15} />
    <path d="M -40 -60 L -32 76 Q 0 86 32 76 L 40 -60 Z" fill="#DDEFF5" opacity={0.75} />
    <path d="M -36 -10 L -32 76 Q 0 86 32 76 L 36 -10 Z" fill="#8CCBE0" opacity={0.8} />
    <ellipse cx={0} cy={-60} rx={40} ry={8} fill="#F2FAFC" opacity={0.9} />
    <path d="M -24 -40 L -20 60" stroke="#FFFFFF" strokeWidth={6} opacity={0.5} strokeLinecap="round" />
  </g>
);

// Pancuran tempat wudhu (hadist no. 27)
export const Pancuran: React.FC<{x: number; y: number; jumlah?: number}> = ({x, y, jumlah = 4}) => {
  const f = useCurrentFrame();
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x={-20} y={-40} width={jumlah * 150 + 40} height={60} rx={10} fill="#BFA27A" />
      <rect x={-40} y={160} width={jumlah * 150 + 80} height={50} rx={14} fill="#9C8466" />
      <rect x={-30} y={150} width={jumlah * 150 + 60} height={20} rx={8} fill="#9ED3E8" opacity={0.7} />
      {Array.from({length: jumlah}).map((_, i) => (
        <g key={i} transform={`translate(${60 + i * 150} 20)`}>
          <rect x={-8} y={0} width={16} height={30} fill="#8A8F96" />
          <rect x={-14} y={26} width={28} height={10} rx={4} fill="#8A8F96" />
          {Array.from({length: 5}).map((__, j) => {
            const t = ((f * 3 + j * 24 + i * 11) % 120) / 120;
            return <ellipse key={j} cx={0} cy={40 + t * 110} rx={5} ry={10} fill="#BEE6F4" opacity={0.9 * (1 - t * 0.6)} />;
          })}
        </g>
      ))}
    </g>
  );
};

// Tiang jamrah di Mina (hadist no. 28)
export const TiangJamrah: React.FC<{x: number; y: number; skala?: number}> = ({x, y, skala = 1}) => (
  <g transform={`translate(${x} ${y}) scale(${skala})`}>
    <ellipse cx={0} cy={10} rx={110} ry={26} fill="#8E7A5E" />
    <ellipse cx={0} cy={4} rx={90} ry={18} fill="#A89272" />
    <rect x={-22} y={-200} width={44} height={206} rx={8} fill="#C9B391" />
    <rect x={-22} y={-200} width={14} height={206} fill="#B39C78" />
  </g>
);

// Sufrah: alas makan di lantai dengan nampan, roti & gelas (hadist no. 29 & 30)
export const Sufrah: React.FC<{x: number; y: number; skala?: number}> = ({x, y, skala = 1}) => (
  <g transform={`translate(${x} ${y}) scale(${skala})`}>
    <ellipse cx={0} cy={20} rx={420} ry={110} fill="#000" opacity={0.15} />
    <ellipse cx={0} cy={0} rx={400} ry={100} fill="#B8473A" />
    <ellipse cx={0} cy={0} rx={370} ry={86} fill="none" stroke="#E9C77A" strokeWidth={6} strokeDasharray="18 12" />
    {/* nampan besar */}
    <ellipse cx={0} cy={-6} rx={170} ry={44} fill="#C9A15A" />
    <ellipse cx={0} cy={-12} rx={140} ry={32} fill="#E0B96A" />
    <ellipse cx={0} cy={-20} rx={110} ry={22} fill="#D9C08A" />
    {[-60, -20, 25, 65].map((bx, i) => (
      <ellipse key={i} cx={bx} cy={-26 - (i % 2) * 6} rx={22} ry={11} fill="#A0612F" />
    ))}
    {/* roti */}
    <ellipse cx={-260} cy={10} rx={70} ry={22} fill="#D9A55E" />
    <ellipse cx={-260} cy={4} rx={56} ry={14} fill="#E8BE7A" />
    {/* gelas */}
    <path d="M 240 -40 L 246 30 Q 262 36 278 30 L 284 -40 Z" fill="#DDEFF5" opacity={0.85} />
    <path d="M 243 -5 L 246 30 Q 262 36 278 30 L 281 -5 Z" fill="#8CCBE0" />
    {/* piring kecil di depan (bagian terdekat) */}
    <ellipse cx={0} cy={70} rx={80} ry={18} fill="#EDE3D0" />
    <ellipse cx={-10} cy={64} rx={14} ry={7} fill="#A0612F" />
  </g>
);
