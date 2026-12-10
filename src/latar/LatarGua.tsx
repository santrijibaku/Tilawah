import { AbsoluteFill, random, useCurrentFrame, useVideoConfig } from 'remotion';

// Latar animasi "gua" untuk Surah Al-Kahfi:
// pandangan dari dalam gua ke langit malam berbintang dan bulan sabit,
// dengan cahaya bulan yang masuk dan debu halus yang melayang.

const W = 1920;
const H = 1080;
const CX = W / 2;
const CY = H * 0.44;

// Membuat bentuk mulut gua yang tidak rata (seperti batu alam).
const bentukMulut = (rx: number, ry: number, seed: number, kasar: number) => {
  const titik: string[] = [];
  const n = 240;
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2;
    const r =
      1 +
      kasar *
        (0.45 * Math.sin(3 * t + seed) +
          0.25 * Math.sin(7 * t + seed * 2) +
          0.15 * Math.sin(13 * t + seed * 3) +
          0.1 * Math.sin(23 * t + seed * 5) +
          0.05 * Math.sin(41 * t + seed * 7));
    // Bagian bawah dibuat lebih datar seperti lantai gua
    const y = Math.sin(t) > 0 ? Math.sin(t) * 0.75 : Math.sin(t);
    titik.push(`${CX + Math.cos(t) * rx * r},${CY + y * ry * r}`);
  }
  return `M0,0 H${W} V${H} H0 Z M${titik.join(' L')} Z`;
};

// Lapisan batu dari yang paling dalam (dekat mulut gua) ke yang paling depan.
// terang = warna batu yang terkena cahaya bulan, gelap = warna di bagian bayangan.
const LAPISAN_BATU = [
  { rx: 760, ry: 420, seed: 1.3, kasar: 0.1, terang: '#5a5a50', gelap: '#24241f' },
  { rx: 860, ry: 500, seed: 2.7, kasar: 0.12, terang: '#3e3e36', gelap: '#171714' },
  { rx: 990, ry: 590, seed: 4.1, kasar: 0.14, terang: '#28281f', gelap: '#0d0d0b' },
  { rx: 1150, ry: 700, seed: 5.9, kasar: 0.16, terang: '#16160f', gelap: '#050504' },
];

const BINTANG = new Array(140).fill(0).map((_, i) => ({
  x: random(`bx${i}`) * W,
  y: random(`by${i}`) * H * 0.75,
  r: 0.6 + random(`br${i}`) * 1.8,
  fase: random(`bf${i}`) * Math.PI * 2,
  laju: 0.5 + random(`bl${i}`) * 1.5,
}));

const DEBU = new Array(45).fill(0).map((_, i) => ({
  x: random(`dx${i}`) * W,
  y: random(`dy${i}`) * H,
  r: 1 + random(`dr${i}`) * 2.5,
  vx: (random(`dvx${i}`) - 0.5) * 12,
  vy: -4 - random(`dvy${i}`) * 10,
  fase: random(`df${i}`) * Math.PI * 2,
}));

