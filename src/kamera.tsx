import React from 'react';
import {AbsoluteFill, continueRender, delayRender, interpolate, staticFile, useCurrentFrame} from 'remotion';

// Kamera 2.5D (gratis): peta kedalaman tiap latar (public/kedalaman/<latar>.png, dibuat dengan
// model Depth Anything) dipakai untuk menggeser bagian dekat & jauh berbeda arah = parallax,
// dan mengaburkan bagian jauh = fokus kamera. Nilai diberikan oleh SentuhanSinematik lewat konteks.
export type Kamera = {px: number; py: number; kabur: number; ke?: number};
export const KameraKonteks = React.createContext<Kamera | null>(null);

// Bidang fokus (tanah tempat tokoh berdiri) bernilai 0,5 di peta kedalaman -> tokoh tidak ikut bergeser.
export const GESER_X = 46;
export const GESER_Y = 38;

const cache = new Map<string, string>();
// peta kedalaman dimuat sebagai data URL supaya filter SVG sudah siap di frame pertama
export const useDataUrl = (src: string) => {
  const [url, setUrl] = React.useState<string | null>(cache.get(src) ?? null);
  const [h] = React.useState(() => (cache.has(src) ? null : delayRender(`kedalaman ${src}`)));
  React.useEffect(() => {
    if (h === null) return;
    fetch(src)
      .then((r) => r.blob())
      .then((b) => new Promise<string>((ok) => { const fr = new FileReader(); fr.onload = () => ok(fr.result as string); fr.readAsDataURL(b); }))
      .then((u) => { cache.set(src, u); setUrl(u); continueRender(h); })
      .catch(() => continueRender(h));
  }, [src, h]);
  return url;
};

export const FilterKedalaman: React.FC<{id: string; latar: string; kam: Kamera}> = ({id, latar, kam}) => {
  const url = useDataUrl(staticFile(`kedalaman/${latar}.png`));
  if (!url) return null;
  // letak peta = letak gambar latar (lebar 1120 mulai x=-20; tinggi "cover" 1991 dipusatkan)
  return (
    <svg width={0} height={0} style={{position: 'absolute'}}>
      <filter id={id} filterUnits="userSpaceOnUse" x={-60} y={-60} width={1200} height={2040} colorInterpolationFilters="sRGB">
        <feImage href={url} x={-20} y={-35.5} width={1120} height={1991} preserveAspectRatio="none" result="d" />
        <feDisplacementMap in="SourceGraphic" in2="d" scale={kam.px * GESER_X} xChannelSelector="R" yChannelSelector="B" result="a" />
        <feDisplacementMap in="a" in2="d" scale={kam.py * GESER_Y} xChannelSelector="B" yChannelSelector="G" result="p" />
        <feGaussianBlur in="p" stdDeviation={kam.kabur} result="kb" />
        {/* topeng bagian jauh: makin jauh dari bidang fokus makin kabur */}
        <feColorMatrix in="d" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -4.5 0 0 0 2.15" result="m" />
        <feComposite in="kb" in2="m" operator="in" result="km" />
        <feMerge>
          <feMergeNode in="p" />
          <feMergeNode in="km" />
        </feMerge>
      </filter>
    </svg>
  );
};

// Pelepah kurma kabur di depan lensa (paling dekat ke kamera -> bergeser paling banyak)
export const DaunDepan: React.FC<{kam: Kamera; sisi: 'kiri' | 'kanan'; durasi: number}> = ({kam, sisi, durasi}) => {
  const f = useCurrentFrame();
  const goyang = 2.2 * Math.sin(f / 37) + 0.8 * Math.sin(f / 13);
  const masuk = interpolate(f, [0, Math.min(40, durasi)], [60, 0], {extrapolateRight: 'clamp'});
  const x = kam.px * GESER_X * 2.4 + (sisi === 'kiri' ? -masuk : masuk);
  const helai = Array.from({length: 9}, (_, i) => {
    const sudut = -62 + i * 15;
    return <path key={i} d="M0 0 C 120 -18, 300 -10, 470 30 C 300 8, 120 10, 0 0 Z" transform={`rotate(${sudut})`} />;
  });
  return (
    <AbsoluteFill style={{pointerEvents: 'none', transform: `translate(${x}px, ${kam.py * GESER_Y * 2}px)`}}>
      <svg width={1080} height={1920} style={{position: 'absolute', filter: 'blur(13px)', opacity: 0.88}}>
        <g transform={sisi === 'kiri' ? `translate(-70 -40) rotate(${28 + goyang})` : `translate(1150 -30) scale(-1 1) rotate(${30 + goyang})`} fill="#140d06">
          <path d="M0 0 L 520 260" stroke="#140d06" strokeWidth={14} />
          <g transform="translate(120 60) rotate(26)">{helai}</g>
          <g transform="translate(300 150) rotate(26) scale(0.8)">{helai}</g>
        </g>
      </svg>
    </AbsoluteFill>
  );
};

// Berkas sinar matahari dari atas (siang/senja), berputar sangat pelan
export const SinarMatahari: React.FC<{sisi: 'kiri' | 'kanan'; durasi: number}> = ({sisi}) => {
  const f = useCurrentFrame();
  const putar = Math.sin(f / 90) * 4;
  const kilau = 0.16 + 0.05 * Math.sin(f / 23);
  return (
    <AbsoluteFill
      style={{
        mixBlendMode: 'screen', opacity: kilau, pointerEvents: 'none',
        background: `repeating-conic-gradient(from ${170 + putar}deg at ${sisi === 'kiri' ? '8%' : '92%'} -6%, rgba(255,226,170,0) 0deg, rgba(255,226,170,0.9) 3deg, rgba(255,226,170,0) 7deg, rgba(255,226,170,0) 13deg)`,
        maskImage: 'linear-gradient(180deg, black 0%, rgba(0,0,0,0.6) 45%, transparent 75%)',
        WebkitMaskImage: 'linear-gradient(180deg, black 0%, rgba(0,0,0,0.6) 45%, transparent 75%)',
      }}
    />
  );
};
