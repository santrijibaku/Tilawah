import React from 'react';
import {Easing, interpolate, useCurrentFrame} from 'remotion';
import {
  AlasGelap, Cahaya, H, HORIZON, Langit, Lentera, MasjidSederhana, Partikel, PohonKurma, Rumah, Suasana, Tanah, Tokoh,
  TokohDuduk, Unta, W,
} from './ilustrasi';

// Ilustrasi khusus kisah perpindahan kiblat (QS Al-Baqarah: 144).
// Gaya datar (flat) sama seperti ilustrasi.tsx, dengan gerakan agar terasa hidup.
// Catatan adab: Rasulullah ﷺ dan Malaikat Jibril TIDAK digambarkan sebagai sosok;
// kehadiran keduanya hanya ditandai cahaya (Nabi ﷺ: cahaya hangat, Jibril: cahaya putih kebiruan).

const LABEL_FONT = 'Lora, Amiri, serif';
const klem = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

const Kamera: React.FC<{durasi: number; children: React.ReactNode; dari?: number; ke?: number; naik?: number}> = ({
  durasi, children, dari = 1, ke = 1.07, naik = 0,
}) => {
  const f = useCurrentFrame();
  const z = interpolate(f, [0, durasi], [dari, ke], {easing: Easing.inOut(Easing.quad)});
  const geser = interpolate(f, [0, durasi], [-18, 18]);
  const y = interpolate(f, [0, durasi], [0, naik], {easing: Easing.inOut(Easing.quad)});
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} style={{position: 'absolute'}}>
      <g transform={`translate(${540 + geser} ${1050 + y}) scale(${z}) translate(-540 -1050)`}>{children}</g>
    </svg>
  );
};

const Redup: React.FC<{aktif?: boolean}> = ({aktif}) => (aktif ? <rect x={-200} y={-200} width={W + 400} height={H + 400} fill="#1A140F" opacity={0.4} /> : null);

/* ---------- Elemen ---------- */