export const LatarGua: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const detik = frame / fps;

  const sinar = 0.6;

  return (
    <AbsoluteFill style={{ background: '#05070d', overflow: 'hidden' }}>
      <svg
        width={W}
        height={H}
        viewBox={`0 0 ${W} ${H}`}
      >
        <defs>
          <linearGradient id="langit" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#060b1e" />
            <stop offset="0.55" stopColor="#0f2140" />
            <stop offset="0.85" stopColor="#1f3d55" />
            <stop offset="1" stopColor="#2d5560" />
          </linearGradient>
          <radialGradient id="cahayaBulan" cx="0.68" cy="0.22" r="0.45">
            <stop offset="0" stopColor="#fff6d8" stopOpacity="0.45" />
            <stop offset="1" stopColor="#fff6d8" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="sinarMasuk" x1="0.7" y1="0" x2="0.4" y2="1">
            <stop offset="0" stopColor="#dfe8ff" stopOpacity="0.18" />
            <stop offset="1" stopColor="#dfe8ff" stopOpacity="0" />
          </linearGradient>
          <radialGradient id="tepiGelap" cx="0.5" cy="0.5" r="0.75">
            <stop offset="0.55" stopColor="#000" stopOpacity="0" />
            <stop offset="1" stopColor="#000" stopOpacity="0.75" />
          </radialGradient>
          <mask id="sabit">
            <circle cx={1300} cy={240} r={70} fill="#fff" />
            <circle cx={1330} cy={222} r={64} fill="#000" />
          </mask>
          {LAPISAN_BATU.map((l, i) => (
            <radialGradient
              key={i}
              id={`batu${i}`}
              gradientUnits="userSpaceOnUse"
              cx={CX + 250}
              cy={CY - 120}
              r={l.rx * 1.25}
            >
              <stop offset="0.6" stopColor={l.terang} />
              <stop offset="1" stopColor={l.gelap} />
            </radialGradient>
          ))}
          <filter id="kabur" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="6" />
          </filter>
        </defs>

        {/* Langit malam */}
        <rect width={W} height={H} fill="url(#langit)" />
        <rect width={W} height={H} fill="url(#cahayaBulan)" />

        {/* Bintang berkelip */}
        {BINTANG.map((b, i) => (
          <circle
            key={i}
            cx={b.x}
            cy={b.y}
            r={b.r}
            fill="#ffffff"
            opacity={0.35 + 0.65 * Math.abs(Math.sin(detik * b.laju + b.fase))}
          />
        ))}

        {/* Bulan sabit */}
        <circle cx={1300} cy={240} r={150} fill="#fff4cf" opacity={0.08} filter="url(#kabur)" />
        <circle cx={1300} cy={240} r={70} fill="#fff4cf" mask="url(#sabit)" />

        {/* Bukit-bukit di kejauhan */}
        <path
          d={`M0,${H * 0.72} C300,${H * 0.62} 520,${H * 0.7} 760,${H * 0.66} S1200,${H * 0.6} 1450,${H * 0.68} S1800,${H * 0.63} ${W},${H * 0.7} V${H} H0 Z`}
          fill="#1a3040"
        />
        <path
          d={`M0,${H * 0.78} C400,${H * 0.72} 700,${H * 0.8} 1000,${H * 0.75} S1600,${H * 0.72} ${W},${H * 0.79} V${H} H0 Z`}
          fill="#0f1f2a"
        />

        {/* Sinar bulan masuk ke gua */}
        <polygon
          points={`1250,250 1420,260 1050,${H} 620,${H}`}
          fill="url(#sinarMasuk)"
          opacity={sinar}
          filter="url(#kabur)"
        />

        {/* Dinding batu gua (berlapis supaya terasa dalam) */}
        {LAPISAN_BATU.map((l, i) => (
          <path
            key={i}
            d={bentukMulut(l.rx, l.ry, l.seed, l.kasar)}
            fill={`url(#batu${i})`}
            fillRule="evenodd"
            stroke="#8a8c80"
            strokeOpacity={i === LAPISAN_BATU.length - 1 ? 0.35 : 0.12}
            strokeWidth={2}
          />
        ))}

        {/* Debu halus melayang terkena cahaya */}
        {DEBU.map((d, i) => {
          const x = (((d.x + d.vx * detik) % W) + W) % W;
          const y = (((d.y + d.vy * detik) % H) + H) % H;
          return (
            <circle
              key={i}
              cx={x}
              cy={y}
              r={d.r}
              fill="#f5e6c0"
              opacity={0.12 + 0.18 * Math.abs(Math.sin(detik * 0.6 + d.fase))}
            />
          );
        })}

        <rect width={W} height={H} fill="url(#tepiGelap)" />
      </svg>
      {/* Lapisan gelap tipis agar tulisan tetap mudah dibaca */}
      <AbsoluteFill style={{ background: 'rgba(0,0,0,0.18)' }} />
    </AbsoluteFill>
  );
};

