import React from 'react';
import {interpolate, useCurrentFrame} from 'remotion';

// Ilustrasi datar (flat) gaya "kisah": langit, cahaya lengkung, tanah, rumah Madinah,
// pohon kurma, kambing, dan tokoh tanpa wajah. Semua digambar dengan SVG.
// Catatan adab: Rasulullah ﷺ TIDAK digambarkan sebagai sosok; kehadiran beliau
// hanya ditandai dengan cahaya.

export const W = 1080;
export const H = 1920;
export const HORIZON = 1010;
export const GROUND_BOTTOM = 1190;

export type Suasana = 'senja' | 'siang' | 'malam';

const LANGIT: Record<Suasana, [string, string, string]> = {
  senja: ['#E7B567', '#F2C982', '#C98B45'],
  siang: ['#AFC0C6', '#E6E0CC', '#CDB58A'],
  malam: ['#121733', '#1E2347', '#2A2A47'],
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
      <ellipse cx={540} cy={700} rx={430} ry={640} fill={`url(#lengkung-${suasana})`} />
      {suasana === 'malam' && <Bintang />}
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
  const warna = suasana === 'malam' ? ['#3A3346', '#2B2534'] : suasana === 'senja' ? ['#D7A564', '#B98546'] : ['#D9C08F', '#C4A56F'];
  return (
    <g>
      <path d={`M0 ${HORIZON} Q 270 ${HORIZON - 30} 540 ${HORIZON} T 1080 ${HORIZON - 10} V ${GROUND_BOTTOM} H 0 Z`} fill={warna[0]} />
      <path d={`M0 ${HORIZON + 70} Q 360 ${HORIZON + 40} 700 ${HORIZON + 80} T 1080 ${HORIZON + 60} V ${GROUND_BOTTOM} H 0 Z`} fill={warna[1]} opacity={0.6} />
    </g>
  );
};

// Bagian bawah gelap tempat teks
export const AlasGelap: React.FC = () => (
  <g>
    <defs>
      <linearGradient id="alas" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#1C1611" stopOpacity="0" />
        <stop offset="0.18" stopColor="#1C1611" stopOpacity="0.85" />
        <stop offset="0.35" stopColor="#1A1410" stopOpacity="1" />
        <stop offset="1" stopColor="#140F0B" stopOpacity="1" />
      </linearGradient>
    </defs>
    <rect x={0} y={HORIZON + 40} width={W} height={H - HORIZON - 40} fill="url(#alas)" />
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
  return (
    <g transform={`translate(${x} ${y}) scale(${balik ? -1 : 1} 1)`} opacity={0.9}>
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
}> = ({x, warna, tinggi = 330, kainKepala, menunduk, gerak = 'diam', balik}) => {
  const f = useCurrentFrame();
  const napas = Math.sin(f / 20) * 3;
  const y0 = HORIZON + 150;
  const kepalaR = tinggi * 0.11;
  const badanAtas = y0 - tinggi + kepalaR * 2.2;
  const condong = menunduk ? 10 : 0;
  const tangan = gerak === 'tegur' ? -25 + Math.sin(f / 6) * 12 : gerak === 'angkat' ? -55 + Math.sin(f / 15) * 6 : 0;
  return (
    <g transform={`translate(${x} 0) scale(${balik ? -1 : 1} 1)`}>
      <ellipse cx={0} cy={y0 + 4} rx={tinggi * 0.22} ry={14} fill="#000" opacity={0.18} />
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
export const Kemah: React.FC<{x: number}> = ({x}) => {
  const f = useCurrentFrame();
  const goyang = Math.sin(f / 25) * 6;
  const y0 = HORIZON + 60;
  return (
    <g transform={`translate(${x} 0)`}>
      <ellipse cx={0} cy={y0 + 6} rx={300} ry={22} fill="#000" opacity={0.15} />
      <path d={`M -290 ${y0} L -40 ${y0 - 330} L 40 ${y0 - 330} L 290 ${y0} Z`} fill="#8E5F3B" />
      <path d={`M -290 ${y0} L -40 ${y0 - 330} L -10 ${y0 - 330} L -200 ${y0} Z`} fill="#A3704A" />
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