// Ka'bah: kubus hitam dengan sabuk emas yang berkilau, dan pintu emas
export const Kabah: React.FC<{x: number; y: number; skala?: number; cahaya?: number}> = ({x, y, skala = 1, cahaya = 0.6}) => {
  const f = useCurrentFrame();
  const kilau = ((f * 4) % 420) - 60;
  const id = `kabah-${Math.round(x)}-${Math.round(y)}`;
  return (
    <g transform={`translate(${x} ${y}) scale(${skala})`}>
      <defs>
        <radialGradient id={`${id}-sinar`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#FFF3C4" stopOpacity={cahaya} />
          <stop offset="1" stopColor="#FFF3C4" stopOpacity="0" />
        </radialGradient>
        <clipPath id={`${id}-sabuk`}>
          <rect x={-130} y={-200} width={190} height={26} />
          <path d="M 60 -200 L 130 -232 L 130 -206 L 60 -174 Z" />
        </clipPath>
      </defs>
      <ellipse cx={0} cy={-120} rx={330 * (1 + 0.03 * Math.sin(f / 15))} ry={280} fill={`url(#${id}-sinar)`} />
      <ellipse cx={0} cy={6} rx={170} ry={22} fill="#000" opacity={0.25} />
      {/* sisi samping (lebih gelap) */}
      <path d="M 60 0 L 130 -32 L 130 -282 L 60 -250 Z" fill="#0E0E12" />
      {/* atap */}
      <path d="M -130 -250 L 60 -250 L 130 -282 L -60 -282 Z" fill="#2A2A30" />
      {/* sisi depan */}
      <rect x={-130} y={-250} width={190} height={250} fill="#17171C" />
      {/* sabuk emas (hizam) */}
      <rect x={-130} y={-200} width={190} height={26} fill="#C9A24A" />
      <path d="M 60 -200 L 130 -232 L 130 -206 L 60 -174 Z" fill="#9E7C33" />
      <g clipPath={`url(#${id}-sabuk)`}>
        <rect x={kilau - 130} y={-240} width={40} height={90} fill="#FFF2B8" opacity={0.7} transform={`skewX(-20)`} />
      </g>
      {/* pintu emas */}
      <rect x={-2} y={-150} width={42} height={110} rx={4} fill="#C9A24A" />
      <rect x={4} y={-144} width={30} height={98} rx={3} fill="#E2BF62" />
    </g>
  );
};

// Jamaah thawaf: titik-titik putih berputar mengelilingi Ka'bah
const Thawaf: React.FC<{x: number; y: number; depan: boolean; skala?: number}> = ({x, y, depan, skala = 1}) => {
  const f = useCurrentFrame();
  const n = 26;
  return (
    <g>
      {Array.from({length: n}).map((_, i) => {
        const cincin = i % 2;
        // berlawanan arah jarum jam (dilihat dari atas)
        const sudut = -f / (55 + cincin * 18) + (i * Math.PI * 2) / n * (cincin ? 1.07 : 1);
        const s = Math.sin(sudut);
        if ((s > 0) !== depan) return null;
        const rx = (230 + cincin * 70) * skala;
        const ry = (48 + cincin * 16) * skala;
        const px = x + Math.cos(sudut) * rx;
        const py = y - 10 + s * ry;
        const k = (0.75 + 0.25 * s) * skala;
        return (
          <g key={i} transform={`translate(${px} ${py}) scale(${k})`}>
            <path d="M -9 0 Q -8 -24 0 -26 Q 8 -24 9 0 Z" fill={i % 5 === 0 ? '#E7DDC8' : '#F7F3EA'} />
            <circle cx={0} cy={-30} r={6} fill="#E9D3B4" />
          </g>
        );
      })}
    </g>
  );
};

// Pelataran Ka'bah lengkap dengan thawaf
const KabahDenganThawaf: React.FC<{x?: number; y?: number; skala?: number; malam?: boolean}> = ({x = 540, y = HORIZON - 50, skala = 1, malam}) => (
  <g>
    <ellipse cx={x} cy={y} rx={360 * skala} ry={90 * skala} fill={malam ? '#5A5468' : '#EFE6D2'} opacity={0.95} />
    <ellipse cx={x} cy={y} rx={360 * skala} ry={90 * skala} fill="none" stroke={malam ? '#6E6880' : '#D9CBAE'} strokeWidth={6} />
    <Thawaf x={x} y={y} depan={false} skala={skala} />
    <Kabah x={x} y={y + 6} skala={skala * 0.9} cahaya={malam ? 0.35 : 0.6} />
    <Thawaf x={x} y={y} depan skala={skala} />
  </g>
);

// Bukit-bukit batu di sekitar Makkah
const BukitMakkah: React.FC<{malam?: boolean}> = ({malam}) => (
  <g>
    <path d={`M -40 ${HORIZON} L 90 ${HORIZON - 260} L 210 ${HORIZON - 150} L 330 ${HORIZON - 330} L 470 ${HORIZON - 120} L 560 ${HORIZON} Z`} fill={malam ? '#2E2838' : '#8C6B4C'} />
    <path d={`M 520 ${HORIZON} L 680 ${HORIZON - 210} L 780 ${HORIZON - 130} L 900 ${HORIZON - 300} L 1120 ${HORIZON} Z`} fill={malam ? '#2A2433' : '#7E5F43'} />
    <path d={`M 250 ${HORIZON} L 400 ${HORIZON - 170} L 560 ${HORIZON - 60} L 700 ${HORIZON - 150} L 860 ${HORIZON} Z`} fill={malam ? '#352E40' : '#9B7A57'} opacity={0.9} />
  </g>
);

// Kota Baitul Maqdis di atas bukit: tembok berbenteng, gerbang, dan pohon zaitun
const BaitulMaqdis: React.FC<{x: number; y: number; skala?: number}> = ({x, y, skala = 1}) => (
  <g transform={`translate(${x} ${y}) scale(${skala})`}>
    <path d="M -300 60 Q -150 -40 0 -50 Q 150 -40 300 60 Z" fill="#B59A6E" />
    {/* bangunan di dalam tembok */}
    {[[-150, 90, 120], [-60, 70, 150], [30, 100, 130], [120, 80, 110]].map(([bx, bw, bh], i) => (
      <rect key={i} x={bx} y={-50 - bh} width={bw} height={bh} fill={i % 2 ? '#D8C29A' : '#CBB287'} rx={4} />
    ))}
    <path d="M -20 -200 Q 10 -250 40 -200 Z" fill="#CBB287" />
    {/* tembok berbenteng */}
    <rect x={-220} y={-90} width={440} height={70} fill="#C9B083" />
    {Array.from({length: 15}).map((_, i) => (
      <rect key={i} x={-220 + i * 30} y={-106} width={18} height={18} fill="#C9B083" />
    ))}
    <rect x={-240} y={-130} width={44} height={110} fill="#BFA678" />
    <rect x={196} y={-130} width={44} height={110} fill="#BFA678" />
    <path d="M -26 -20 V -62 Q 0 -86 26 -62 V -20 Z" fill="#6B5236" />
    {/* pohon zaitun */}
    {[-270, 260].map((px) => (
      <g key={px}>
        <rect x={px - 5} y={-10} width={10} height={40} fill="#6B5236" />
        <ellipse cx={px} cy={-24} rx={36} ry={26} fill="#7E8A5A" />
      </g>
    ))}
  </g>
);

// "Bayangan" yang melayang di langit: lingkaran cahaya berisi tempat yang sedang dibicarakan
const Bayangan: React.FC<{x: number; y: number; r: number; mulai?: number; label?: string; children: React.ReactNode; langit?: string}> = ({
  x, y, r, mulai = 6, label, children, langit = '#F3E3BD',
}) => {
  const f = useCurrentFrame();
  const t = f - mulai;
  const o = interpolate(t, [0, 20], [0, 1], klem);
  const sk = interpolate(t, [0, 20], [0.85, 1], {...klem, easing: Easing.out(Easing.back(1.4))});
  const ayun = Math.sin(f / 25) * 10;
  const id = `bayangan-${x}-${y}`;
  return (
    <g opacity={o} transform={`translate(${x} ${y + ayun}) scale(${sk})`}>
      <defs>
        <clipPath id={id}>
          <circle cx={0} cy={0} r={r} />
        </clipPath>
        <radialGradient id={`${id}-halo`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0.6" stopColor="#FFF6DA" stopOpacity="0.55" />
          <stop offset="1" stopColor="#FFF6DA" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx={0} cy={0} r={r * 1.35} fill={`url(#${id}-halo)`} />
      <g clipPath={`url(#${id})`}>
        <rect x={-r} y={-r} width={r * 2} height={r * 2} fill={langit} />
        {children}
      </g>
      <circle cx={0} cy={0} r={r} fill="none" stroke="#F6E3A8" strokeWidth={8} />
      {label && (
        <g transform={`translate(0 ${r + 46})`}>
          <rect x={-label.length * 12 - 28} y={-32} width={label.length * 24 + 56} height={56} rx={28} fill="#1F2A3A" opacity={0.85} />
          <text x={0} y={6} textAnchor="middle" fontFamily={LABEL_FONT} fontWeight={700} fontSize={34} fill="#FBF3E2">
            {label}
          </text>
        </g>
      )}
    </g>
  );
};

// Penghitung bulan: 1 -> 16
const PenghitungBulan: React.FC<{x: number; y: number; durasi: number}> = ({x, y, durasi}) => {
  const f = useCurrentFrame();
  const angka = Math.max(1, Math.min(16, Math.floor(interpolate(f, [8, durasi * 0.75], [1, 16.99], klem))));
  const balik = (f % 9) / 9;
  return (
    <g transform={`translate(${x} ${y})`} opacity={interpolate(f, [0, 10], [0, 1], klem)}>
      <rect x={-110} y={-90} width={220} height={190} rx={22} fill="#FBF3E2" />
      <rect x={-110} y={-90} width={220} height={52} rx={22} fill="#7A3B2E" />
      <rect x={-110} y={-60} width={220} height={22} fill="#7A3B2E" />
      {[-60, 60].map((cx) => (
        <rect key={cx} x={cx - 7} y={-110} width={14} height={40} rx={7} fill="#3A2A1C" />
      ))}
      <text x={0} y={46} textAnchor="middle" fontFamily={LABEL_FONT} fontWeight={700} fontSize={96} fill="#3B2A1A">
        {angka}
      </text>
      <text x={0} y={86} textAnchor="middle" fontFamily={LABEL_FONT} fontStyle="italic" fontSize={28} fill="#7A5A3A">
        bulan
      </text>
      {angka < 16 && <rect x={-110} y={-38} width={220} height={8 + 120 * balik} fill="#FBF3E2" opacity={0.5 * (1 - balik)} />}
    </g>
  );
};

// Panah putus-putus yang mengalir menuju arah kiblat
const PanahArah: React.FC<{d: string; warna?: string}> = ({d, warna = '#F6E3A8'}) => {
  const f = useCurrentFrame();
  return <path d={d} stroke={warna} strokeWidth={8} strokeDasharray="4 26" strokeLinecap="round" fill="none" strokeDashoffset={-f * 2} opacity={0.9} />;
};

// Sinar wahyu turun dari langit
const SinarWahyu: React.FC<{mulai?: number; lama?: number}> = ({mulai = 0, lama = 40}) => {
  const f = useCurrentFrame();
  const t = f - mulai;
  if (t < 0) return null;
  const p = interpolate(t, [0, lama], [0, 1], {...klem, easing: Easing.out(Easing.cubic)});
  const panjang = 120 + p * (HORIZON - 120);
  const denyut = 1 + 0.06 * Math.sin(t / 8);
  return (
    <g>
      <defs>
        <linearGradient id="wahyu" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFF9E3" stopOpacity="0.95" />
          <stop offset="1" stopColor="#FFE9A8" stopOpacity="0.15" />
        </linearGradient>
      </defs>
      <path d={`M ${540 - 40 * denyut} -40 L ${540 + 40 * denyut} -40 L ${540 + 150 * p * denyut} ${panjang} L ${540 - 150 * p * denyut} ${panjang} Z`} fill="url(#wahyu)" opacity={0.75} />
      {Array.from({length: 14}).map((_, i) => {
        const turun = (t * (5 + (i % 4)) + i * 97) % (panjang + 60);
        const x = 540 + Math.sin(i * 2.3 + t / 20) * 90 * p;
        return <circle key={i} cx={x} cy={turun - 40} r={3 + (i % 3)} fill="#FFF6D0" opacity={0.85 * Math.sin((turun / (panjang + 60)) * Math.PI)} />;
      })}
    </g>
  );
};

// Kompas kiblat: jarum berputar dari Baitul Maqdis (utara) ke Ka'bah (selatan)
const KompasKiblat: React.FC<{x: number; y: number; mulai?: number}> = ({x, y, mulai = 20}) => {
  const f = useCurrentFrame();
  const putar = interpolate(f - mulai, [0, 50], [0, 180], {...klem, easing: Easing.inOut(Easing.back(1.2))});
  const selesai = interpolate(f - mulai, [45, 60], [0, 1], klem);
  const sinarKabah = selesai * (0.75 + 0.25 * Math.sin(f / 8));
  return (
    <g transform={`translate(${x} ${y})`} opacity={interpolate(f, [0, 12], [0, 1], klem)}>
      <circle r={232} fill="#FFF6DA" opacity={0.18 + 0.2 * sinarKabah} />
      <circle r={200} fill="#FBF3E2" stroke="#C9A24A" strokeWidth={10} />
      {Array.from({length: 24}).map((_, i) => (
        <line key={i} x1={0} y1={-186} x2={0} y2={i % 6 === 0 ? -160 : -174} stroke="#9C8466" strokeWidth={i % 6 === 0 ? 5 : 3} transform={`rotate(${i * 15})`} />
      ))}
      {/* utara: Baitul Maqdis */}
      <text x={0} y={-118} textAnchor="middle" fontFamily={LABEL_FONT} fontWeight={700} fontSize={30} fill="#7A5A3A" opacity={1 - 0.6 * selesai}>
        Baitul Maqdis
      </text>
      {/* selatan: Ka'bah */}
      <g transform="translate(0 110)">
        <circle r={44} fill="#F6D98B" opacity={0.6 * sinarKabah} />
        <rect x={-22} y={-24} width={44} height={44} fill="#17171C" />
        <rect x={-22} y={-14} width={44} height={8} fill="#C9A24A" />
      </g>
      <text x={0} y={186} textAnchor="middle" fontFamily={LABEL_FONT} fontWeight={700} fontSize={30} fill="#2F5D3A">
        Ka'bah
      </text>
      {/* jarum */}
      <g transform={`rotate(${putar})`}>
        <path d="M 0 -150 L 22 0 L 0 18 L -22 0 Z" fill="#B5371F" />
        <path d="M 0 150 L 16 0 L -16 0 Z" fill="#3B2A1A" opacity={0.5} />
      </g>
      <circle r={16} fill="#3B2A1A" />
    </g>
  );
};

// Shaf yang berputar badan (dilihat dari belakang), mengikuti putaran kompas
const ShafBerputar: React.FC<{mulai: number}> = ({mulai}) => {
  const f = useCurrentFrame();
  const p = interpolate(f - mulai, [0, 50], [0, 1], {...klem, easing: Easing.inOut(Easing.quad)});
  const sx = Math.cos(p * Math.PI); // 1 -> -1: tubuh berbalik arah
  const warna = ['#5C4434', '#3F6A6A', '#6B5A3A', '#4E5B7A', '#7A4A4A', '#5C6B3A'];
  return (
    <g>
      {[260, 380, 500, 620, 740, 860].map((x, i) => (
        <g key={i} transform={`translate(${x} 0) scale(${Math.abs(sx) < 0.25 ? 0.25 * Math.sign(sx || 1) : sx} 1) translate(${-x} 0)`}>
          <Tokoh x={x} warna={warna[i]} kainKepala="#EDE6D8" tinggi={300} balik menunduk={p > 0.95} />
        </g>
      ))}
    </g>
  );
};

// Tangan terangkat berdoa, untuk TokohDuduk
const TanganDoa: React.FC<{x: number; y: number; skala?: number}> = ({x, y, skala = 1}) => {
  const f = useCurrentFrame();
  const g = Math.sin(f / 20) * 3;
  return (
    <g transform={`translate(${x} ${y}) scale(${skala})`}>
      <ellipse cx={-38} cy={-120 + g} rx={14} ry={22} fill="#E9D3B4" transform={`rotate(-15 -38 ${-120 + g})`} />
      <ellipse cx={38} cy={-120 + g} rx={14} ry={22} fill="#E9D3B4" transform={`rotate(15 38 ${-120 + g})`} />
    </g>
  );
};

/* ---------- Pemandangan ---------- */

type P = {durasi: number; redup?: boolean};

// Ka'bah di Makkah, jamaah berthawaf
export const PemandanganKabah: React.FC<P & {malam?: boolean}> = ({durasi, redup, malam}) => {
  const suasana: Suasana = malam ? 'malam' : 'senja';
  return (
    <Kamera durasi={durasi} dari={1.12} ke={1}>
      <Langit suasana={suasana} />
      <BukitMakkah malam={malam} />
      <Tanah suasana={suasana} />
      <KabahDenganThawaf malam={malam} />
      <Redup aktif={redup} />
      <Partikel suasana={suasana} />
      <AlasGelap />
    </Kamera>
  );
};

// Hijrah: kafilah unta tiba di Madinah
export const PemandanganHijrah: React.FC<P> = ({durasi, redup}) => (
  <Kamera durasi={durasi} dari={1} ke={1.08}>
    <Langit suasana="pagi" />
    <Tanah suasana="pagi" />
    <PohonKurma x={130} tinggi={430} />
    <Rumah x={600} w={190} h={250} warna="#C49A63" />
    <Rumah x={820} w={170} h={210} warna="#B98449" />
    <PohonKurma x={980} tinggi={360} skala={-1} />
    {/* papan nama kota */}
    <g transform={`translate(520 ${HORIZON - 40})`}>
      <rect x={-6} y={0} width={12} height={110} fill="#6B5236" />
      <rect x={-110} y={-56} width={220} height={64} rx={10} fill="#FBF3E2" stroke="#6B5236" strokeWidth={5} />
      <text x={0} y={-12} textAnchor="middle" fontFamily={LABEL_FONT} fontWeight={700} fontSize={36} fill="#3B2A1A">
        Madinah
      </text>
    </g>
    <Unta x={40} y={HORIZON + 170} jalan={4.2} skala={1.05} />
    <Unta x={-230} y={HORIZON + 200} jalan={4.2} skala={0.95} muatan="#3F6A6A" />
    <Tokoh x={260} masukDari={-160} warna="#5C4434" kainKepala="#EDE6D8" tinggi={300} />
    <Redup aktif={redup} />
    <Partikel suasana="pagi" />
    <AlasGelap />
  </Kamera>
);

// Shalat di masjid Madinah menghadap Baitul Maqdis, sambil hitungan 16 bulan berjalan
export const PemandanganKiblatUtara: React.FC<P> = ({durasi, redup}) => (
  <Kamera durasi={durasi} dari={1.04} ke={1}>
    <Langit suasana="siang" />
    <Bayangan x={540} y={420} r={190} label="Baitul Maqdis" langit="#CFE0E6">
      <BaitulMaqdis x={0} y={110} skala={0.6} />
    </Bayangan>
    <PanahArah d={`M 540 ${HORIZON - 330} L 540 690`} />
    <Tanah suasana="siang" />
    <MasjidSederhana />
    {[260, 380, 500, 620, 740, 860].map((x, i) => (
      <Tokoh key={i} x={x} warna={['#5C4434', '#3F6A6A', '#6B5A3A', '#4E5B7A', '#7A4A4A', '#5C6B3A'][i]} kainKepala="#EDE6D8" tinggi={300} balik menunduk />
    ))}
    <PenghitungBulan x={890} y={430} durasi={durasi} />
    <Redup aktif={redup} />
    <Partikel suasana="siang" />
    <AlasGelap />
  </Kamera>
);

// Harapan dalam hati: cahaya (penanda Nabi ﷺ) dan bayangan Ka'bah, kiblat Nabi Ibrahim
export const PemandanganHarapan: React.FC<P> = ({durasi, redup}) => (
  <Kamera durasi={durasi} dari={1.08} ke={1}>
    <Langit suasana="magrib" />
    <Tanah suasana="magrib" />
    <Rumah x={60} w={180} h={240} warna="#7E5A5E" />
    <Rumah x={820} w={200} h={280} warna="#6E4E58" />
    <PohonKurma x={700} tinggi={380} />
    <Cahaya mulai={-60} />
    <Bayangan x={600} y={500} r={200} mulai={14} label="Kiblat Nabi Ibrahim" langit="#F2C79A">
      <path d="M -220 140 L -120 20 L -40 90 L 60 -10 L 220 140 Z" fill="#9B7A57" />
      <Kabah x={0} y={150} skala={0.62} cahaya={0.7} />
    </Bayangan>
    <PanahArah d={`M 240 ${HORIZON - 120} Q 300 820 420 700`} />
    <Redup aktif={redup} />
    <Partikel suasana="magrib" />
    <AlasGelap />
  </Kamera>
);

// Menengadah ke langit malam menanti wahyu; kamera ikut "menengadah"
export const PemandanganMenanti: React.FC<P & {turun?: boolean}> = ({durasi, redup, turun}) => (
  <Kamera durasi={durasi} dari={1} ke={1.12} naik={160}>
    <Langit suasana="malam" />
    <SinarWahyu mulai={turun ? 0 : Math.round(durasi * 0.7)} lama={turun ? 30 : 60} />
    <Tanah suasana="malam" />
    <Rumah x={60} w={180} h={240} warna="#463B52" />
    <Rumah x={840} w={190} h={260} warna="#3E344A" />
    <MasjidKecil />
    <Cahaya mulai={-60} />
    <Redup aktif={redup} />
    <Partikel suasana="malam" />
    <AlasGelap />
  </Kamera>
);

const MasjidKecil: React.FC = () => (
  <g>
    <rect x={330} y={HORIZON - 200} width={420} height={220} fill="#3A3146" />
    <path d={`M 310 ${HORIZON - 200} H 770 L 750 ${HORIZON - 228} H 330 Z`} fill="#2C3A2A" />
    {[380, 480, 580, 680].map((x) => (
      <rect key={x} x={x} y={HORIZON - 150} width={36} height={60} rx={18} fill="#F6D98B" opacity={0.55} />
    ))}
  </g>
);

// Kiblat berpindah: kompas berputar, shaf berbalik menghadap Ka'bah
export const PemandanganPindahKiblat: React.FC<P> = ({durasi, redup}) => (
  <Kamera durasi={durasi} dari={1} ke={1.04}>
    <Langit suasana="siang" />
    <Tanah suasana="siang" />
    <MasjidSederhana />
    <ShafBerputar mulai={20} />
    <KompasKiblat x={540} y={560} mulai={20} />
    <Redup aktif={redup} />
    <Partikel suasana="siang" />
    <AlasGelap />
  </Kamera>
);

// Berdoa di malam hari; cahaya-cahaya kecil naik seperti doa yang dipanjatkan
export const PemandanganDoa: React.FC<P> = ({durasi, redup}) => (
  <Kamera durasi={durasi} dari={1.06} ke={1}>
    <Langit suasana="malam" />
    <Tanah suasana="malam" />
    <Rumah x={60} w={200} h={260} warna="#463B52" />
    <Rumah x={800} w={220} h={300} warna="#3E344A" />
    <Lentera x={250} y={HORIZON - 40} />
    <TokohDuduk x={540} y={HORIZON + 60} warna="#3F6A6A" skala={1.25} />
    <TanganDoa x={540} y={HORIZON + 60} skala={1.25} />
    <Redup aktif={redup} />
    <Partikel suasana="malam" />
    <AlasGelap />
  </Kamera>
);

// Cahaya putih kebiruan: penanda kehadiran Malaikat Jibril (tanpa sosok). naik = cahaya naik ke langit.
const CahayaJibril: React.FC<{naik?: boolean}> = ({naik}) => {
  const f = useCurrentFrame();
  const muncul = interpolate(f, [0, 20], [0, 1], klem);
  const denyut = 1 + 0.06 * Math.sin(f / 9);
  const y = naik ? interpolate(f, [8, 70], [720, -260], {...klem, easing: Easing.in(Easing.cubic)}) : 720 + Math.sin(f / 22) * 14;
  return (
    <g opacity={naik ? 1 : muncul}>
      <defs>
        <radialGradient id="jibril" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity="0.95" />
          <stop offset="0.35" stopColor="#DDEBFF" stopOpacity="0.6" />
          <stop offset="1" stopColor="#B9D3FF" stopOpacity="0" />
        </radialGradient>
      </defs>
      {naik && <rect x={740} y={y} width={80} height={Math.max(0, 760 - y)} fill="#DDEBFF" opacity={0.18} rx={40} />}
      <ellipse cx={780} cy={y} rx={200 * denyut} ry={300 * denyut} fill="url(#jibril)" />
      {Array.from({length: 12}).map((_, i) => {
        const a = f / 20 + i * 0.52;
        const r = 150 + (i % 3) * 40;
        return <circle key={i} cx={780 + Math.cos(a) * r * 0.6} cy={y + Math.sin(a) * r} r={3 + (i % 3)} fill="#F2F7FF" opacity={0.5 + 0.4 * Math.sin(f / 7 + i)} />;
      })}
    </g>
  );
};

// Nabi ﷺ (cahaya hangat) berbicara dengan Jibril (cahaya putih kebiruan) di malam hari
export const PemandanganJibril: React.FC<P & {naik?: boolean}> = ({durasi, redup, naik}) => (
  <Kamera durasi={durasi} dari={1.06} ke={1} naik={naik ? 120 : 0}>
    <Langit suasana="malam" />
    <Tanah suasana="malam" />
    <Rumah x={40} w={200} h={260} warna="#463B52" />
    <MasjidKecil />
    <PohonKurma x={960} tinggi={360} skala={-1} />
    <Cahaya mulai={-60} />
    <CahayaJibril naik={naik} />
    <Redup aktif={redup} />
    <Partikel suasana="malam" />
    <AlasGelap />
  </Kamera>
);

// Pancingan ayat 143: Baitul Maqdis di atas bukit saat senja, tanda tanya melayang
export const PemandanganTanyaBaitulMaqdis: React.FC<P> = ({durasi, redup}) => {
  const f = useCurrentFrame();
  return (
    <Kamera durasi={durasi} dari={1.1} ke={1}>
      <Langit suasana="magrib" />
      <Tanah suasana="magrib" />
      <BaitulMaqdis x={540} y={HORIZON - 10} skala={1.25} />
      {[[250, 900, 0], [830, 860, 1], [560, 780, 2]].map(([x, y, i]) => {
        const naik = Math.sin(f / 20 + i * 2) * 16;
        const o = interpolate(f - i * 10, [0, 15], [0, 1], klem);
        return (
          <text key={i} x={x} y={y + naik} textAnchor="middle" fontFamily={LABEL_FONT} fontWeight={700} fontSize={i === 2 ? 150 : 110} fill="#FFF3D0" opacity={o * 0.9}
            transform={`rotate(${Math.sin(f / 30 + i) * 8} ${x} ${y + naik})`}>
            ?
          </text>
        );
      })}
      <Redup aktif={redup} />
      <Partikel suasana="magrib" />
      <AlasGelap />
    </Kamera>
  );
};

// Pemakaman sederhana para sahabat: gundukan tanah dan batu penanda, senja yang tenang.
// cahaya = cahaya-cahaya lembut naik dari makam (amal & iman mereka tidak sia-sia)
const Makam: React.FC<{x: number; y: number; skala?: number}> = ({x, y, skala = 1}) => (
  <g transform={`translate(${x} ${y}) scale(${skala})`}>
    <ellipse cx={0} cy={6} rx={92} ry={14} fill="#000" opacity={0.18} />
    <path d="M -86 6 Q -70 -36 0 -40 Q 70 -36 86 6 Z" fill="#9C7A52" />
    <path d="M -60 -12 Q 0 -34 60 -12" stroke="#B89366" strokeWidth={6} fill="none" opacity={0.7} />
    <rect x={-80} y={-70} width={16} height={56} rx={6} fill="#8A8178" />
    <rect x={64} y={-58} width={14} height={44} rx={6} fill="#8A8178" />
  </g>
);

const CahayaNaik: React.FC<{xs: number[]; y: number}> = ({xs, y}) => {
  const f = useCurrentFrame();
  return (
    <g>
      <defs>
        <radialGradient id="cahayaNaik" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#FFF6D0" stopOpacity="0.95" />
          <stop offset="1" stopColor="#FFE7A3" stopOpacity="0" />
        </radialGradient>
      </defs>
      {xs.flatMap((x, i) =>
        [0, 1, 2].map((j) => {
          const t = (f + i * 23 + j * 40) % 120;
          const naik = t * 4.2;
          const o = Math.sin((t / 120) * Math.PI) * interpolate(f, [0, 20], [0, 1], klem);
          return <circle key={`${i}-${j}`} cx={x + Math.sin(t / 12 + j) * 16} cy={y - 60 - naik} r={22 - j * 4} fill="url(#cahayaNaik)" opacity={o} />;
        }),
      )}
      <ellipse cx={540} cy={y - 40} rx={520} ry={140} fill="url(#cahayaNaik)" opacity={0.25 + 0.08 * Math.sin(f / 15)} />
    </g>
  );
};

export const PemandanganMakam: React.FC<P & {cahaya?: boolean}> = ({durasi, redup, cahaya}) => (
  <Kamera durasi={durasi} dari={1.08} ke={1}>
    <Langit suasana="magrib" />
    <Tanah suasana="magrib" />
    {/* tembok rendah pemakaman */}
    <rect x={-20} y={HORIZON - 70} width={1120} height={70} fill="#7E5A5E" />
    {Array.from({length: 19}).map((_, i) => (
      <rect key={i} x={-10 + i * 60} y={HORIZON - 82} width={40} height={14} rx={4} fill="#8E6A6C" />
    ))}
    <PohonKurma x={120} tinggi={420} />
    <PohonKurma x={950} tinggi={380} skala={-1} />
    <Makam x={300} y={HORIZON + 10} skala={0.9} />
    <Makam x={560} y={HORIZON - 10} skala={0.85} />
    <Makam x={800} y={HORIZON + 20} skala={0.95} />
    <Makam x={430} y={HORIZON + 85} skala={1.1} />
    <Makam x={700} y={HORIZON + 95} skala={1.15} />
    {cahaya && <CahayaNaik xs={[300, 560, 800, 430, 700]} y={HORIZON + 60} />}
    <Redup aktif={redup} />
    <Partikel suasana="magrib" />
    <AlasGelap />
  </Kamera>
);

// Pilih pemandangan berdasarkan nama latar (null = bukan latar kisah kiblat)
export const latarKiblat = (latar: string | undefined, durasi: number, redup?: boolean): React.ReactNode | null => {
  switch (latar) {
    case 'kabah':
      return <PemandanganKabah durasi={durasi} redup={redup} />;
    case 'kabah_malam':
      return <PemandanganKabah durasi={durasi} redup={redup} malam />;
    case 'hijrah_madinah':
      return <PemandanganHijrah durasi={durasi} redup={redup} />;
    case 'kiblat_baitul_maqdis':
      return <PemandanganKiblatUtara durasi={durasi} redup={redup} />;
    case 'harapan_kabah':
      return <PemandanganHarapan durasi={durasi} redup={redup} />;
    case 'menanti_wahyu':
      return <PemandanganMenanti durasi={durasi} redup={redup} />;
    case 'wahyu_turun':
      return <PemandanganMenanti durasi={durasi} redup={redup} turun />;
    case 'pindah_kiblat':
      return <PemandanganPindahKiblat durasi={durasi} redup={redup} />;
    case 'jibril':
      return <PemandanganJibril durasi={durasi} redup={redup} />;
    case 'jibril_naik':
      return <PemandanganJibril durasi={durasi} redup={redup} naik />;
    case 'tanya_baitul_maqdis':
      return <PemandanganTanyaBaitulMaqdis durasi={durasi} redup={redup} />;
    case 'makam':
      return <PemandanganMakam durasi={durasi} redup={redup} />;
    case 'makam_cahaya':
      return <PemandanganMakam durasi={durasi} redup={redup} cahaya />;
    case 'doa_malam':
      return <PemandanganDoa durasi={durasi} redup={redup} />;
    default:
      return null;
  }
};
